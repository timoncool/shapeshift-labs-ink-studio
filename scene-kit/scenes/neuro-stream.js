// Анонс стрима: ночной лес проснулся, посреди поляны старая неоновая вывеска «НЕЙРО-СТРИМ», буква Й барахлит.
const L = 8;
const GLYPHS = {
  'Н': ['0006', '4046', '0343'], 'Е': ['40000646', '0333'], 'Р': ['00063645443303'], 'О': ['100105163645413010'],
  'С': ['4536160501103041'], 'Т': ['0646', '2620'], 'М': ['0006234640'], 'И': ['06004640'], 'Й': ['05004540', '162736']
};
module.exports = ({ makeBuilder, makeSculpt, KIT }) => ({ id: 'neuro-stream', name: 'Neuro stream', seed: 27, build(seed) {
  const { makeCtx, DEFAULT_ROLES, PALETTES } = require('./lib/core'), F = require('./lib/forest');
  const BAKE = !!process.env.INK_BAKE, TAU = Math.PI * 2;
  // 0–9 лес hush · 10–12 розовый неон · 13–15 голубой неон · 16 ржавый металл
  const PAL = PALETTES.hush.concat([0x3a0e3a, 0xe0309e, 0xffc0ee, 0x0a3346, 0x24c4e6, 0xd2fcff, 0x3a2a26]);
  const K = KIT, B = makeBuilder(seed, PAL), S = K.sculpt(makeSculpt(B)), rig = BAKE ? K.rig(B, S) : null, Rc = BAKE ? null : K.creature(B, S);
  S.sun = B.norm([-0.2, 1, 0.3]); S.sunK = 0.07; S.amb = 0.07; S.sky = 0.1; S.res = 0.1;
  const hf = (x, z) => 0.25 * B.fbm(x * 0.15 + 4, z * 0.15, 1.5, 2) - 0.12, ctx = makeCtx(K, B, S, { roles: DEFAULT_ROLES, hf });

  // вывеска: щит на двух столбах, буквы — неоновые трубки по штрихам сетки 4×6
  const SC = [0, 4.4, -1.2], k = 0.26, R = 0.075, BW = 4.3, BH = 2.45, top = SC[1] + BH;
  const PINK = { r: [10, 11, 12], em: true, v: 0.8 }, CYAN = { r: [13, 14, 15], em: true, v: 0.8 };
  const word = (txt, cy, mat, broken) => { const n = txt.length, w = (n * 4 + (n - 1) * 1.6) * k;
    [...txt].forEach((ch, i) => { const x0 = SC[0] - w / 2 + i * 5.6 * k, m = ch === broken ? Object.assign({}, mat, { fl: { k: 1, ph: 0, sp: TAU * 13 / L } }) : mat;
      for (const s of GLYPHS[ch]) { const pts = []; for (let j = 0; j + 1 < s.length; j += 2) pts.push([x0 + +s[j] * k, cy - 3 * k + +s[j + 1] * k, SC[2] + 0.16]); S.tube(pts, R, R, m, { res: 0.035 }); } }); };
  S.lights.push({ p: [SC[0], SC[1] + 1.1, SC[2] + 1.2], r: 6.5, s: 0.9 }, { p: [SC[0], SC[1] - 1.1, SC[2] + 1.2], r: 6.5, s: 0.9 });
  const BOARD = { r: [0, 1, 16], g: [0, 0, 1, 10], mod: (x, y, z) => 0.3 * (B.n3(x * 2, y * 2, z * 2) - 0.5) };
  S.box(SC, [BW, BH, 0.08], BOARD, { rd: 0.04, res: 0.07 });
  S.box([SC[0], SC[1], SC[2] + 0.02], [BW + 0.12, BH + 0.12, 0.05], { r: [0, 16, 16] }, { rd: 0.03, res: 0.06 });
  for (const sx of [-1, 1]) S.tube([[sx * 3.1, hf(sx * 3.1, SC[2]) - 0.3, SC[2] - 0.1], [sx * 3.1, SC[1] - BH, SC[2] - 0.1]], 0.16, 0.13, { r: [0, 1, 16] }, { res: 0.06 });
  word('НЕЙРО', SC[1] + 1.05, PINK, 'Й'); word('СТРИМ', SC[1] - 1.05, CYAN);

  const SWARMS = [[-4.6, 2.2, 2.6, 10, 0.9], [4.8, 2.2, 2.8, 10, 0.9], [0, 1.4, 3.4, 7, 0.6]];
  F.swarmLights(ctx, SWARMS);
  F.forestGround(ctx, { path: (x, z) => Math.abs(x - 0.6 * Math.sin(z * 0.4)) < 0.8 && z > SC[2] });
  F.tree(ctx, -6.0, -0.6, 9.5, 1.25, 0.12, 0.75, { slant: 0.32, eye: 0.28, mw: 0.4, mh: 0.24 });
  F.tree(ctx, 6.2, -0.4, 9.0, 1.2, -0.12, -0.75, { slant: -0.2, eye: 0.3, mw: 0.3, mh: 0.34, shy: true });
  F.tree(ctx, 9.2, 4.2, 7, 1.0, -0.1, -1.0, { hole: true });
  for (const t of [[-9.4, 3.4, 7, 0.9, 0.1, 1.0], [-3.8, -6.8, 10, 1.0, 0.08, 0.3], [4.4, -7.0, 10.5, 1.05, -0.1, -0.3], [0.6, -9.2, 11, 1.0, 0.05, 0]]) F.tree(ctx, ...t);
  F.farTrees(ctx, [[-9.6, -4.6, 9, 0.7, 0.2], [-6.8, -9.0, 11, 0.8, -0.1], [7.4, -8.8, 10, 0.8, 0.15], [10.0, -3.8, 9, 0.7, -0.2]]);
  F.gravestones(ctx, [[-3.4, 4.8, 0.3, 0.12], [3.6, 5.2, -0.4, -0.14]]);
  F.crows(ctx, [[-2.6, top + 0.3, SC[2]], [2.3, top + 0.3, SC[2]]]);
  S.bake();

  // лампочки по краю щита бегут по кругу
  const bulbs = []; for (let i = 0; i < 26; i++) { const u = i / 26, per = 2 * (BW + BH), d = u * 2 * per; let x, y;
    if (d < 2 * BW) { x = -BW + d; y = BH; } else if (d < 2 * BW + 2 * BH) { x = BW; y = BH - (d - 2 * BW); } else if (d < 4 * BW + 2 * BH) { x = BW - (d - 2 * BW - 2 * BH); y = -BH; } else { x = -BW; y = -BH + (d - 4 * BW - 2 * BH); }
    bulbs.push([SC[0] + x * 1.0, SC[1] + y * 1.0]); }
  bulbs.forEach(([x, y], i) => B.iso(x, y, SC[2] + 0.18, 0.05, B.P[i % 2 ? 7 : 8], 3, { em: true, nd: true, k: 1, ph: -i * TAU * 3 / 26, sp: TAU * 2 / L }));
  F.hangingMoss(ctx); if (Rc) F.glowingMouths(ctx, Rc); else F.glowingMouths(ctx, { part: rig.own });
  F.fallingLeaves(ctx); F.bats(ctx); F.eyesInDark(ctx); F.ferns(ctx, 22, (x, z) => Math.abs(x) < 4.6 && z < 1.5 && z > -2.5); F.fireflies(ctx, SWARMS); F.mist(ctx);
  const W = B.finish({ cam: { target: [0, 4.1, 0], dist: 14.5, pitch: 0.13, yaw: 0.2, sway: 0.2 }, detail: 12.5, palName: 'Neuro', dither: 0.28, radius: 13, ao: { k: 0.5, range: 0.7 }, fog: { c: 0, start: 0.7, max: 0.65 } });
  if (BAKE) return require('../kit/loop.cjs')(F.windRig(ctx, rig, W, L), L);
  return F.windAndEyes(ctx, Rc, W);
}});
