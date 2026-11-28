import {createReadStream} from 'node:fs';
import {appendFile,readFile,realpath,stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const base=fileURLToPath(new URL('../',import.meta.url));
const root=await realpath(resolve(process.argv[2]??resolve(base,'site')));
const port=Number(process.argv[3]??4173);
const filePath=resolve(process.argv[4]??resolve(base,'out/camera-views.jsonl'));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png',
  '.json':'application/json','.wav':'audio/wav','.txt':'text/plain; charset=utf-8'};
let writes=Promise.resolve();

async function saveCamera(req,res) {
  const origin=req.headers.origin;
  if(origin&&origin!==`http://127.0.0.1:${port}`&&origin!==`http://localhost:${port}`)
    return res.writeHead(403).end();
  if(req.headers['content-type']!=='application/json') return res.writeHead(415).end();
  let data='';
  for await(const chunk of req) {
    if(data.length+chunk.length>2048) return res.writeHead(413).end();
    data+=chunk;
  }
  let pose;
  try {pose=JSON.parse(data);} catch {return res.writeHead(400).end();}
  const {yaw,pitch,distance,target}=pose??{};
  if(![yaw,pitch,distance].every(Number.isFinite)||distance<=0||
     !Array.isArray(target)||target.length!==3||!target.every(Number.isFinite))
    return res.writeHead(400).end();
  const write=writes.then(()=>appendFile(filePath,JSON.stringify({yaw,pitch,distance,target})+'\n','utf8'));
  writes=write.catch(()=>{});
  try {await write;} catch(error) {
    console.error(error.message);
    return res.writeHead(500).end();
  }
  res.writeHead(204).end();
}

createServer(async(req,res)=>{
  try {
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(req.method==='POST'&&path.endsWith('/camera-views')) return await saveCamera(req,res);
    if(!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
    const file=await realpath(resolve(root,'.'+(path.endsWith('/')?path+'index.html':path)));
    if(!file.startsWith(root+sep)||(await stat(file)).isDirectory()) return res.writeHead(404).end();
    const type=types[extname(file)]??'application/octet-stream';
    if(extname(file)==='.html'){
      const page=(await readFile(file,'utf8')).replace('data-record="download"','data-record="file"');
      return res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(req.method==='HEAD'?undefined:page);
    }
    res.writeHead(200,{'Content-Type':type,'Content-Length':(await stat(file)).size,'Cache-Control':'no-store'});
    if(req.method==='HEAD') return res.end();
    const stream=createReadStream(file);
    res.on('close',()=>stream.destroy());
    stream.on('error',()=>res.destroy());
    stream.pipe(res);
  } catch {
    if(!res.headersSent) res.writeHead(404).end();
    else res.destroy();
  }
}).listen(port,'127.0.0.1',()=>console.log(`http://127.0.0.1:${port}/`));
