// Детали леса из Hush Wood (Inkwell Rebirth, siliconjungle), переведённые на роли палитры.
// Все функции принимают ctx из core.makeCtx и пишут в общие списки ctx.moss / ctx.mouths / ctx.trees.

function barkMat(ctx) {
  const { B, S, R } = ctx, n3 = B.n3;
  return {
    r: R.bark, g: R.barkTop,
    mod: (x, y, z) => 0.34 * (n3(x * 2.6, y * 0.45, z * 2.6) - 0.5) + 0.14 * (n3(x * 0.8, y * 0.8, z * 0.8) - 0.5) - (Math.abs(n3(x * 1.1, y * 0.25 + 3, z * 1.1) - 0.5) < 0.02 ? 0.35 : 0),
    tex: (x, y, z, ny, t) => ny > 0.55 && n3(x * 1.2, y * 1.2, z * 1.2) > 0.42 ? S.pick([R.moss[0], R.moss[0], R.moss[1]], t) : undefined
  };
}

// Дерево: наклонный ствол, корни, ветви-руки с пальцами-сучьями. Варианты ex:
//   { plain: true }  без лица
//   { hole: true }   дупло, в нём иногда загораются глаза
//   { slant, eye, mw, mh, shy }  лицо: наклон бровей, высота глаз, ширина и высота рта, «пугливое»
function tree(ctx, x, z, h, r, lean, yaw, ex = { plain: true }) {
  const { B, S, R, hf } = ctx, { rr, TAU, UP } = B;
  const BARK = barkMat(ctx), DARK = { r: R.void, g: [R.void[0], R.void[0], R.bark[0]] }, LIT = R.light;
  const i = ctx.trees.length, n = 'tree' + i, y0 = hf(x, z) - 0.35, G = Object.assign(S.grp(0.3 * r), { tag: n, res: ex.plain ? 0.13 : 0.098 }), o = q => Object.assign({ tag: n, res: 0.06 }, q);
  const SP = B.spline([[x, y0, z], [x + lean * h * 0.22, y0 + h * 0.33, z + 0.03 * h], [x + lean * h * 0.12, y0 + h * 0.6, z - 0.02 * h], [x + lean * h * 0.4, y0 + h * 0.82, z]], 5), at = f => SP[Math.round(f * (SP.length - 1))];
  S.tube(SP, t => r * (1 - 0.6 * t) + r * 0.5 * Math.pow(1 - t, 6) + 0.14 * r * Math.exp(-Math.pow((t - 0.42) / 0.1, 2)), 0, BARK, Object.assign({ bump: [0.07 * r, 1.4 / r] }, G));
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rr(-0.3, 0.3) + yaw + 0.5, c = Math.cos(a), s = Math.sin(a), q = rr(2.2, 3.2) * r; S.tube([[x, y0 + 0.9 * r, z], [x + c * q * 0.5, y0 + 0.55 + 0.2 * r, z + s * q * 0.5], [x + c * q, hf(x + c * q, z + s * q) - 0.1, z + s * q]], 0.42 * r, 0.1 * r, BARK, G); }
  const limb = (f, a, len, up, w) => { const st = at(f), c = Math.cos(a), s = Math.sin(a), mid = [st[0] + c * len * 0.5, st[1] + len * up * 0.3 + 0.3 * r, st[2] + s * len * 0.5], en = [st[0] + c * len, st[1] + len * up, st[2] + s * len * 0.9];
    S.tube(B.spline([st, mid, en], 4), w * r, 0.12 * r, BARK, G); for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 0.7 + rr(-0.2, 0.2), tw = [en[0] + Math.cos(b) * len * 0.36, en[1] + len * rr(0.2, 0.5), en[2] + Math.sin(b) * len * 0.36]; S.tube([en, [(en[0] + tw[0]) / 2 + rr(-0.2, 0.2), (en[1] + tw[1]) / 2 + 0.2, (en[2] + tw[2]) / 2], tw], 0.12 * r, 0.02, BARK, G); if (j !== 1) ctx.moss.push(tw); } ctx.moss.push(mid); };
  limb(0.62, yaw + 1.75, h * 0.42, 0.75, 0.4); limb(0.68, yaw - 1.75, h * 0.4, 0.85, 0.4); limb(0.8, yaw + 2.9, h * 0.3, 0.9, 0.3); limb(0.92, yaw + 0.4, h * 0.26, 1.0, 0.26); limb(0.9, yaw - 1.0, h * 0.24, 0.9, 0.24);
  if (ex.plain) { ctx.trees.push({ n, x, z, y0, r, ph: rr(0, 6), plain: true }); return; }
  const F = [Math.sin(yaw), 0, Math.cos(yaw)], Rt = [Math.cos(yaw), 0, -Math.sin(yaw)];
  if (ex.hole) { const C = at(0.4), rf = r * 1.3, rs = r * (1 - 0.6 * 0.4) + 0.14 * r, hp = (u, v, d) => [C[0] + Rt[0] * u + F[0] * (rs + d), C[1] + v, C[2] + Rt[2] * u + F[2] * (rs + d)], pupils = [];
    S.ball(hp(0, 0.1 * rf, -0.12 * rf), [0.44 * rf, 0.6 * rf, 0.24 * rf], DARK, o({ ghost: true, res: 0.045, ax: [Rt, UP, F] })); S.torus(hp(0, 0.1 * rf, -0.1 * rf), 0.52 * rf, 0.13 * rf, BARK, Object.assign({ ax: [Rt, F, UP] }, G));
    for (const sg of [-1, 1]) { const pp = hp(sg * 0.15 * rf, 0.16 * rf, 0.02 * rf); S.ball(pp, [0.075 * rf, 0.1 * rf, 0.05 * rf], { r: [LIT[2]], em: true }, { ghost: true, whole: true, tag: n + 'e', res: 0.03 }); pupils.push(pp); }
    ctx.trees.push({ n, x, z, y0, r: rf, F, Rt, C, pupils, ph: rr(0, 6), hole: true }); return; }
  const C = at(0.42), rf = r * 1.32, rs = r * (1 - 0.6 * 0.42) + 0.14 * r, fp = (u, v, d) => { const q = rs * Math.sqrt(Math.max(0.1, 1 - (u / rs) * (u / rs))) + d; return [C[0] + Rt[0] * u + F[0] * q, C[1] + v, C[2] + Rt[2] * u + F[2] * q]; };
  const tilt = sgn => { const a = sgn * ex.slant, c = Math.cos(a), s = Math.sin(a); return [[Rt[0] * c, s, Rt[2] * c], [-Rt[0] * s, c, -Rt[2] * s], F]; }, pupils = [];
  for (const sg of [-1, 1]) { const e = fp(sg * 0.36 * rf, 0.26 * rf, -0.02 * rf); S.ball(e, [0.2 * rf, ex.eye * rf, 0.17 * rf], DARK, o({ ghost: true, res: 0.045, ax: tilt(sg) })); const pp = fp(sg * 0.36 * rf, 0.24 * rf, 0.1 * rf); S.ball(pp, 0.085 * rf, { r: [LIT[2]], em: true }, { ghost: true, whole: true, tag: n + 'e', res: 0.03 }); pupils.push(pp);
    S.tube([fp(sg * 0.08 * rf, (0.56 - ex.slant * 0.25) * rf, 0.1 * rf), fp(sg * 0.36 * rf, 0.66 * rf, 0.16 * rf), fp(sg * 0.66 * rf, (0.56 + ex.slant * 0.3) * rf, 0.06 * rf)], 0.11 * rf, 0.07 * rf, BARK, { tag: n + 'b' + (sg < 0 ? 'L' : 'R'), whole: true, res: 0.05 });
    S.ball(fp(sg * 0.52 * rf, -0.12 * rf, -0.08 * rf), [0.3 * rf, 0.3 * rf, 0.26 * rf], BARK, G); }
  S.ball(fp(0, 0.02 * rf, 0.06 * rf), [0.13 * rf, 0.24 * rf, 0.2 * rf], BARK, G); S.ball(fp(0, -0.12 * rf, 0.12 * rf), [0.17 * rf, 0.12 * rf, 0.16 * rf], BARK, G);
  const mw = ex.mw * rf * 1.35, mh = Math.max(0.26 * rf, ex.mh * rf), mv = -0.56 * rf, mc = fp(0, mv, -0.02 * rf);
  S.ball(mc, [mw, mh * 1.3, 0.17 * rf], { r: [LIT[0]], em: true, tex: (px, py, pz) => { const U = ((px - mc[0]) * Rt[0] + (pz - mc[2]) * Rt[2]) / mw, v = py - mc[1]; if (Math.abs(U) >= 1) return -1; const c = mh * (0.6 * U * U - 0.28), th = mh * 0.66 * Math.pow(1 - U * U, 0.6), d = v - c; if (Math.abs(d) > th) return -1;
    const q = (U + 1) * 3.5, k = Math.floor(q), fr = q - k; if (fr > 0.18 && fr < 0.82 && (k % 2 ? d > th * 0.1 : d < -th * 0.1)) return -1; return Math.abs(d) < th * 0.45 && Math.abs(U) < 0.6 ? LIT[1] : LIT[0]; } }, o({ ghost: true, res: 0.04 }));
  ctx.mouths.push({ n, p: fp(0, mv, 0.02 * rf), r: mw });
  ctx.trees.push({ n, x, z, y0, r: rf, F, Rt, C, pupils, ph: rr(0, 6), shy: !!ex.shy });
}

