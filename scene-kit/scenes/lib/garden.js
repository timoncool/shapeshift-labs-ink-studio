// Детали The Garden (Inkwell Rebirth, siliconjungle): тёплый вечерний свет на двух рампах — r в тени (индиго), s на солнце (золото).
// Палитра GARDEN_PAL и материалы gardenMats() — по оригиналу; свою палитру подставлять с тем же порядком ролей.
// Солнце сцены: низкое и сильное, S.sun = norm([-0.68, 0.36, -0.64]); S.sunK = 0.95; S.amb = 0.15; S.sky = 0.22.

// 0 пустота · 1–7 индиго от тёмного к бледно-сиреневому · 8–14 золото от умбры к сливочному · 15–19 зелень от бирюзы в тени к оливковому золоту · 20 дымка
const GARDEN_PAL = [0x07060f, 0x0f0d1f, 0x1a1736, 0x27264f, 0x383a6b, 0x4f5689, 0x6c78a8, 0x98a6cc, 0x2a160f, 0x4e2a14, 0x7e4716, 0xb2701c, 0xdea032,
  0xf4cf5e, 0xfff1b6, 0x16233a, 0x213a48, 0x36533f, 0x5f6c36, 0x8f8a30, 0x2e2c5c];

function gardenMats(K) {
  const MOSS = { r: [15, 16], s: [17, 18, 19], min: 0.62 };
  return {
    GRASS: { r: [15, 15, 16, 17], s: [16, 17, 18, 19], blade: { h: 0.12, w: 0.03 } }, MOSS,
    STONE: { r: [1, 2, 3, 4], s: [4, 10, 11, 12], top: MOSS },                          // top — мох на верхних гранях
    ROCK: { r: [1, 2, 3, 4], s: [4, 10, 11, 12], top: { r: [15, 16], s: [17, 18, 19], min: 0.7 } },
    BARK: { r: [1, 8, 9], s: [9, 10, 11], root: -0.35, mod: K.tex.range(K.tex.wave(9, { dir: [1, 0.15, 0.6], warp: 0.4, sharp: 0.5 }), 0, 1, -0.12, 0.1) },
    LEAF: { r: [10, 11, 11, 12], s: [12, 13, 13, 14], root: -0.25, fl: { k: 11, ph: 2, sp: 1.6, rg: 0.018 } },
    LEAF2: { r: [9, 10, 11], s: [11, 12, 13], root: -0.25, fl: { k: 11, ph: 2, sp: 1.6, rg: 0.018 } },
    CAP: { r: [9, 10, 11], s: [11, 12, 13, 14] }, STEM: { r: [4, 5], s: [5, 6, 7], root: -0.3 }, SPOT: { r: [7, 14], s: [14, 14] },
    PET: { r: [11, 12], s: [12, 13, 14] }, EYE: { r: [9, 10], s: [10, 11] }, STALK: { r: [15, 16], s: [17, 18] },
    FROND: { r: [15, 16, 17], s: [17, 18, 19], root: -0.3 },
    MLEAF: { r: [15, 16, 16, 17], s: [17, 18, 19], root: -0.3 }, BELL: { r: [4, 5], s: [5, 6, 7] }, BSTEM: { r: [15, 16], s: [16, 17] }
  };
}

