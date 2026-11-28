const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { SUN_SHAFT_STYLE } = require('./core.cjs');

const kit = process.env.SPLAT_KIT ?? path.resolve(__dirname,'../../kit');
const file = path.resolve(kit,'bake.cjs');
const previewTime = process.env.AIRSHIP_PREVIEW_TIME;
function replace(source,before,after){
  if (!source.includes(before)) throw new Error('Unknown baker source: '+before);
  return source.replace(before,after);
}

let source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
// This scene has no stateful simulation. Sample its analytic pose at exactly the output timestamp.
// Use the original baker for format, quantization, per-frame validation and seam measurements.
source=replace(source,'const WARM_LOOPS = 15;','const WARM_LOOPS = 0;');
source=replace(source,'kit.pose(world, T0 + f / F.FRAME_RATE);',
  previewTime === undefined
    ? `world.clock = T0 + f / F.FRAME_RATE;
    const checkFrame = process.env.AIRSHIP_FULL_VALIDATE === '1' || C > 0 || f % F.FRAME_RATE === 0 || f === frames;
    const apply = rig.apply;
    if (!checkFrame) rig.apply = () => {};
    try { world.anim.update(0, world.clock); } finally { rig.apply = apply; }`
    : 'const checkFrame = true; world.clock = 0; world.anim.update(0, '+JSON.stringify(Number(previewTime))+');');
source=replace(source,
  '    for (let i = 0; i < N; i++) {\n      if (inCloth(i)) continue;',
  '    if (checkFrame) for (let i = 0; i < N; i++) {\n      if (inCloth(i)) continue;');
// The authored valley is at y=-44, and distant sky cards extend below it. This scene never instantiates an emitter pool.
source=replace(source,'if (base[o + 1] < -30)','if (base[o + 1] < -100)');
// Reserve the scene-specific high style bit for opacity-controlled sun shafts.
source=replace(source,'const code = F.codeFromKraw(kraw),\n      part = inCloth(i) ? 0 : partOf(i);',
  `const part = inCloth(i) ? 0 : partOf(i);
    const code = F.codeFromKraw(kraw) | (rig?.names[part]?.startsWith('ray-') ? ${SUN_SHAFT_STYLE} : 0);`);
const wrapped=new Module(file,module);
wrapped.filename=file;
wrapped.paths=Module._nodeModulePaths(path.dirname(file));
wrapped._compile(source,file);
