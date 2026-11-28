'use strict';

const path = require('node:path');
const { defineOp, OpError } = require('./registry.js');
const { build, engines } = require('../cli/model-build.js');

defineOp({
  name: 'model_build',
  title: 'Build a voxel model',
  description: 'Create an editable Ink Studio voxel scene, a GLB mesh, and a PNG preview.',
  effects: 'write',
  destructive: true,
  input: {
    type: 'object', required: ['engine', 'source', 'out'], additionalProperties: false,
    properties: {
      engine: { type: 'string', enum: engines },
      source: { type: 'string', description: 'Path to the JSON recipe or PLY capture.' },
      out: { type: 'string', description: 'Output directory.' },
      size: { type: 'number', description: 'Positive target size in scene units.' },
      overwrite: { type: 'boolean', default: false }
    }
  },
  async run({ engine, source, out, size, overwrite }, { root }) {
    if (!source.trim() || !out.trim()) throw new OpError('INVALID_INPUT', 'Provide a source file and an output directory');
    const { KIT: kit } = require('../index.js').load();
    try {
      const { scene, model, raw, blocks, triangles } = await build(engine, path.resolve(root, source), {
        out: path.resolve(root, out), size, overwrite, kit
      });
      return { scene, model, raw, blocks, triangles };
    } catch (error) {
      throw new OpError(error.code === 'EXISTS' ? 'EXISTS' : 'MODEL_BUILD_FAILED', error.message);
    }
  }
});