// Дальние деревья: силуэты без лиц, дешёвые. list: [[x, z, h, r, наклон], ...]
function farTrees(ctx, list) {
  const { B, S, R, hf } = ctx, { rr } = B, FAR = { r: [R.void[0], R.bark[0], R.bark[0]], g: [R.bark[0], R.bark[0], R.bark[2], R.bark[2]], mod: barkMat(ctx).mod };
  for (const [x, z, h, r, ln] of list) { const y = hf(x, z) - 0.3, G = Object.assign(S.grp(0.2), { res: 0.14 }), tp = [x + ln * h, y + h * 0.75, z]; S.tube(B.spline([[x, y, z], [x + ln * h * 0.3, y + h * 0.4, z], tp], 4), t => r * (1 - 0.6 * t) + r * 0.5 * Math.pow(1 - t, 6), 0, FAR, G); for (let k = 0; k < 4; k++) { const a = k * 1.7 + x, l = h * rr(0.25, 0.4); S.tube([[x + ln * h * (0.5 + 0.12 * k), y + h * (0.45 + 0.08 * k), z], [tp[0] + Math.cos(a) * l * 0.6, tp[1] + l * 0.3, tp[2] + Math.sin(a) * l * 0.6], [tp[0] + Math.cos(a) * l, tp[1] + l * 0.9, tp[2] + Math.sin(a) * l]], 0.3 * r, 0.03, FAR, G); } }
}

