// Лесной родник: детали из трёх сцен автора — лес (Hush Wood), камень (Watcher), вода (Last Transmission).
module.exports = ({ makeBuilder, makeSculpt, KIT }) => ({ id: 'spring-lib', name: 'Forest spring (library)', seed: 31, build(seed) {
  const { makeCtx, DEFAULT_ROLES, PALETTES } = require('./lib/core'), F = require('./lib/forest'), St = require('./lib/stone'), Wt = require('./lib/water');
  const PAL = PALETTES.hush.concat([0x0c2438, 0x163c58, 0x2a6a88, 0x7ab8d0, 0xb8e4f0, 0xf4fcff]);   // 10–15: вода
  const K = KIT, B = makeBuilder(seed, PAL), S = K.sculpt(makeSculpt(B)), Rc = K.creature(B, S);
  S.sun = B.norm([-0.2, 1, 0.3]); S.sunK = 0.1; S.amb = 0.1; S.sky = 0.14; S.res = 0.1;
  const PC = [1.0, 2.6], pe = (x, z) => Math.hypot((x - PC[0]) / 3.6, (z - PC[1]) / 2.4), WY = -0.32;
  const hf = (x, z) => 0.25 * B.fbm(x * 0.15 + 4, z * 0.15, 1.5, 2) - 0.12 - 0.6 * Math.max(0, 1 - pe(x, z) * 0.85);
  const ctx = makeCtx(K, B, S, { roles: Object.assign({}, DEFAULT_ROLES, { water: [10, 11, 12, 13, 14, 15] }), hf });
  const SWARMS = [[-4.6, 2.0, 2.6, 11, 1.0], [5.6, 2.2, 3.4, 10, 0.8]];
  F.swarmLights(ctx, SWARMS); S.lights.push({ p: [1, 0.6, 2.6], r: 6, s: 0.5 });
  F.forestGround(ctx, { rad: 11 });
  const top = St.steppedDais(ctx, [-1.2, 0, -2.6], { half: 1.6, top: 2.2, base: 3.2, steps: 5 });
  St.twistedColumn(ctx, -3.6, -3.6, { h: 4.6, twist: -0.5 }); St.twistedColumn(ctx, 1.2, -3.6, { h: 4.6, twist: 0.5 });
  F.tree(ctx, -6.4, -2.0, 10, 1.3, 0.12, 0.6, { slant: 0.3, eye: 0.26, mw: 0.42, mh: 0.2 });
  F.tree(ctx, 6.6, -1.4, 9.5, 1.2, -0.12, -0.6, { slant: -0.25, eye: 0.28, mw: 0.3, mh: 0.32, shy: true });
  for (const t of [[-9.0, 2.6, 7, 0.9, 0.1, 1.0], [0, -8.6, 11, 1.1, 0.06, 0], [9.2, 3.0, 7.5, 0.95, -0.1, -1.0]]) F.tree(ctx, ...t);
  F.farTrees(ctx, [[-8.6, -6.0, 9, 0.7, 0.2], [6.6, -8.4, 10, 0.8, 0.15], [-4.0, -9.4, 10, 0.8, -0.1]]);
  F.crows(ctx, [[1.2, ctx.hf(1.2, -3.6) + 5.2, -3.6]]);
  S.bake();
  Wt.pond(ctx, { edge: pe, box: [-3, 5, -0.4, 5.6], y: WY });
  Wt.waterfall(ctx, { lip: [-1.2, top - 0.05, -1.0], base: [-0.6, WY, 0.6], width: 1.1 });
  Wt.splashRings(ctx, [-0.6, WY, 0.8], WY);
  Wt.reeds(ctx, [[3.9, 4.2], [4.4, 1.6], [-2.2, 4.4]], WY, [4, 5, 5], 6);
  F.hangingMoss(ctx); F.glowingMouths(ctx, Rc); F.fallingLeaves(ctx); F.eyesInDark(ctx); F.ferns(ctx, 20, (x, z) => pe(x, z) < 1.2 || Math.hypot(x + 1.2, z + 2.6) < 3.6); F.fireflies(ctx, SWARMS); F.mist(ctx);
  const W = B.finish({ cam: { target: [0, 1.4, 1.2], dist: 27, pitch: 0.36, yaw: 0.25, sway: 0.25 }, detail: 12.5, palName: 'Spring', dither: 0.28, radius: 12, ao: { k: 0.5, range: 0.7 }, fog: { c: 0, start: 0.68, max: 0.7 } });
  return F.windAndEyes(ctx, Rc, W);
}});