const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Выросшее дерево с золотой кроной. Вызывать после S.ready() (нужно поле S.sdf). Возвращает tree (tips — концы ветвей).
function grownTree(ctx, M, at, { len = 2.15, r = 0.27, depth = 4, seed = 1, leaves = 44, crown = 0.58, dapple = true } = {}) {
  const { K, B, S } = ctx, G = K.grow, norm = B.norm;
  const tree = G.branch({ at, dir: [0.15, 1, 0.2], len, r, depth, forks: 2, spread: 0.66, shrink: 0.71, light: S.sun, lean: 0.25, droop: 0.12, sdf: S.sdf, margin: 0.45, seed: seed * 13 + 4 });
  G.limbs(S, tree, M.BARK, { res: 0.055 });
  if (dapple) { let cx = 0, cy = 0, cz = 0; tree.tips.forEach(t => { cx += t.p[0] / tree.tips.length; cy += t.p[1] / tree.tips.length; cz += t.p[2] / tree.tips.length; });
    const CRW = Math.max(...tree.tips.map(t => Math.hypot(t.p[0] - cx, t.p[2] - cz))) + 0.6, under = (x, z) => tree.tips.some(t => Math.hypot(x - t.p[0], z - t.p[2]) < 0.95);
    const sh = K.dapple({ sun: S.sun, y: cy, at: [cx, cz], r: CRW * 0.8, n: 6, size: [0.18, 0.36], seed: seed * 7 + 3, cover: under, under: 0.24, floor: 0 });
    S.mask = sh.mask;   // пятна солнца под кроной
  }
  const put1 = G.leaves(S, M.LEAF, { res: 0.17, sway: { amp: 0.04, sp: 1.6 } }), put2 = G.leaves(S, M.LEAF2, { res: 0.17, wide: 0.34, sway: { amp: 0.04, sp: 1.6 } });
  tree.tips.forEach((t, i) => { const R = G.dice(seed * 7 + i * 11);
    for (const f of G.arrange('spiral', leaves, { r: crown, dome: 0.85 })) { const q = G.put(f, [t.p[0] + t.dir[0] * 0.15, t.p[1] + t.dir[1] * 0.15, t.p[2] + t.dir[2] * 0.15], R() * 6.28, 1), d = norm([q.dir[0] + t.dir[0] * 0.5, q.dir[1] + 0.2, q.dir[2] + t.dir[2] * 0.5]), L = 0.25 + 0.1 * R();
      (R() < 0.4 ? put2 : put1)(q.p, [d[0], d[1] - 0.25, d[2]], norm(cr(d, [0, 0.001, 1])).map((v, k) => v * 0.4 + [0, 1, 0][k] * 0.6), L); } });
  return tree;
}

// Валун, уложенный слоями и осевший в землю
function settledRock(ctx, M, c, r, { seed = 1, squash = [1.1, 0.8, 1] } = {}) {
  const { K, S } = ctx; c = [c[0], ctx.hf(c[0], c[2]) + 2, c[2]];
  K.grow.rock(S, c, r, M.ROCK, { seed, squash, facets: 8, chip: 0.3, beds: { n: 5, depth: 0.07 * r, tilt: [0.16, 0.06] }, worn: 0.12, res: 0.07, settle: true, lean: 0.4, bury: 0.18, flat: 0.12 });
}

