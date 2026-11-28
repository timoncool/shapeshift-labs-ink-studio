import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { addDockLighting } from './light-finish.mjs';
import { sceneCamera } from './camera-motion.mjs';

const [bakedPath, outputPath, ambiencePath] = process.argv.slice(2);
if (!bakedPath || !outputPath) throw new Error('Use: node render.mjs scene.bin output.mp4 [ambience.wav]');
const engine = pathToFileURL(resolve(process.env.SPLAT_PLAYER ??
  fileURLToPath(new URL('../../player/',import.meta.url))) + '/');
const [{init,frame}, {decodeScene}, {PNG}] = await Promise.all([
  import(new URL('node_modules/vgpu/dist/node.js',engine)),
  import(new URL('scene.js',engine)),
  import(new URL('node_modules/pngjs/lib/png.js',engine)),
]);

// Keep the installed painter untouched. For this scene's rigid parts, substitute
// the depth sorter and extend the finish pass with the dock's lighting.
async function fastPainter(){
  const painter=new URL('painter.js',engine);
  const source=await readFile(painter,'utf8');
  const imports={
    '@vgpu/wgsl/prepare':new URL('node_modules/@vgpu/wgsl/dist/prepare.js',engine).href,
    vgpu:new URL('node_modules/vgpu/dist/index.js',engine).href,
  };
  const absolute=source.replace(/from '([^']+)'/g,(_,path)=>'from '+JSON.stringify(imports[path]??new URL(path,engine).href));
  const orderUrl=new URL('rigid-order.mjs',import.meta.url).href;
  const motionUrl=new URL('motion.js',engine).href;
  const sceneUrl=new URL('scene.js',engine).href;
  const patch=absolute.replace(/import \{ createOrder \} from [^;]+;/,
    `import { createOrder as originalOrder } from "${new URL('order.js',engine).href}";
     import { makeRigidOrder } from "${orderUrl}";
     import { frameAt as orderFrameAt } from "${motionUrl}";
     import { restCentre as orderRestCentre, NO_DEPTH as orderNoDepth } from "${sceneUrl}";
     const createOrder=scene=>makeRigidOrder(scene,orderRestCentre,orderFrameAt,originalOrder,orderNoDepth);`);
  const lit=process.env.AIRSHIP_LIGHTING==='0'?patch:addDockLighting(patch);
  return import('data:text/javascript;base64,'+Buffer.from(lit).toString('base64'));
}
const {createPainter}=await (process.env.AIRSHIP_STOCK_ORDER==='1'?import(new URL('painter.js',engine)):fastPainter());

const width=1920, height=1080, fps=30;
const file=await readFile(bakedPath);
const scene=decodeScene(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength));
const duration=scene.header.loop;
const start=Number(process.env.AIRSHIP_RENDER_START??0);
const finish=Number(process.env.AIRSHIP_RENDER_FINISH??duration);
const frames=Math.round((finish-start)*fps);
const gpu=await init();
gpu.onError(error=>{throw error;});
const widePlan=process.env.AIRSHIP_CAMERA==='plan-wide';
const overhead=widePlan||process.env.AIRSHIP_CAMERA==='plan';
const inspection={
  propellers:{target:[-16.4,3.1,22.4],distance:12.8,yaw:.73,pitch:.085},
  bow:{target:[14.3,9.2,19.0],distance:12.4,yaw:.71,pitch:.042},
  'freight-bridge':{target:[-1.55,3.54,21.68],distance:8.1,yaw:.81,pitch:.072},
  'freight-side':{target:[-7.8,3.55,21.35],distance:21.5,yaw:.28,pitch:.024,detail:23},
  'liner-bridge':{target:[5.35,3.54,21.68],distance:8.1,yaw:.81,pitch:.072},
  'liner-side':{target:[-4.35,3.7,21.2],distance:24.0,yaw:.185,pitch:.028},
  'liner-door':{target:[-11.6,2.61,26.0],distance:15.6,yaw:.72,pitch:.113},
  'faces-family':{target:[5.8,1.1,40.3],distance:15.8,yaw:1.14,pitch:.075,detail:37},
  'faces-deck':{target:[-10.9,1.64,34.2],distance:9.6,yaw:.36,pitch:.064,detail:44},
}[process.env.AIRSHIP_CAMERA];
if (overhead){
  scene.header.camTarget=widePlan?[5.0,0,49]:[-1,0,38.9];
  scene.header.camDist=widePlan?115:58;
  scene.header.camYaw=0;
  scene.header.camPitch=Math.PI/2-.001;
  scene.header.detail=widePlan?5.5:10.2;
}
if (inspection) {
  scene.header.camTarget=inspection.target;
  scene.header.camDist=inspection.distance;
  scene.header.camYaw=inspection.yaw;
  scene.header.camPitch=inspection.pitch;
  scene.header.detail=inspection.detail??15.5;
}
const home={target:[...scene.header.camTarget],distance:scene.header.camDist};
const painter=createPainter(gpu,scene);
const grid=painter.resize(width,height);
await painter.compile();

function cycleTime(time) {
  const t=(time+duration)%duration;
  const s=t>duration/2?t-duration:t;
  if (Math.abs(s)>.56) return t;
  const feather=1-(s/.56)**2;
  return (t-.38*s*feather**2+duration)%duration;
}

async function draw(time) {
  const t=cycleTime(time);
  const header=scene.header;
  const pose=overhead||inspection?{yaw:header.camYaw,pitch:header.camPitch,seconds:t}:sceneCamera(header,home,t);
  const next=frame(gpu);
  painter.encode(next,pose);
  next.submit();
  return painter.picture.color.read({mipLevel:0,region:'all'});
}

async function exportPng(path,t){
  const image=new PNG({width:grid.columns,height:grid.rows});
  image.data=Buffer.from(await draw(t));
  const {writeFile}=await import('node:fs/promises');
  await writeFile(path,PNG.sync.write(image));
}

try {
  if (outputPath.endsWith('.png')){
    await exportPng(outputPath,Number(ambiencePath||30));
  } else {
    const a=await draw(0), b=await draw(duration);
    if (!Buffer.from(a).equals(Buffer.from(b))) throw new Error('The origin and endpoint do not match');
    const args=['-n','-hide_banner','-loglevel','warning','-f','rawvideo','-pixel_format','rgba',
      '-video_size',grid.columns+'x'+grid.rows,'-framerate',String(fps),'-i','pipe:0'];
    if (ambiencePath) args.push('-ss',String(start),'-t',String(finish-start),'-i',ambiencePath,'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','256k');
    args.push('-vf','scale=1920:1080:flags=neighbor:out_color_matrix=bt709,format=yuv420p',
      '-c:v','libx264','-preset','medium','-crf','18',
      '-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-movflags','+faststart',outputPath);
    const encoder=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']});
    const done=once(encoder,'close');
    encoder.stdin.on('error',error=>{throw error;});
    console.log(grid.columns+'x'+grid.rows,'pixel grid;',frames,'frames;',gpu.adapter);
    for (let i=0;i<frames;i++){
      if (!encoder.stdin.write(i===0&&start===0?a:await draw(start+i/fps))) await once(encoder.stdin,'drain');
      if (i%300===0) console.log(i+'/'+frames);
    }
    encoder.stdin.end();
    const [code]=await done;
    if (code!==0) throw new Error('FFmpeg exit '+code);
  }
} finally {
  gpu.dispose();
}
