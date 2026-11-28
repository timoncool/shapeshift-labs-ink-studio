// Новая сцена на детали Garden: холм с золотым деревом, валуны, грибы в тени, цветы на солнце, папоротник, кусты-колокольчики.
module.exports = ({ makeBuilder, makeSculpt, KIT }) => ({ id: 'meadow-lib', name: 'Golden meadow (library)', seed: 11, build(seed) {
  const { makeCtx } = require('./lib/core'), Gd = require('./lib/garden');
  const K = KIT, B = makeBuilder(seed, Gd.GARDEN_PAL), S = K.sculpt(makeSculpt(B)), M = Gd.gardenMats(K), norm = B.norm;
  S.sun = norm([-0.68, 0.36, -0.64]); S.sunK = 0.95; S.amb = 0.15; S.sky = 0.22; S.res = 0.09; S.shLen = 8; S.merge = 0.3;
  const hf = (x, z) => 1.2 * Math.exp(-((x + 1.5) ** 2 + (z + 1.5) ** 2) / 9) + 0.2 * B.fbm(x * 0.2, z * 0.2, 3, 3) - 0.1;
  const ctx = makeCtx(K, B, S, { roles: {}, hf });
  S.ground(M.GRASS, { rad: 8.5, zs: 1.05, res: 0.09, h: hf });
  Gd.settledRock(ctx, M, [4.2, 0, -2.0], 1.2, { seed: 3 }); Gd.settledRock(ctx, M, [-5.0, 0, 2.0], 1.0, { seed: 5 }); Gd.settledRock(ctx, M, [3.0, 0, 3.8], 0.8, { seed: 7 });
  S.ready();
  Gd.grownTree(ctx, M, [-1.6, hf(-1.6, -1.8) - 0.15, -1.8], { seed });
  const sp = Gd.species(ctx, M, seed), away = (x, z) => Math.hypot(x + 1.6, z + 1.8) > 0.9 && Math.hypot(x, z / 1.05) < 7.6;
  Gd.plant(ctx, sp.mushroom, { disc: [-1.6, -1.8, 3], n: 14, gap: 0.5, shade: [0, 0.5], where: (x, z) => away(x, z) ? 1 : 0, seed: 21 });
  Gd.plant(ctx, sp.flower, { disc: [1, 2, 7], n: 40, gap: 0.45, shade: [0.7, 1], where: (x, z) => away(x, z) ? 1 : 0, seed: 22, sway: { amp: 0.09, sp: 1.6 } });
  Gd.plant(ctx, sp.fern, { disc: [-2, -1, 7], n: 20, gap: 1.0, shade: [0, 0.5], where: (x, z) => away(x, z) ? 1 : 0, seed: 23, sway: { amp: 0.07, sp: 1.4 } });
  Gd.plant(ctx, sp.mound, { disc: [0, 1, 8], n: 60, gap: 0.62, where: (x, z) => away(x, z) ? (B.n3(x * 0.3 + 3, z * 0.3, 5) > 0.55 ? 1 : 0) : 0, seed: 24 });
  S.bake();
  return B.finish({ cam: { target: [-0.4, 1.6, -0.4], dist: 20, pitch: 0.34, yaw: 0.42, sway: 0.18 }, detail: 13, palName: 'Meadow', dither: 0.3, radius: 10 });
}});
