const engines = Object.freeze(['vox', 'terrain', 'depth', 'level', 'splat']);

async function build(engine, source, { size, out, overwrite, kit }) {
  if (!engines.includes(engine)) throw new Error('Unknown modelling engine: ' + engine);
  if (size !== undefined && (!Number.isFinite(size) || size <= 0))
    throw new Error('Model size must be a positive number');
  const { buildModel } = require('./' + engine + '-model.js');
  return buildModel(source, { out, size, overwrite, kit });
}

module.exports = { build, engines };
