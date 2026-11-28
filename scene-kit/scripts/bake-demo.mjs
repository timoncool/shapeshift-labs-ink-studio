import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {copyFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const commands={
  'airship-dock':['airship-dock/scene.cjs',150,'airship-dock/bake.cjs'],
  'dusk-train-long':['dusk-train-long/scene.js',120],
  'neuro-stream':['neuro-stream.js',8],
  'brain-on-air':['brain-on-air.js',8],
  shrine:['shrine-lib.js',8],
};
const id=process.argv[2];
if(!Object.hasOwn(commands,id)) throw new Error('Choose a demo: '+Object.keys(commands).join(', '));
const audio=process.argv.includes('--audio');
const [name,duration,baker]=commands[id];
const output=join(root,'out',id);
const env={...process.env,INK_STUDIO:resolve(process.env.INK_STUDIO??join(root,'..')),INK_BAKE:String(duration)};
const python=process.env.PYTHON??'python';
const node=process.execPath;
const run=(command,args,stdio=['ignore','inherit','inherit'],cwd=root)=>spawn(command,args,{cwd,env,stdio});
async function complete(child) {
  const [code,signal]=await once(child,'exit');
  if(code!==0) throw new Error('Command failed: '+child.spawnfile+' ('+(signal??code)+')');
}
await mkdir(output,{recursive:true});
await complete(run(node,[join(root,baker?'scenes':'kit',baker??'bake.cjs'),join(root,'scenes',name),
  String(duration),join(output,'scene.bin')]));
await copyFile(join(root,'docs','previews',id+'.png'),join(output,'still.png'));

if(audio&&id==='airship-dock'){
  const folder=join(root,'scenes',id);
  const producer=run(node,[join(folder,'sound-score.cjs')],['ignore','pipe','inherit']);
  const consumer=run(python,[join(folder,'ambience.py'),join(output,'ambience.wav'),join(output,'audio')],['pipe','inherit','inherit']);
  consumer.stdin.on('error',error=>{if(error.code!=='EPIPE')throw error;});
  producer.stdout.pipe(consumer.stdin);
  await Promise.all([complete(producer),complete(consumer)]);
  await copyFile(join(output,'audio.json'),join(output,'audio-scene.json'));
}
if(audio&&id==='dusk-train-long'){
  for(const file of ['ambience.py','smooth-audio.py'])
    await copyFile(join(root,'scenes',id,file),join(output,file));
  await complete(run(python,[join(output,'ambience.py')]));
  await complete(run(python,[join(output,'smooth-audio.py')]));
  await copyFile(join(output,'ambience-final.wav'),join(output,'ambience.wav'));
}
console.log(output);
