const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const png = require('../cli/png.js');

const cli = path.resolve(__dirname, '../cli/ink-studio.js');

test('model-build writes editable scenes, GLB meshes and PNG previews', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ink-voxel-model-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const write = (name, data) => fs.writeFileSync(path.join(directory, name), data);
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd: directory, encoding: 'utf8' });
  const pixel = png.encode(2, 2, Buffer.from([233, 172, 95, 79, 127, 72, 79, 127, 72, 233, 172, 95]));
  write('map.png', pixel);
  write('cloud.ply', 'ply\nformat ascii 1.0\nelement vertex 4\nproperty float x\nproperty float y\nproperty float z\nend_header\n0 0 0\n1 0 0\n0 1 0\n0 0 1\n');
  const recipes = {
    vox: { cell: 0.2, colours: { w: '#926845' }, layers: ['www/www', 'w.w/w.w'] },
    terrain: { height: { noise: { size: [5, 4], seed: 4 } }, levels: 4 },
    depth: { image: 'map.png', depth: 'map.png', colours: 2, layers: 3 },
    level: { map: ['##', '#.'], block: 0.5, tiles: { '#': { wall: true, colour: '#83654e' }, '.': { floor: 0, colour: '#618550' } } },
    splat: { ply: 'cloud.ply', resolution: 8, colours: 1, fill: false }
  };
  for (const [kind, recipe] of Object.entries(recipes)) {
    write(`${kind}.json`, JSON.stringify(recipe));
    const result = run('model-build', kind, `${kind}.json`, '--out', kind);
    assert.equal(result.status, 0, `${kind}: ${result.stderr}`);
    const read = name => fs.readFileSync(path.join(directory, kind, name));
    assert.equal(JSON.parse(read('scene.json')).solids[0].kind, 'vox');
    assert.equal(read('model.glb').subarray(0, 4).toString(), 'glTF');
    assert.equal(read('raw.png').subarray(1, 4).toString(), 'PNG');
  }

  const repeat = run('model-build', 'vox', 'vox.json', '--out', 'vox');
  assert.equal(repeat.status, 1);
  assert.match(repeat.stderr, /already exists/);
  const rebuild = run('model-build', 'vox', 'vox.json', '--out', 'vox', '--overwrite');
  assert.equal(rebuild.status, 0, rebuild.stderr);
  const rendered = run('render', 'vox/scene.json', '--out', 'render.png', '--w', '96', '--h', '54');
  assert.equal(rendered.status, 0, rendered.stderr);
  assert.equal(fs.readFileSync(path.join(directory, 'render.png')).subarray(1, 4).toString(), 'PNG');

  const requests = [
    { method: 'initialize', params: { protocolVersion: '2025-06-18' } },
    { method: 'tools/list' },
    { method: 'tools/call', params: { name: 'model_build', arguments: { engine: 'vox', source: 'vox.json', out: 'mcp' } } }
  ];
  const mcp = spawnSync(process.execPath, [path.resolve(__dirname, '../agent/mcp-server.js'), '--root', directory], {
    encoding: 'utf8', input: requests.map((request, id) => JSON.stringify({ jsonrpc: '2.0', id, ...request }) + '\n').join('')
  });
  assert.equal(mcp.status, 0, mcp.stderr);
  const [init, tools, result] = mcp.stdout.trim().split('\n').map(line => JSON.parse(line).result);
  assert.equal(init.protocolVersion, '2025-06-18');
  assert.equal(tools.tools[0].name, 'model_build');
  assert.equal(result.structuredContent.blocks, 10);
  assert.equal(result.structuredContent.scene, path.join(directory, 'mcp', 'scene.json'));
});
