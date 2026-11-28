// Вода из Last Transmission (Inkwell Rebirth, siliconjungle): всё сделано плоскими мазками B.dab, без геометрии.
// Роль ctx.R.water — 6 номеров палитры: [глубина, середина, светлая, пена, брызги, белый].
// Вызывать ПОСЛЕ S.bake() и ДО B.finish().

const pickRamp = (P, ramp, v) => P[ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(v * ramp.length)))]];
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Гладь пруда: edge(x, z) — 0 в центре, 1 на берегу (больше 1 — суша). box [x0, x1, z0, z1], y — уровень воды
function pond(ctx, { edge, box, y, step = 0.26 }) {
  const { B, R } = ctx, W = R.water, n3 = B.n3;
  for (let z = box[2]; z <= box[3]; z += step) for (let x = box[0]; x <= box[1]; x += step) {
    const e = edge(x, z); if (e >= 1.015) continue;
    const bed = n3(x * 0.46, z * 0.39, 4), shallows = sm(0.63, 1.0, e);
    B.dab(x, y, z, [0, 1, 0], [1, 0, 0], step * 0.68, step * 0.67, 0.014, pickRamp(B.P, [W[0], W[0], W[1], W[2], W[3]], 0.1 + 0.34 * bed + 0.32 * shallows), 0.2 + 0.31 * shallows, { nd: true });
  }
}

// Поток по жёлобу от open к close; ширина меняется от w0 до w1
function runnel(ctx, open, close, w0, w1) {
  const { B, K, R } = ctx, V = K.V, W = R.water, mix = (a, b, t) => a + (b - a) * t, rng = Math.random;
  const length = V.dist(open, close), rows = Math.ceil(length / 0.095), along = V.norm(V.sub(close, open)), side = B.norm([along[2], 0, -along[0]]), normal = V.norm(V.cross(along, side));
  for (let i = 0; i <= rows; i++) for (let j = -4; j <= 4; j++) { const u = i / rows, p = V.mad(V.lerp(open, close, u), side, mix(w0, w1, u) * j * 0.24 * 0.5), foam = (j === -4 || j === 4) && rng() > 0.54;
    B.dab(...p, normal, along, 0.068, mix(w0, w1, u) * 0.102, 0.012, B.P[foam ? W[3] : u < 0.3 ? W[1] : rng() > 0.79 ? W[3] : W[2]], foam ? 0.77 : 1.13, { k: 4, ph: i * 0.31 + j * 0.62, sp: 10.2, nd: true }); }
}

// Водопад с кромки lip до подножия base шириной width: полотно расходится на струи, брызги, пена у подножия
function waterfall(ctx, { lip, base, width }) {
  const { B, K, R } = ctx, V = K.V, W = R.water, norm = B.norm, mix = (a, b, t) => a + (b - a) * t, rng = Math.random, TAU = Math.PI * 2, drop = lip[1] - base[1];
  for (let row = 0; row <= 28; row++) { const t = row / 28, p = [mix(lip[0], base[0], t), lip[1] - t * drop, mix(lip[2], base[2], Math.sqrt(t))];
    const tangent = norm([base[0] - lip[0], -drop, (base[2] - lip[2]) * 0.5 / Math.sqrt(0.035 + t)]), normal = V.norm(V.cross(tangent, [1, 0, 0]), [0, 0, 1]);
    for (let j = -8; j <= 8; j++) { const side = j / 8, edge = Math.abs(side), flutter = B.n3(j * 0.29, row * 0.29, drop * 3); if (edge > 0.82 && flutter + (1 - t) * 0.6 < 0.88) continue;
      const strand = j % 4 === 1 || j % 5 === 2, c = strand ? (flutter > 0.63 ? W[5] : W[4]) : flutter > 0.61 ? W[3] : flutter < 0.28 ? W[0] : W[1];
      B.dab(p[0] + side * width * (0.41 + 0.23 * t), p[1], p[2] - edge * edge * 0.13 + (flutter - 0.5) * 0.06, normal, tangent, 0.046 + t * 0.019, width * (strand ? 0.026 : 0.043), 0.015, B.P[c], (strand ? 1.03 : 0.67) * (1 - edge * 0.26), { k: 7, ph: j * 0.93 + t * 34, sp: 17.3, nd: true }); } }
  for (let i = 0; i < 172; i++) { const side = rng() - 0.5, edge = Math.abs(side) * 2;
    B.stick(lip[0] + width * side - drop * 0.06, lip[1] - rng() * 0.14, mix(lip[2], base[2], 0.4 + rng() * 0.38), norm([-0.04, 1, -0.07]), 0.035 + 0.12 * rng(), 0.008 + rng() * 0.02, B.P[i % 7 ? (i % 2 ? W[4] : W[3]) : W[5]], 0.72 + 0.6 * (1 - edge), { k: 2, ph: rng(), sp: drop * (1.53 + rng() * 0.82), rg: drop * (0.92 + rng() * 0.084), ex: 0.42, nd: true }); }
  for (let i = 0; i < 98; i++) { const a = rng() * TAU, q = Math.sqrt(rng()) * width * 0.95, x = base[0] + Math.cos(a) * q, z = base[2] + Math.sin(a) * q * 0.51, white = i % 5 === 0 || q < width * 0.25;
    B.dab(x, base[1] + 0.02 + rng() * 0.035, z, [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)], 0.037 + 0.057 * rng(), 0.021 + 0.018 * rng(), 0.012, B.P[white ? W[5] : W[3]], 0.9, { k: 7, ph: a + q * 9, sp: 8.0, nd: true });
    if (i % 2 === 0) B.iso(x, base[1] + 0.03, z, 0.019 + 0.025 * rng(), B.P[white ? W[5] : W[4]], 1.2, { k: 3, ph: rng(), sp: 0.42 + rng() * 0.95, rg: 0.27 + rng() * 0.61, ex: 1.02, nd: true }); }
}

// Круги на воде вокруг точки падения
function splashRings(ctx, at, y) {
  const { B, R } = ctx, W = R.water, TAU = Math.PI * 2;
  for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 47; i++) { const a = i * TAU / 47, r = 0.44 + ring * 0.28; if (Math.sin(a) < -0.21 || Math.random() < 0.47) continue;
    B.dab(at[0] + Math.cos(a) * r, y + 0.029, at[2] + Math.sin(a) * r * 0.91, [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)], 0.051 + ring * 0.017, 0.017, 0.011, B.P[ring < 2 ? W[4] : W[2]], 0.47, { k: 7, ph: ring * 1.76 + i * 0.21, sp: 4.7, nd: true }); }
}

// Камыш пучками у воды: spots [[x, z], ...]; cols — 3 номера зелени, head — номер метёлки
function reeds(ctx, spots, y, cols, head) {
  const { B } = ctx, TAU = Math.PI * 2;
  for (const [x, z] of spots) for (let i = 0; i < 21; i++) { const a = Math.random() * TAU, h = Math.random() * 0.8 + 0.21, d = Math.random() * 0.64, u = Math.cos(a), v = Math.sin(a), wind = { k: 11, ph: a, sp: 1.18, rg: 0.051 }, bx = x + u * d, bz = z + v * d;
    B.stick(bx, y + h * 0.54, bz, B.norm([u * 0.25, 1, v * 0.25]), h * 0.62, 0.025, B.P[cols[i % 3]], 1.2, wind);
    if (i % 3 === 0) B.stick(bx + 0.1 * u, y + h, bz + 0.1 * v, [0, 1, 0], 0.098, 0.044, B.P[head], 1.2, wind); }
}

module.exports = { pond, runnel, waterfall, splashRings, reeds };