// Надгробия-камни, наклонённые. list: [[x, z, поворот, наклон], ...]
function gravestones(ctx, list) {
  const { B, S, R, hf } = ctx, n3 = B.n3;
  for (const [x, z, yaw, lean] of list) { const y = hf(x, z), ax = B.frame(yaw, 0, lean), GS = Object.assign(S.grp(0.1), { res: 0.06 }), ST = { r: R.stone.slice(0, 3), g: R.stoneTop, tex: (px, py, pz, ny, t) => ny > 0.5 || n3(px * 2, py * 2, pz * 2) > 0.7 ? S.pick([R.moss[0], R.moss[0], R.moss[1]], t) : undefined }; S.box([x, y + 0.5, z], [0.42, 0.62, 0.11], ST, Object.assign({ rd: 0.05, ax }, GS)); S.ball([x, y + 1.08, z], [0.42, 0.2, 0.11], ST, Object.assign({ ax }, GS)); }
}

// Вороны (сидят, светящийся глаз). spots: [[x, y, z], ...]
function crows(ctx, spots) {
  const { S, R } = ctx, base = ctx.crowSpots.length;
  ctx.crowSpots.push(...spots);
  spots.forEach((c, k0) => { const k = base + k0; const o = { tag: 'crow' + k, whole: true, res: 0.035 }, BK = { r: [R.void[0], R.void[0], R.bark[0]], g: [R.void[0], R.bark[0], R.bark[1]] }; S.ball(c, [0.3, 0.2, 0.17], BK, o); S.ball([c[0] + 0.24, c[1] + 0.2, c[2]], 0.14, BK, o); S.lathe([c[0] + 0.34, c[1] + 0.2, c[2]], 0.2, t => 0.05 * (1 - t) + 0.005, { r: [R.bark[1], R.bark[2]], g: [R.bark[2], R.mist[0]] }, Object.assign({ ax: [[0, 1, 0], [1, 0, 0], [0, 0, 1]] }, o)); S.tube([[c[0] - 0.2, c[1], c[2]], [c[0] - 0.52, c[1] - 0.1, c[2]]], 0.09, 0.03, BK, o); S.ball([c[0] + 0.29, c[1] + 0.24, c[2] + 0.11], 0.03, { r: [R.light[2]], em: true }, Object.assign({ ghost: true }, o)); });
}

