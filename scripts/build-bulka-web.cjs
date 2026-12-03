const {existsSync}=require('node:fs');
const {resolve,join}=require('node:path');
const {pathToFileURL}=require('node:url');

const project=resolve(__dirname,'..');
const outDir=join(project,'node_modules','.cache','ink-bulka-web');

async function buildBulkaWeb(){
  const bulka=resolve(process.env.BULKA_SOURCE_DIR??join(project,'..','music-studios','bulka'));
  const web=join(bulka,'packages','web');
  const vite=join(web,'node_modules','vite','dist','node','index.js');
  if(!existsSync(vite))
    throw new Error('Set BULKA_SOURCE_DIR to a Bulka checkout with its workspace dependencies installed');
  const {build}=await import(pathToFileURL(vite).href);
  await build({
    root:web,
    configFile:join(web,'vite.config.js'),
    build:{outDir,emptyOutDir:true},
    plugins:[{
      name:'ink-strudel-audio-node-realm',
      transform(source,id){
        if(!id.endsWith('/superdough/nodePools.mjs'))return;
        // The audio graph can supply a node from another realm. Stop at that
        // node's root prototype, rather than comparing it with our Object.
        const loop='while (proto !== Object.prototype)';
        if(source.includes(loop))return source.replace(loop,'while (proto && Object.getPrototypeOf(proto))');
      },
    }],
    logLevel:'error',
  });
  return outDir;
}

if(require.main===module)buildBulkaWeb().then(console.log,error=>{
  console.error(error.message);
  process.exitCode=1;
});

module.exports={buildBulkaWeb,outDir};
