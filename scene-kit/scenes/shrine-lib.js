// Святилище, собранное на библиотеке деталей. Палитру меняет одна строка: PALETTE.
const PALETTE = process.env.INK_PALETTE || 'hush';
module.exports = ({ makeBuilder, makeSculpt, KIT }) => ({ id: 'shrine-lib', name: 'Shrine (library)', seed: 23, build(seed) {
  const { makeCtx, DEFAULT_ROLES, PALETTES } = require('./lib/core'), F = require('./lib/forest'), St = require('./lib/stone');
  const K = KIT, B = makeBuilder(seed, PALETTES[PALETTE]), S = K.sculpt(makeSculpt(B)), Rc = process.env.INK_BAKE ? null : K.creature(B, S), rig = process.env.INK_BAKE ? K.rig(B, S) : null;
  S.sun = B.norm([-0.2, 1, 0.3]); S.sunK = 0.08; S.amb = 0.08; S.sky = 0.12; S.res = 0.1;
  const hf = (x, z) => 0.25 * B.fbm(x * 0.15 + 4, z * 0.15, 1.5, 2) - 0.12, ctx = makeCtx(K, B, S, { roles: DEFAULT_ROLES, hf });
  const SWARMS = [[-4.4, 2.2, 3.0, 12, 1.0], [4.6, 2.2, 3.2, 11, 0.9], [0, 2.4, -3.6, 8, 0.6]];
  F.swarmLights(ctx, SWARMS);
  F.forestGround(ctx);
  const top = St.steppedDais(ctx, [0, 0, 1.5]); St.postRing(ctx, [0, 0, 1.5]);
  const capL = St.twistedColumn(ctx, -3.4, -1.6, { twist: -0.55 }), capR = St.twistedColumn(ctx, 3.4, -1.6, { twist: 0.55 });
  St.glowStone(ctx, [0, top + 0.9, 1.5]);
  F.tree(ctx, -6.2, -3.4, 10, 1.3, 0.12, 0.55, { slant: 0.3, eye: 0.26, mw: 0.42, mh: 0.2 });
  F.tree(ctx, 6.4, -3.0, 9.5, 1.2, -0.12, -0.55, { slant: -0.25, eye: 0.28, mw: 0.3, mh: 0.32, shy: true });
  F.tree(ctx, 9.0, 3.0, 7.5, 1.0, -0.1, -0.9, { hole: true });
  for (const t of [[-9.4, 1.6, 7, 0.9, 0.1, 1.0], [0, -8.6, 11, 1.1, 0.06, 0], [-4.2, -8.0, 9, 0.9, 0.1, 0.3], [4.6, -7.8, 9.5, 0.95, -0.1, -0.3]]) F.tree(ctx, ...t);
  F.farTrees(ctx, [[-9.6, -5.6, 9, 0.7, 0.2], [-6.6, -8.8, 11, 0.8, -0.1], [7.2, -8.6, 10, 0.8, 0.15], [9.8, -4.6, 9, 0.7, -0.2]]);
  F.gravestones(ctx, [[-3.6, 4.6, 0.2, 0.12], [3.9, 5.0, 0.5, 0.16], [-6.4, 5.4, 0.9, 0.08]]);
  F.crows(ctx, [[-3.4, capL + 0.1, -1.6], [3.4, capR + 0.1, -1.6]]);
  S.bake();
  F.hangingMoss(ctx); if (Rc) F.glowingMouths(ctx, Rc); F.fallingLeaves(ctx); F.bats(ctx); F.eyesInDark(ctx); F.ferns(ctx, 24, (x, z) => Math.hypot(x, z - 1.5) < 5.5); F.fireflies(ctx, SWARMS); F.mist(ctx);
  const W = B.finish({ cam: { target: [0, 3.2, 0.5], dist: 24, pitch: 0.16, yaw: 0.3, sway: 0.25 }, detail: 12.5, palName: 'Shrine', dither: 0.28, radius: 13, ao: { k: 0.5, range: 0.7 }, fog: { c: 0, start: 0.68, max: 0.7 } });
  // для запекания в файл splat-scenes (GIF, веб-плеер): кости не переносятся — без анимации деревьев, скорости подогнаны под петлю
  if (process.env.INK_BAKE) return require('../kit/loop.cjs')(F.windRig(ctx, rig, W, +process.env.INK_BAKE), +process.env.INK_BAKE);
  return F.windAndEyes(ctx, Rc, W);
}});