// ---- «жизнь»: вызывать ПОСЛЕ S.bake() и ДО B.finish()
function hangingMoss(ctx) { const { B, R } = ctx, { rr, UP, stick, P } = B; ctx.moss.forEach((m, i) => { const l = rr(4, 9); for (let j = 0; j < l; j++) stick(m[0] + rr(-0.05, 0.05), m[1] - 0.15 - 0.2 * j, m[2] + rr(-0.05, 0.05), UP, 0.12, 0.035 * (1 - j / l) + 0.012, P[j % 3 ? R.moss[0] : R.moss[1]], 3, { k: 11, ph: i * 0.9, sp: 0.9, rg: 0.028 * j, nd: true }); }); }
function glowingMouths(ctx, creature) { const { B, R } = ctx, { iso, P } = B; for (const m of ctx.mouths) creature.part(m.n, () => { iso(m.p[0], m.p[1], m.p[2], m.r * 0.5, P[R.light[0]], 0.22, { em: true, nd: true, k: 7, ph: m.p[0], sp: 4 }); iso(m.p[0], m.p[1], m.p[2], m.r * 0.2, P[R.light[1]], 0.5, { em: true, nd: true, k: 7, ph: m.p[0] + 1, sp: 6 }); }); }
function fallingLeaves(ctx, n = 60, box = [-9, 9, -8, 7], top = 11) { const { B, R } = ctx, { rr, norm, stick, P } = B; for (let i = 0; i < n; i++) stick(rr(box[0], box[1]), top, rr(box[2], box[3]), norm([rr(-1, 1), 0, rr(-1, 1)]), 0.09, 0.04, P[i % 3 ? R.moss[0] : i % 2 ? R.moss[1] : R.light[0]], 3, { k: 2, ph: rr(0, 1), sp: rr(0.25, 0.5), rg: top, ex: 0, nd: true }); }
function bats(ctx, n = 6) { const { B, R } = ctx, { rr, TAU, norm, stick, P } = B; for (let i = 0; i < n; i++) { const a = rr(0, TAU), q = rr(3, 8), y = rr(8, 12), sp = rr(0.25, 0.45) * (i % 2 ? 1 : -1), c = Math.cos(a), sn = Math.sin(a); for (const sg of [-1, 1]) stick(c * q + sg * 0.15 * c, y + 0.05, sn * q + sg * 0.15 * sn, norm([c * sg, 0.5, sn * sg]), 0.18, 0.05, P[R.bark[2]], 3, { k: 5, ph: 0, sp, nd: true }); } }
function eyesInDark(ctx, n = 9, ring = [11.5, 14]) { const { B, R } = ctx, { rr, iso, P } = B; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + rr(-1.5, 1.5), q = rr(ring[0], ring[1]), x = Math.cos(a) * q, z = Math.sin(a) * q, y = rr(1, 6), an = { em: true, nd: true, k: 1, ph: rr(0, 6), sp: rr(0.12, 0.3) }, w = rr(0.12, 0.2); for (const sg of [-1, 1]) iso(x + sg * w, y, z, rr(0.05, 0.08), P[i % 3 ? R.light[1] : R.light[2]], 3, an); } }
function ferns(ctx, n = 30, avoid = () => false) { const { B, R, hf } = ctx, { rr, TAU, norm, stick, P } = B; for (let i = 0; i < n; i++) { const a = rr(0, TAU), q = rr(2.5, 10), cx = Math.cos(a) * q, cz = Math.sin(a) * q / 1.1; if (avoid(cx, cz)) continue; const y = hf(cx, cz), nf = 7; for (let k = 0; k < nf; k++) { const b = k / nf * TAU + rr(-0.2, 0.2), L = rr(0.6, 1.0); for (let j = 0; j < 5; j++) { const t = (j + 0.5) / 5, d = norm([Math.cos(b), 1.2 - 1.9 * t, Math.sin(b)]); stick(cx + Math.cos(b) * L * t, y + L * 0.9 * t * (1.25 - 0.8 * t), cz + Math.sin(b) * L * t, d, L * 0.11, 0.05 * (1 - 0.7 * t), P[j > 2 ? R.moss[1] : R.moss[0]], 3, { k: 11, ph: cx, sp: 0.9, rg: 0.03 * t, nd: true }); } } } }
// Рой светлячков: swarms [[x, y, z, радиус, плотность], ...]; добавляет и точечный свет
function fireflies(ctx, swarms, stray = 24) { const { B, S, R } = ctx, { rr, TAU, iso, P } = B; swarms.forEach(([x, y, z, r, s], k) => { iso(x, y, z, r * 0.16, P[R.light[0]], 0.1, { em: true, nd: true, k: 7, ph: k, sp: 1.3 }); for (let i = 0; i < 10 * s; i++) { const p = [x + rr(-1, 1) * r * 0.16, y + rr(-0.8, 1.2) * r * 0.12, z + rr(-1, 1) * r * 0.16]; iso(p[0], p[1], p[2], rr(0.035, 0.06), P[i % 3 ? R.light[1] : R.light[2]], 2.6, i % 2 ? { em: true, nd: true, k: 6, ph: rr(0, 6), sp: rr(0.6, 1.6), rg: rr(0.15, 0.4) } : { em: true, nd: true, k: 1, ph: rr(0, 6), sp: rr(0.8, 2.5) }); } }); for (let i = 0; i < stray; i++) { const a = rr(0, TAU), q = rr(1, 10), y = rr(0.5, 7); iso(Math.cos(a) * q, y, Math.sin(a) * q, rr(0.03, 0.05), P[i % 4 ? R.light[1] : R.light[2]], 2.4, i % 3 ? { em: true, nd: true, k: 5, ph: 0, sp: rr(0.03, 0.1) * (i % 2 ? 1 : -1) } : { em: true, nd: true, k: 6, ph: rr(0, 6), sp: rr(0.4, 1.2), rg: rr(0.2, 0.6) }); } }
// Свет роёв светлячков — вызывать ДО S.bake()
function swarmLights(ctx, swarms) { swarms.forEach(([x, y, z, r, s], i) => ctx.S.lights.push({ p: [x, y, z], r, s, sh: i === 0 })); }
function mist(ctx, o = {}) { const { K, B, R } = ctx; K.mist(B, Object.assign({ rad: 10.5, zs: 1.1, y: 0.35, depth: 0.7, n: 70, cols: [R.bark[2], R.mist[0]], a: 0.07, size: [1.5, 3.2], drift: 0.2 }, o)); }
// Лесная земля с травой и тропинкой path(x, z) -> bool
function forestGround(ctx, { rad = 11, path = () => false } = {}) { const { B, S, R, hf } = ctx, n3 = B.n3; S.ground({ r: [R.bark[0], R.bark[0], R.bark[1]], g: [R.bark[1], R.bark[1], R.bark[2], R.moss[0], R.moss[1]], blade: { h: 0.13, j: 1.5 }, mod: (x, y, z) => 0.34 * (n3(x * 0.5, z * 0.5, 2) - 0.5), tex: (x, y, z, ny, t) => path(x, z) ? (n3(x * 2.2, z * 2.2, 5) > 0.45 ? S.pick([R.bark[0], R.bark[1], R.bark[2], R.bark[2]], t) : undefined) : n3(x * 2.6, z * 2.6, 3) > 0.74 ? S.pick([R.bark[1], R.bark[2], R.light[0]], t) : undefined }, { rad, zs: 1.1, res: 0.11, h: hf }); }