// Виды растений. Каждый: G.species(...) — потом .sow(S, G.scatter(S, {...}), {...}). Помощник plant() делает это одним вызовом.
function species(ctx, M, seed = 1) {
  const { K, B } = ctx, G = K.grow, norm = B.norm, support = require(require('node:path').resolve(process.env.INK_STUDIO || 'ink-studio','examples/inkwell-rebirth/garden-support.js'))({ KIT: K });
  const mushroom = G.species({ name: 'mushroom', seed: seed + 1, vary: { h: [0.3, 0.75], cap: [0.2, 0.4], spots: [3, 7.99], tip: [-0.12, 0.12] }, limits: { h: [0.1, 1.4], cap: [0.08, 0.7], spots: [0, 14], tip: [-0.4, 0.4] },
    make: (Sx, at, v, k) => support.sculptGardenMushroom(Sx, at, v, k, { cap: M.CAP, stem: M.STEM, spot: M.SPOT }) });
  const flower = G.species({ name: 'flower', seed: seed + 2, vary: { h: [0.22, 0.5], r: [0.12, 0.22], open: [0.55, 0.95], lean: [-0.1, 0.1] }, limits: { h: [0.1, 1.2], r: [0.05, 0.5], open: [0, 1], lean: [-0.4, 0.4] },
    make(Sx, at, v, k) { const h = v.h * k, head = [at[0] + v.lean * h, at[1] + h, at[2] + v.lean * 0.5 * h], yaw = v.rnd() * 6.28;
      Sx.tube([[at[0], at[1] - 0.04, at[2]], head], 0.022 * k, 0.018 * k, M.STALK, { res: 0.045 }); Sx.ball([head[0], head[1] + 0.02, head[2]], 0.05 * k, M.EYE, { res: 0.045 });
      for (const f of G.arrange('rosette', 0, { rings: 2, per: 5, r: v.r * k, open: v.open })) { const q = G.put(f, head, yaw, 1), U = q.dir, L = q.s;
        K.sweep(Sx, [q.p, [q.p[0] + U[0] * L * 0.5, q.p[1] + U[1] * L * 0.5 + 0.01, q.p[2] + U[2] * L * 0.5], [q.p[0] + U[0] * L, q.p[1] + U[1] * L, q.p[2] + U[2] * L]], { w: K.sweep.leaf(L * 0.32, 0.01), h: 0.01, cup: 2 }, M.PET, { up: norm(cr(U, cr([0, 1, 0.001], U))), res: 0.045 }); } } });
  const fern = G.species({ name: 'fern', seed: seed + 3, vary: { h: [0.4, 0.8], r: [0.24, 0.4] }, limits: { h: [0.15, 1.5], r: [0.1, 0.8] },
    make(Sx, at, v, k) { const h = v.h * k, yaw = v.rnd() * 6.28; Sx.tube([[at[0], at[1] - 0.04, at[2]], [at[0], at[1] + h, at[2]]], 0.022 * k, 0.012 * k, M.FROND, { res: 0.035 });
      for (const f of G.arrange('whorl', 0, { rings: 4, per: 5, r: v.r * k, rise: h / 4.4, taper: 0.62, lift: 0.45 })) { const q = G.put(f, [at[0], at[1] + h * 0.16, at[2]], yaw, 1);
        K.sweep(Sx, [q.p, [q.p[0] + q.dir[0] * q.s * 0.55, q.p[1] + q.dir[1] * q.s * 0.55, q.p[2] + q.dir[2] * q.s * 0.55], [q.p[0] + q.dir[0] * q.s, q.p[1] + q.dir[1] * q.s * 0.5, q.p[2] + q.dir[2] * q.s]], { w: K.sweep.leaf(q.s * 0.22), h: 0.008, fold: 0.25 }, M.FROND, { up: [0, 1, 0], res: 0.045 }); } } });
  const mound = G.species({ name: 'mound', seed: seed + 4, vary: { r: [0.3, 0.5], open: [0.6, 0.85], sprays: [0, 3.99], tall: [0.25, 0.45] }, limits: { r: [0.1, 1], open: [0, 1], sprays: [0, 8], tall: [0.1, 1] },
    make(Sx, at, v, k) { const yaw = v.rnd() * 6.28, R0 = v.r * k;
      for (const f of G.arrange('rosette', 0, { rings: 3, per: 6, r: R0, open: v.open })) { const q = G.put(f, [at[0], at[1] + 0.03 * k, at[2]], yaw, 1), U = q.dir, L = Math.max(0.12, q.s * R0 * 1.1);
        K.sweep(Sx, [q.p, [q.p[0] + U[0] * L * 0.5, q.p[1] + U[1] * L * 0.5 + 0.06 * L, q.p[2] + U[2] * L * 0.5], [q.p[0] + U[0] * L, q.p[1] + U[1] * L * 0.55 - 0.08 * L, q.p[2] + U[2] * L]], { w: K.sweep.leaf(L * 0.42, 0.012), h: 0.012, cup: 1.4 }, M.MLEAF, { up: norm(cr(U, cr([0, 1, 0.001], U))), res: 0.06 }); }
      for (let i = 0; i < Math.floor(v.sprays); i++) { const a = yaw + i * 2.2, h = v.tall * k * (0.8 + 0.4 * v.rnd()), b = [at[0] + Math.cos(a) * R0 * 0.25, at[1], at[2] + Math.sin(a) * R0 * 0.25], tp = [b[0] + Math.cos(a) * h * 0.25, b[1] + R0 * 0.5 + h, b[2] + Math.sin(a) * h * 0.25];
        Sx.tube([b, [b[0], b[1] + R0 * 0.4 + h * 0.5, b[2]], tp], 0.015 * k, 0.011 * k, M.BSTEM, { res: 0.04 });
        for (let j = 0; j < 5; j++) { const t = 0.45 + j * 0.13; Sx.ball([b[0] + (tp[0] - b[0]) * t + Math.cos(a + j * 2.4) * 0.035 * k, b[1] + (tp[1] - b[1]) * t, b[2] + (tp[2] - b[2]) * t + Math.sin(a + j * 2.4) * 0.035 * k], 0.032 * k * (1.1 - 0.4 * (j / 4)), M.BELL, { res: 0.03 }); } } } });
  return { mushroom, flower, fern, mound };
}

// Рассеять вид по диску: disc [x, z, радиус]; shade [0,0.5] — в тени, [0.7,1] — на солнце; where(x,z) -> 0..1
function plant(ctx, sp, { disc, n, gap = 0.6, shade, slope = [0.8, 1], size = [0.8, 1.3], where = () => 1, seed = 1, instances = 5, sway = { amp: 0.05, sp: 1.4 }, solid = false }) {
  const { K, S } = ctx, G = K.grow;
  sp.sow(S, G.scatter(S, Object.assign({ disc, n, gap, slope, size, where, seed }, shade ? { shade } : {})), { instances, sway, solid });
}

module.exports = { GARDEN_PAL, gardenMats, grownTree, settledRock, species, plant };
