// Анонс стрима, сцена с нуля: мозг в банке на парящем острове выходит в эфир. Неоновые «НЕЙРО» и «СТРИМ» парят по бокам.
const L = 8;
const GLYPHS = {
  'Н': ['0006', '4046', '0343'], 'Е': ['40000646', '0333'], 'Р': ['00063645443303'], 'О': ['100105163645413010'],
  'С': ['4536160501103041'], 'Т': ['0646', '2620'], 'М': ['0006234640'], 'И': ['06004640'], 'Й': ['05004540', '162736']
};
// 0 пустота · 1–4 камень, фиолетовый · 5–7 трава · 8–11 мозг и розовый · 12–14 стекло и голубой неон · 15 искры · 16 красный огонь · 17 ржавчина · 18 розовый неон
const PAL = [0x08061a, 0x16122e, 0x2a2448, 0x453c6a, 0x6d6294, 0x12343a, 0x1f5e58, 0x3fa07a, 0x4a1438, 0x9a2f6a, 0xe0609a, 0xffb8d8,
  0x0c3a52, 0x2ab8e0, 0xd4fbff, 0xffe27a, 0xff3a3a, 0x3a2a26, 0xd23aa4];
module.exports = ({ makeBuilder, makeSculpt, KIT }) => ({ id: 'brain-on-air', name: 'Brain on air', seed: 41, build(seed) {
  const K = KIT, M = K.M, TAU = Math.PI * 2, B = makeBuilder(seed, PAL), S = K.sculpt(makeSculpt(B)), rig = K.rig(B, S);
  const { rr, n3, norm, iso, stick, P } = B, w = TAU / L;
  S.sun = norm([0.35, 0.8, 0.5]); S.sunK = 0.3; S.amb = 0.2; S.sky = 0.16; S.res = 0.09;

  // остров: травяная шапка на перевёрнутом конусе скалы
  const IR = 4.6, top = (x, z) => 0.18 * (B.fbm(x * 0.4, z * 0.4, 1, 3) - 0.5);
  const ROCK = { r: [2, 2, 3, 3, 4], g: [2, 3, 13], mod: (x, y, z) => 0.3 * (n3(x * 1.3, y * 1.3, z * 1.3) - 0.5) };
  const CH = 2.8, coneY = q => -CH + 0.05 + CH * Math.pow(Math.max(0, (q - 0.25) / (IR - 0.35)), 1 / 0.55);
  S.lathe([0, -CH, 0], CH - 0.05, t => 0.25 + (IR - 0.35) * Math.pow(t, 0.55), ROCK, { bump: [0.45, 2.2], res: 0.09, whole: true });
  S.ground({ r: [5, 6, 6, 7], g: [6, 7, 14], blade: { h: 0.14, j: 1.4 }, mod: (x, y, z) => 0.25 * (n3(x * 0.8, z * 0.8, 3) - 0.5) }, { rad: IR, zs: 1, res: 0.08, h: top, edge: 0.1 });
  for (const [x, z, r] of [[-3.0, 1.8, 0.45], [2.8, 2.4, 0.35], [3.3, -1.6, 0.55], [-2.6, -2.2, 0.4]]) S.rock([x, top(x, z) + 0.1, z], r, ROCK, { res: 0.06 });

  // постамент, банка, крышка, антенна
  const STONE = { r: [1, 2, 3, 4], mod: ROCK.mod }, METAL = { r: [1, 17, 3, 4], mod: (x, y, z) => 0.25 * (n3(x * 4, y * 4, z * 4) - 0.5) };
  S.lathe([0, -0.05, 0], 0.55, [1.45, 1.25], STONE, { res: 0.07 });
  const J0 = 0.5, JH = 3.0, JR = 1.2;
  S.lathe([0, J0, 0], JH, t => JR * (0.9 + 0.1 * Math.sin(Math.PI * Math.min(1, t * 1.15))), K.look.glass([12, 12, 13], { a: 0.06 }), { ghost: true, res: 0.07 });
  S.lathe([0, J0 + JH, 0], 0.32, [JR + 0.08, JR - 0.1], METAL, { res: 0.05 });
  S.lathe([0, J0 - 0.05, 0], 0.18, [JR + 0.1, JR + 0.05], METAL, { res: 0.05 });
  const TIP = [0, J0 + JH + 2.0, 0];
  S.tube([[0, J0 + JH + 0.3, 0], TIP], 0.07, 0.03, METAL, { res: 0.03 });
  S.ball(TIP, 0.11, { r: [16], em: true }, { res: 0.025, ghost: true });

  // мозг: два полушария с извилинами и ствол
  const BC = [0, J0 + 1.85, 0];
  const BRAIN = { r: [8, 9, 10, 10, 11], mod: (x, y, z) => 0.15 * (n3(x * 2, y * 2, z * 2) - 0.5),
    tex: (x, y, z) => { const g = Math.abs(n3(x * 4.2 + 7, y * 4.2, z * 4.2) - 0.5); return g < 0.035 ? 8 : g < 0.06 ? 9 : undefined; } };
  const G = Object.assign(S.grp(0.12), { tag: 'brain', res: 0.04 });
  for (const sx of [-1, 1]) S.ball([BC[0] + sx * 0.42, BC[1], BC[2]], [0.72, 0.7, 0.95], BRAIN, G);
  S.ball([BC[0], BC[1] - 0.4, BC[2] - 0.25], [0.58, 0.38, 0.55], BRAIN, G);
  S.tube([[BC[0], BC[1] - 0.45, BC[2] - 0.15], [0, J0 + 0.35, 0.05]], 0.2, 0.14, { r: [8, 9, 10] }, { tag: 'brain', res: 0.04 });
  S.lights.push({ p: [BC[0], BC[1] + 0.4, BC[2] + 1.6], r: 5, s: 1.0 });

  // неоновые слова по бокам, каждое — своя часть рига
  const k = 0.22, R = 0.07, PINK = { r: [8, 18, 11], em: true, v: 0.85 }, CYAN = { r: [12, 13, 14], em: true, v: 0.85 }, WY = J0 + 1.9, WX = 4.9;
  const word = (txt, cx, mat, part, broken) => { const n = txt.length, ww = (n * 4 + (n - 1) * 1.6) * k;
    [...txt].forEach((ch, i) => { const x0 = cx - ww / 2 + i * 5.6 * k, m = ch === broken ? Object.assign({}, mat, { fl: { k: 1, ph: 0, sp: TAU * 11 / L } }) : mat;
      for (const s of GLYPHS[ch]) { const pts = []; for (let j = 0; j + 1 < s.length; j += 2) pts.push([x0 + +s[j] * k, WY - 3 * k + +s[j + 1] * k, 0.6]); S.tube(pts, R, R, m, { res: 0.032, tag: part }); } }); };
  word('НЕЙРО', -WX, PINK, 'wordL', 'Й'); word('СТРИМ', WX, CYAN, 'wordR');
  S.lights.push({ p: [-WX, WY, 1.6], r: 4, s: 0.6 }, { p: [WX, WY, 1.6], r: 4, s: 0.6 });
  S.bake();

  // искры мыслей на мозге, пузырьки в банке
  for (let i = 0; i < 70; i++) { const a = rr(0, TAU), b = rr(-1.2, 1.2), sx = i % 2 ? 1 : -1, p = [BC[0] + sx * 0.36 + 0.64 * Math.cos(b) * Math.cos(a) * 0.95, BC[1] + 0.64 * Math.sin(b), BC[2] + 0.88 * Math.cos(b) * Math.sin(a)];
    rig.own('brain', () => iso(p[0], p[1], p[2], 0.035, P[i % 3 ? 15 : 14], 3, { em: true, nd: true, k: 1, ph: rr(0, TAU), sp: TAU * B.pick([3, 4, 5]) / L })); }
  for (let i = 0; i < 26; i++) { const a = rr(0, TAU), q = rr(0.15, 0.95) * JR * 0.85;
    iso(Math.cos(a) * q, J0 + 0.25, Math.sin(a) * q, B.pick([0.03, 0.045]), P[14], 1.6, { nd: true, k: 3, ph: i / 26, sp: 2.6 * 2 / L, rg: 2.6, ex: 0.6 }); }
  // сигнал антенны: дуги, по которым волна бежит наружу
  for (let ri = 0; ri < 4; ri++) { const r = 0.45 + ri * 0.42; for (const side of [-1, 1]) for (let a = 0.35; a <= 1.2; a += 0.11 / r) {
    const x = TIP[0] + side * r * Math.sin(a), y = TIP[1] + r * Math.cos(a) - 0.1;
    iso(x, y, TIP[2] + 0.05, 0.028, P[ri < 2 ? 14 : 13], 3, { em: true, nd: true, k: 1, ph: -ri * TAU / 4, sp: TAU * 2 / L }); } }
  iso(TIP[0], TIP[1], TIP[2] + 0.12, 0.09, P[16], 0.6, { em: true, nd: true, k: 1, ph: 0, sp: TAU * 4 / L });
  // корни и капли под островом
  for (let i = 0; i < 46; i++) { const a = rr(0, TAU), q = rr(0.8, 4.4), y0 = coneY(q) - 0.05, n = Math.round(rr(3, 8));
    for (let j = 0; j < n; j++) stick(Math.cos(a) * q, y0 - 0.18 * j, Math.sin(a) * q, B.UP, 0.1, 0.022, P[j % 3 ? 5 : 6], 3, { nd: true, k: 11, ph: i * 0.7, sp: TAU / L, rg: 0.01 * j }); }
  for (let i = 0; i < 14; i++) { const a = rr(0, TAU), q = rr(0.3, 2.4);
    iso(Math.cos(a) * q, coneY(q) - 0.1, Math.sin(a) * q, 0.03, P[13], 3, { nd: true, k: 2, ph: rr(0, 1), sp: 3 / L * 2, rg: 3, ex: 0 }); }
  // светлячки над травой, звёзды вдали
  for (let i = 0; i < 30; i++) { const a = rr(0, TAU), q = rr(1.6, 4.3); iso(Math.cos(a) * q, rr(0.3, 1.6), Math.sin(a) * q, 0.035, P[i % 2 ? 15 : 7], 3, { em: true, nd: true, k: 6, ph: rr(0, TAU), sp: TAU * B.pick([1, 2]) / L, rg: B.pick([0.15, 0.3]) }); }
  for (let i = 0; i < 240; i++) { const a = rr(-1.1, 1.1) + Math.PI, e = rr(-0.35, 0.45), Rr = 60;
    iso(Rr * Math.sin(a) * Math.cos(e), 2 + Rr * Math.sin(e), Rr * Math.cos(a) * Math.cos(e), B.pick([0.05, 0.05, 0.09]), P[i % 7 ? 4 : i % 2 ? 14 : 11], 3, { em: true, nd: true, k: 4, ph: rr(0, TAU), sp: TAU * B.pick([1, 2, 3]) / L }); }

  const W = B.finish({ cam: { target: [0, 1.45, 0], dist: 17.5, pitch: 0.1, yaw: 0, sway: 0 }, detail: 13, palName: 'OnAir', dither: 0.22, radius: 9, ao: { k: 0.5, range: 0.6 }, fog: { c: 0, start: 0.75, max: 0.5 } });
  const st = K.stage(W); rig.bind(st);
  st.add({ update(dt, t) {
    const s = 1 + 0.035 * Math.sin(2 * w * t);
    rig.set('brain', [s, 0, 0, 0, s, 0, 0, 0, s], [0, J0 + 0.35, 0], [0, J0 + 0.35, 0]);
    rig.set('wordL', M.rot([0, 0, 1], 0.03 * Math.sin(w * t)), [-WX, WY, 0.6], [-WX, WY + 0.18 * Math.sin(w * t), 0.6]);
    rig.set('wordR', M.rot([0, 0, 1], -0.03 * Math.sin(w * t)), [WX, WY, 0.6], [WX, WY - 0.18 * Math.sin(w * t), 0.6]);
    rig.apply(); } });
  return require('../kit/loop.cjs')(W, L);
}});