// Ветер и взгляды: деревья качаются порывами, зрачки ходят, брови двигаются. Вернуть из build: return windAndEyes(ctx, creature, W)
function windAndEyes(ctx, Rc, W) {
  const { rot, mul, J, use, AX, AZ, kf, frac } = Rc, clamp = ctx.B.clamp, SHOW = [0, 0, 0.5, 0, 0.53, 1, 0.8, 1, 0.83, 0, 1, 0], SHUT = [0, 0, 0.6, 0, 0.64, 1, 0.82, 1, 0.86, 0, 1, 0];
  return Rc.bind(W, t => { const gust = 0.5 + 0.5 * Math.sin(0.23 * t) * Math.sin(0.11 * t + 1);
    ctx.trees.forEach(T => { const tj = J(null, mul(rot(AZ, 0.012 + 0.02 * gust + (0.014 + 0.03 * gust) * Math.sin(0.9 * t + T.ph)), rot(AX, (0.01 + 0.02 * gust) * Math.sin(0.7 * t + 2 * T.ph))), [T.x, T.y0, T.z]); use(T.n, tj); if (T.plain) return; const p = T.pupils[0];
      if (T.hole) { const s = kf(frac(t / 13 + 0.2), SHOW), fl = s > 0 && s < 1 ? (Math.sin(47 * t) > -0.3 ? 1 : 0) : s, back = (1 - fl) * 0.6 * T.r; use(T.n + 'e', J(tj, Rc.I3, p, [p[0] - T.F[0] * back, p[1] - 0.3 * T.r * (1 - s), p[2] - T.F[2] * back])); return; }
      const shut = T.shy ? kf(frac(t / 11 + T.ph), SHUT) : 0, lx = clamp(1.7 * Math.sin(0.33 * t + T.ph * 2.1), -1, 1) * 0.085 * T.r, ly = clamp(1.5 * Math.sin(0.21 * t + T.ph), -1, 1) * 0.05 * T.r; use(T.n + 'e', J(tj, Rc.I3, p, [p[0] + T.Rt[0] * lx - T.F[0] * shut * 0.5 * T.r, p[1] + ly, p[2] + T.Rt[2] * lx - T.F[2] * shut * 0.5 * T.r]));
      const b = 0.1 * Math.sin(0.26 * t + T.ph * 1.3) - 0.12 * shut; for (const sg of [-1, 1]) use(T.n + 'b' + (sg < 0 ? 'L' : 'R'), J(tj, rot(T.F, sg * b), [T.C[0] + T.F[0] * T.r + T.Rt[0] * sg * 0.36 * T.r, T.C[1] + 0.6 * T.r, T.C[2] + T.F[2] * T.r + T.Rt[2] * sg * 0.36 * T.r])); });
    ctx.crowSpots.forEach((c, k) => use('crow' + k, J(null, mul(rot([0, 1, 0], 0.9 * clamp(1.6 * Math.sin(0.4 * t + k * 2), -1, 1)), rot(AZ, 0.08 * Math.sin(1.7 * t + k))), c))); });
}

