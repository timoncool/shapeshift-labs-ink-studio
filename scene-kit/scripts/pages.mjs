import {createReadStream,createWriteStream} from 'node:fs';
import {access,copyFile,cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import {createGzip} from 'node:zlib';
import {addDockLighting,browserLighting} from '../scenes/airship-dock/light-finish.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const input=resolve(process.argv[2]??join(root,'out'));
const output=resolve(process.argv[3]??join(root,'site'));
const player=join(output,'player');
const catalog=JSON.parse(await readFile(join(root,'demos.json'),'utf8'));
const entries=[];
const has=path=>access(path).then(()=>true,()=>false);
const html=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const moduleNames=['vgpu','@vgpu/core','@vgpu/wgsl','@vgpu/adapter-mock'];
const browserNames=new Map(moduleNames.map(name=>[name,'../player/deps/'+name+'/dist/index.js']));
browserNames.set('@vgpu/wgsl/prepare','../player/deps/@vgpu/wgsl/dist/prepare.js');
const importMap=JSON.stringify({imports:Object.fromEntries(browserNames)});

await mkdir(player,{recursive:true});
for(const name of ['camera.js','motion.js','order.js','painter.js','scene.js','live.mjs','spatial-audio.mjs','player.css'])
  await copyFile(join(root,'player',name),join(player,name));
for(const name of ['camera-motion.mjs','rigid-order.mjs'])
  await copyFile(join(root,'scenes','airship-dock',name),join(player,name));
const stock=await readFile(join(root,'player','painter.js'),'utf8');
const patched=stock.replace("import { createOrder } from './order.js';",`import { createOrder as originalOrder } from './order.js';
import { makeRigidOrder } from './rigid-order.mjs';
import { restCentre } from './scene.js';
const createOrder=scene=>makeRigidOrder(scene,restCentre,frameAt,originalOrder,NO_DEPTH);`);
if(patched===stock) throw new Error('Could not attach the Airship Dock depth sorter');
await writeFile(join(player,'airship-painter.js'),addDockLighting(patched,'./dock-light.js'));
await writeFile(join(player,'dock-light.js'),browserLighting());
for(const name of moduleNames){
  const source=join(root,'player','node_modules',name);
  const destination=join(player,'deps',name);
  await cp(join(source,'dist'),join(destination,'dist'),{
    recursive:true,
    filter:entry=>!(/\.(?:map|ts|md)$/.test(entry)||/[/\\](?:cli|three)$/.test(entry)),
  });
  await copyFile(join(source,'LICENSE'),join(destination,'LICENSE'));
}
await cp(join(root,'licenses'),join(output,'licenses'),{recursive:true});
await copyFile(join(root,'LICENSE'),join(output,'LICENSE'));

const template=await readFile(join(root,'player','index.html'),'utf8');
for(const demo of catalog) {
  const from=join(input,demo.id), to=join(output,demo.id);
  if(!await has(join(from,'scene.bin'))) continue;
  await mkdir(to,{recursive:true});
  await pipeline(createReadStream(join(from,'scene.bin')),createGzip({level:6}),createWriteStream(join(to,'scene.bin.gz')));
  await copyFile(join(from,'still.png'),join(to,'still.png'));
  const preview=join(root,'docs','previews',demo.id+'.png');
  await copyFile(await has(preview)?preview:join(from,'still.png'),join(to,'preview.png'));
  const spatial=await has(join(from,'audio-scene.json'));
  const audioFiles=spatial?['audio-scene.json','audio-bed.wav','audio-engines.wav','audio-foley.wav']:['ambience.wav'];
  const hasAudio=spatial||await has(join(from,'ambience.wav'));
  if(hasAudio) for(const name of audioFiles) await copyFile(join(from,name),join(to,name));
  const sound=hasAudio?`<button id="sound" type="button" data-spatial="${spatial}" disabled aria-pressed="false">Включить звук</button>`:'';
  await writeFile(join(to,'index.html'),template
    .replaceAll('__TITLE__',html(demo.title)).replace('__PROFILE__',html(demo.profile??'standard'))
    .replace('__SOUND__',sound).replace('__IMPORTS__',importMap));
  entries.push(demo);
}

if(!entries.length) throw new Error('No baked scenes in '+input);
const project='https://github.com/timoncool/shapeshift-labs-ink-studio/tree/main/scene-kit';
const cards=entries.map(demo=>`<article><a href="./${demo.id}/"><img src="./${demo.id}/preview.png" alt="" loading="lazy"><h2>${html(demo.title)}</h2></a><p>${html(demo.description)}</p></article>`);
await writeFile(join(output,'index.html'),`<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Ink Studio · Интерактивные сцены</title>
<link rel="stylesheet" href="./player/player.css"><style>
body{justify-items:stretch;max-width:1220px;margin:auto;padding:30px 18px}
.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,315px),1fr));gap:18px}
article{background:var(--panel);border:1px solid var(--line);overflow:hidden;border-radius:8px}
article a{display:block;color:var(--ink);text-decoration:none}
article a:hover h2{text-decoration:underline}article img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;image-rendering:pixelated}
article h2{margin:12px 16px 4px;font-size:1.16rem}article p{margin:0 16px 16px;color:var(--muted)}
</style></head><body><header><h1>Интерактивные сцены Ink Studio</h1><a href="${project}">Код, скилл и библиотека</a></header>
<p>Откройте сцену в браузере с WebGPU. Под кадром доступны пауза, перемотка и ручная камера.</p><main class="gallery">${cards.join('')}</main>
</body></html>`);
await writeFile(join(output,'.nojekyll'),'');
console.log('Pages: '+entries.map(scene=>scene.id).join(', '));