// Тот же ветер и взгляды, но на жёстких частях K.rig — переносится в файл splat-scenes (GIF, веб-плеер).
// rig = K.rig(B, S) создать ДО форм (он ловит теги при S.bake()). L — длина петли в секундах: все движения — целое число циклов за L.
function windRig(ctx, rig, W, L = 8) {
  const { K } = ctx, M = K.M, w = 2 * Math.PI / L, st = K.stage(W);
  rig.bind(st);
  const rotAbout = (R, c, p) => { const v = M.app(R, [p[0] - c[0], p[1] - c[1], p[2] - c[2]]); return [c[0] + v[0], c[1] + v[1], c[2] + v[2]]; };
  st.add({ update(dt, t) {
    const gust = 0.5 + 0.5 * Math.sin(w * t) * Math.sin(2 * w * t + 1);
    ctx.trees.forEach((T, i) => { const ph = T.ph, base = [T.x, T.y0, T.z];
      const R = M.mul(M.rot([0, 0, 1], 0.012 + 0.02 * gust + (0.014 + 0.03 * gust) * Math.sin(w * t + ph)), M.rot([1, 0, 0], (0.01 + 0.02 * gust) * Math.sin(w * t + 2 * ph)));
      rig.set(T.n, R, base, base); if (T.plain || !T.pupils) return;
      const p = T.pupils[0], k = 2 + (i % 2), lx = Math.max(-1, Math.min(1, 1.7 * Math.sin(k * w * t + ph * 2.1))) * 0.085 * T.r, ly = Math.max(-1, Math.min(1, 1.5 * Math.sin(w * t + ph))) * 0.05 * T.r;
      const moved = rotAbout(R, base, p), off = T.hole ? [0, -0.3 * T.r * (0.5 - 0.5 * Math.cos(w * t + ph)), 0] : [T.Rt[0] * lx, ly, T.Rt[2] * lx];
      rig.set(T.n + 'e', R, p, [moved[0] + off[0], moved[1] + off[1], moved[2] + off[2]]);
      if (T.hole) return;
      const b = 0.1 * Math.sin(w * t + ph * 1.3);
      for (const sg of [-1, 1]) { const piv = [T.C[0] + T.F[0] * T.r + T.Rt[0] * sg * 0.36 * T.r, T.C[1] + 0.6 * T.r, T.C[2] + T.F[2] * T.r + T.Rt[2] * sg * 0.36 * T.r]; rig.set(T.n + 'b' + (sg < 0 ? 'L' : 'R'), M.mul(R, M.rot(T.F, sg * b)), piv, rotAbout(R, base, piv)); } });
    ctx.crowSpots.forEach((c, k) => rig.set('crow' + k, M.mul(M.rot([0, 1, 0], 0.9 * Math.max(-1, Math.min(1, 1.6 * Math.sin(w * t + k * 2)))), M.rot([0, 0, 1], 0.08 * Math.sin(2 * w * t + k))), c, c));
    rig.apply();
  } });
  return W;
}

module.exports = { windRig, barkMat, tree, farTrees, gravestones, crows, hangingMoss, glowingMouths, fallingLeaves, bats, eyesInDark, ferns, fireflies, swarmLights, mist, forestGround, windAndEyes };
