// Анонс стрима, сцена с нуля: закат над большим озером, поезд идёт по арочному виадуку, на холме ламповая вывеска «НЕЙРО-СТРИМ».
const L = 120;
const trainStart = 27, trainDuration = 28;
const deerStart = 58, deerStretch = 2.65;
const GLYPHS = {
  'Н': ['0006', '4046', '0343'], 'Е': ['40000646', '0333'], 'Р': ['00063645443303'], 'О': ['100105163645413010'],
  'С': ['4536160501103041'], 'Т': ['0646', '2620'], 'М': ['0006234640'], 'И': ['06004640'], 'Й': ['05004540', '162736'], '-': ['1333']
};
const PAL = [
  0x120a22,                                                                   // 0 пустота
  0x1d1238, 0x2e1850, 0x4a1f66, 0x7a2a78, 0xb23a7a, 0xe0566e, 0xf5866a, 0xffb46a, 0xffe09a, // 1–9 небо: ночь → золото горизонта
  0x7a3c80, 0x52306e, 0x33204e,                                               // 10–12 горы: дальние светлее
  0x1a1030, 0x2b1a3e, 0x3f2450,                                               // 13–15 силуэты суши
  0x1e2a44, 0x2f4a58, 0x4f6e5e,                                               // 16–18 трава в сумерках
  0x3a2848, 0x5a3a5e, 0x8a5a6e,                                               // 19–21 камень виадука, освещённая грань
  0xffcf6e, 0xfff4c8,                                                         // 22–23 тёплый свет
  0x1a1840, 0x2c2a5e, 0x4a3c7a,                                               // 24–26 вода
  0x6a1250, 0xff3f9e, 0xffd0ec, 0x16163a, 0x26285a,                           // 27–29 неон розовый, 30–31 щит вывески
  0x2a1820, 0x5a3026, 0x9a5a40,                                              // 32–34 олени и дерево причала
  0xc88a5a, 0xf0dcb4,                                                         // 35–36 брюхо и пятна оленя
  0xd4ff5a, 0xfffbd0, 0xcfe0ff                                                // 37–38 светлячки, 39 бледно-голубые звёзды
];
module.exports = ({ makeBuilder, makeSculpt, KIT }) => ({ id: 'dusk-train', name: 'Dusk train', seed: 5, build(seed) {
  const K = KIT, M = K.M, TAU = Math.PI * 2, B = makeBuilder(seed, PAL), S = K.sculpt(makeSculpt(B)), rig = K.rig(B, S);
  const { rr, n3, fbm, norm, iso, stick, disc, P } = B, w = TAU / L;
  S.sun = norm([0.15, 0.32, -1]); S.sunK = 0.75; S.amb = 0.16; S.sky = 0.2; S.res = 0.12;

  // ---- суша переднего плана: берег, слева холм под вывеску, справа холм с домиком
  const hf = (x, z) => 1.6 * Math.exp(-((x + 11) ** 2) / 40 - ((z - 12) ** 2) / 30) + 1.1 * Math.exp(-((x - 14) ** 2) / 50 - ((z - 11) ** 2) / 26)
    + 0.35 * (fbm(x * 0.12, z * 0.12, 1, 3) - 0.5) + 0.25 * Math.min(1, Math.max(0, (z - 9) * 0.4)) - 0.08;
  const PX0 = 4.2;
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz); };
  const onTrail = (x, z) => { if (typeof TRAILS === 'undefined') return false; for (const T of TRAILS) for (let i = 1; i < T.length; i++) if (segD(x, z, T[i - 1], T[i]) < 0.5 + 0.12 * n3(x * 2, z * 2, 4)) return true; return false; };
  const GRASS = { r: [13, 16, 16, 17], s: [17, 18, 18], blade: { h: 0.22, j: 1.4 }, mod: (x, y, z) => 0.3 * (n3(x * 0.6, z * 0.6, 2) - 0.5),
    tex: (x, y, z, ny, t) => onTrail(x, z) || yard(x, z) ? S.pick([32, 32, 33, 13], t) : undefined };
  const shore = (x, z) => z > 7.4 + 0.6 * Math.sin(x * 0.35), yard = (x, z) => typeof HX !== 'undefined' && Math.abs(x - HX) < 1.05 && z > HZ + HD - 0.1 && z < HZ + HD + 1.9;
  S.ground(GRASS, { rad: 34, cz: 16, zs: 0.42, res: 0.13, h: hf, edge: 0, keep: shore });

  // ---- виадук: стена с арками, настил, фонари; камень тёмный к нам, розовая кромка сверху
  const VZ = -13, VY = 5.2, XL = -50, XR = 30, VC = (XL + XR) / 2, VX = (XR - XL) / 2, STONE = { r: [13, 19, 19, 20], s: [20, 21, 21], mod: (x, y, z) => 0.25 * (n3(x * 0.8, y * 0.8, z * 0.8) - 0.5) }, H = { hold: true };
  const wall = S.box([VC, VY / 2 - 1, VZ], [VX, VY / 2 + 1, 0.55], STONE, H), holes = [], AR = 1.85, AY = VY - 0.75 - AR;
  for (let x = XL + 2.5; x < XR; x += 5) holes.push(S.tube([[x, AY, VZ - 1.2], [x, AY, VZ + 1.2]], AR, AR, STONE, H), S.box([x, (AY - 2) / 2, VZ], [AR, (AY + 2) / 2, 1.2], STONE, H));
  S.join('cut', wall, holes, { res: 0.12 });
  S.box([VC, VY + 0.15, VZ], [VX, 0.18, 0.85], STONE, { res: 0.1 });
  for (const sz of [-1, 1]) S.box([VC, VY + 0.55, VZ + sz * 0.78], [VX, 0.2, 0.05], { r: [13, 19, 20] }, { res: 0.07 });

  // ---- поезд: три вагона, одна часть рига; окна светятся
  const TY = VY + 0.95, CAR = 3.4, GAP = 0.25;
  const BODY = { r: [13, 14, 15], s: [15, 21], tex: (x, y, z) => { const lx = ((x % (CAR + GAP)) + (CAR + GAP) * 10) % (CAR + GAP); return z > VZ + 0.3 && y > TY - 0.05 && y < TY + 0.3 && (lx % 0.62) > 0.22 && lx > 0.3 && lx < CAR - 0.3 ? (lx % 1.24 > 0.62 ? 22 : 23) : undefined; } };
  for (let c = 0; c < 6; c++) { const cx = c * (CAR + GAP) + CAR / 2; S.box([cx, TY, VZ], [CAR / 2, 0.55, 0.42], BODY, { rd: 0.12, res: 0.05, tag: 'train', whole: true }); S.box([cx, TY + 0.62, VZ], [CAR / 2 - 0.1, 0.08, 0.36], { r: [13, 14] }, { res: 0.05, tag: 'train', whole: true }); }
  const TLEN = 6 * (CAR + GAP);
  S.ball([TLEN - 0.05, TY - 0.15, VZ + 0.25], 0.1, { r: [23], em: true }, { res: 0.03, tag: 'train', ghost: true });

  // ---- домик: каменный фундамент, дощатые стены, крутая крыша с черепицей, окна с переплётами и ставнями, крыльцо с фонарём, труба, забор
  const HX = 13.2, HZ = 9.6, HY = hf(HX, HZ) - 0.15, HW = 2.75, HD = 1.95, WH = 2.6, RA = Math.PI / 4, RIDGE = HY + 0.4 + WH + HD;
  const STONEF = { r: [13, 19, 20], s: [20, 21], mod: (x, y, z) => (n3(x * 5, y * 5, z * 5) > 0.62 ? -0.35 : 0) + 0.15 * (n3(x * 2, y * 2, z * 2) - 0.5) };
  const win = (u, v, cu, cv) => { const du = u - cu, dv = v - cv; if (Math.abs(du) > 0.34 || Math.abs(dv) > 0.4) return undefined; if (Math.abs(du) > 0.28 || Math.abs(dv) > 0.34) return dv > 0.33 ? 13 : 33; if (Math.abs(du) < 0.03 || Math.abs(dv) < 0.03) return 13; if (Math.abs(du) > 0.19 && dv > -0.05) return 34; const r = Math.max(Math.abs(du) / 0.28, Math.abs(dv + 0.08) / 0.34); return r < 0.42 ? 38 : r < 0.72 ? 23 : r < 0.9 ? 22 : 8; };
  const PLANK = { r: [13, 32, 32, 33], s: [33, 34], g: [32, 33, 33], mod: (x, y, z) => ((y * 5.5) % 1 < 0.14 ? -0.4 : 0) + 0.2 * (n3(x * 3, y * 9, z * 3) - 0.5),
    tex: (x, y, z) => { const v = y - HY - 0.4;
      if (z > HZ + HD - 0.06) { for (const cu of [-1.65, 1.65]) { const r = win(x - HX, v, cu, 1.5); if (r !== undefined) return r; }
        if (Math.abs(x - HX) < 0.45 && v < 1.9) return Math.abs(x - HX) > 0.39 || v > 1.83 ? 33 : v > 1.55 && Math.abs(x - HX) < 0.3 ? 22 : Math.abs(x - HX) < 0.02 ? 13 : 32; }
      if (x < HX - HW + 0.06) { const r = win(z - HZ, v, 0, 1.5); if (r !== undefined) return r; } return undefined; } };
  S.box([HX, HY + 0.15, HZ], [HW + 0.12, 0.28, HD + 0.12], STONEF, { rd: 0.05, res: 0.05 });
  S.box([HX, HY + 0.4 + WH / 2, HZ], [HW, WH / 2, HD], PLANK, { res: 0.045 });
  const e = HD / Math.SQRT2; S.box([HX, HY + 0.4 + WH, HZ], [HW, e, e], PLANK, { res: 0.045, ax: [[1, 0, 0], [0, Math.cos(RA), Math.sin(RA)], [0, -Math.sin(RA), Math.cos(RA)]] });
  const ROOF = { r: [13, 19, 19, 20], s: [20, 21, 21], mod: (x, y, z) => (((y - HY) * 4.2) % 1 < 0.22 ? -0.4 : 0) + ((x * 3 + Math.floor((y - HY) * 4.2) * 0.5) % 1 < 0.08 ? -0.25 : 0) };
  const sl = (HD + 0.35) / Math.cos(RA) / 2;
  for (const sz of [1, -1]) S.box([HX, RIDGE - (HD + 0.35) / 2 + 0.06, HZ + sz * (HD + 0.35) / 2], [HW + 0.35, 0.09, sl], ROOF, { res: 0.045, ax: [[1, 0, 0], [0, Math.cos(RA), sz * Math.sin(RA)], [0, -sz * Math.sin(RA), Math.cos(RA)]] });
  S.tube([[HX - HW - 0.38, RIDGE + 0.08, HZ], [HX + HW + 0.38, RIDGE + 0.08, HZ]], 0.08, 0.08, { r: [13, 19, 20] }, { res: 0.04 });
  const BRICK = { r: [13, 32, 33], s: [33, 34], mod: (x, y, z) => ((y * 6) % 1 < 0.18 || ((x + z) * 4 + Math.floor(y * 6) * 0.5) % 1 < 0.12 ? -0.4 : 0) };
  const CH = [HX + 1.5, RIDGE - 0.2, HZ - 0.7]; S.box(CH, [0.26, 0.85, 0.26], BRICK, { res: 0.04 }); S.box([CH[0], CH[1] + 0.88, CH[2]], [0.32, 0.07, 0.32], STONEF, { res: 0.04 });
  for (const cu of [-1.65, 1.65]) { for (const sx of [-1, 1]) S.box([HX + cu + sx * 0.46, HY + 1.9, HZ + HD + 0.05], [0.1, 0.4, 0.03], { r: [16, 17], s: [17, 18] }, { res: 0.03 });
    S.box([HX + cu, HY + 1.43, HZ + HD + 0.12], [0.38, 0.08, 0.1], { r: [32, 33] }, { res: 0.03 }); }
  S.box([HX, HY + 0.14, HZ + HD + 0.45], [0.6, 0.12, 0.4], STONEF, { res: 0.04 }); S.box([HX, HY + 0.05, HZ + HD + 0.95], [0.5, 0.06, 0.2], STONEF, { res: 0.04 });
  S.box([HX, HY + 2.55, HZ + HD + 0.42], [0.8, 0.06, 0.5], ROOF, { res: 0.04, ax: [[1, 0, 0], [0, Math.cos(0.35), Math.sin(0.35)], [0, -Math.sin(0.35), Math.cos(0.35)]] });
  for (const sx of [-1, 1]) S.tube([[HX + sx * 0.65, HY + 0.25, HZ + HD + 0.8], [HX + sx * 0.7, HY + 2.42, HZ + HD + 0.8]], 0.05, 0.05, { r: [13, 32, 33] }, { res: 0.03 });
  S.ball([HX + 0.62, HY + 2.1, HZ + HD + 0.12], [0.07, 0.1, 0.07], { r: [22, 23], em: true }, { res: 0.02 });
  const PALEWOOD = { r: [32, 33, 34, 35], s: [34, 35, 36], mod: (x, y, z) => 0.2 * (n3(x * 5, y * 7, z * 5) - 0.5) }, FZL = HZ + HD + 1.6;
  for (let x = HX - 3.9; x <= HX + 3.9; x += 0.42) { if (Math.abs(x - HX) < 0.75) continue; const gy0 = hf(x, FZL);
    S.box([x, gy0 + 0.5, FZL], [0.07, 0.55, 0.05], PALEWOOD, { res: 0.03 }); S.box([x, gy0 + 1.08, FZL], [0.05, 0.05, 0.04], PALEWOOD, { res: 0.025, ax: B.frame(0, 0, Math.PI / 4) }); }
  for (const yy of [0.3, 0.78]) for (const sx of [-1, 1]) S.box([HX + sx * 2.35, hf(HX + sx * 2.35, FZL) + yy, FZL - 0.07], [1.6, 0.05, 0.035], PALEWOOD, { res: 0.03 });
  for (const sx of [-1, 1]) S.box([HX + sx * 0.75, hf(HX + sx * 0.75, FZL) + 0.62, FZL], [0.1, 0.68, 0.1], PALEWOOD, { res: 0.03 });
  // площадка у крыльца из плоских камней и тропинки: от калитки к пирсу и вправо мимо дерева за край
  for (let i = 0; i < 14; i++) { const x = HX + rr(-0.75, 0.75), z = HZ + HD + 0.55 + rr(-0.35, 0.9); S.ball([x, hf(x, z) + 0.2, z], [rr(0.26, 0.36), 0.08, rr(0.22, 0.3)], STONEF, { res: 0.035, ax: B.frame(rr(0, 3), 0, 0) }); }
  var TRAILS = [[[HX, FZL - 0.3], [HX, FZL + 0.6], [HX - 2.2, FZL + 1.6], [7.5, 13.4], [5.6, 11.2], [PX0, 9.9]], [[HX, FZL + 0.6], [HX + 2.4, FZL + 1.4], [17.8, FZL + 2.3], [21.5, FZL + 2.0], [27, FZL + 1.4]]];
  for (const T of TRAILS) for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8);
    for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, x = a[0] + (b[0] - a[0]) * u + rr(-0.12, 0.12), z = a[1] + (b[1] - a[1]) * u + rr(-0.12, 0.12);
      S.ball([x, hf(x, z) + 0.18, z], [rr(0.22, 0.3), 0.08, rr(0.18, 0.26)], STONEF, { res: 0.035, ax: B.frame(rr(0, 3), 0, 0) }); } }
  S.lights.push({ p: [HX, HY + 1.3, HZ + HD + 1.4], r: 4.5, s: 0.9 }, { p: [HX - HW - 1.2, HY + 1.3, HZ], r: 3, s: 0.6 });

  // ---- дерево-силуэт на переднем плане справа
  const TX = 17.3, TZ = 15.6, TY0 = hf(TX, TZ) - 0.3, BARK = { r: [13, 13, 14], s: [14, 15] };
  S.tube(B.spline([[TX, TY0, TZ], [TX - 0.6, TY0 + 3, TZ], [TX - 1.8, TY0 + 6.5, TZ - 0.4]], 5), t => 0.55 * (1 - 0.65 * t) + 0.3 * Math.pow(1 - t, 6), 0, BARK, { res: 0.08 });
  const crown = [[TX - 1.8, TY0 + 7.2, TZ - 0.4, 2.6], [TX - 4.2, TY0 + 6.4, TZ - 0.2, 2.0], [TX + 0.4, TY0 + 6.0, TZ, 1.8], [TX - 2.8, TY0 + 8.4, TZ - 0.6, 1.7]];
  for (const [x, y, z] of crown) S.tube([[TX - 1.4, TY0 + 5.2, TZ - 0.3], [(TX - 1.4 + x) / 2, (TY0 + 5.2 + y) / 2 + 0.3, z], [x, y, z]], 0.22, 0.06, BARK, { res: 0.06 });

  // ---- вывеска: щит в раме на двух ногах, неон — розовая трубка и белая сердцевина впереди, по краю бегут лампочки
  const SX = -8.2, SZ = 14.2, SY = hf(SX, SZ) + 3.9, k = 0.34, BW = 5.2, BH = 2.7, FZ = SZ, bulbs = [];
  const BOARD = { r: [30, 30, 31], g: [30, 30, 31], mod: (x, y, z) => 0.18 * (n3(x * 3, y * 3, z) - 0.5) };
  const IRON = { r: [13, 14, 19], s: [19, 20, 21], mod: (x, y, z) => 0.2 * (n3(x * 5, y * 5, z * 5) - 0.5) };
  S.box([SX, SY, FZ - 0.32], [BW, BH, 0.24], BOARD, { res: 0.06 });
  for (const sx of [-1, 1]) S.tube([[SX + sx * (BW - 1.2), SY - BH + 0.2, FZ - 0.6], [SX + sx * (BW - 2.4), SY + BH - 0.3, FZ - 0.6]], 0.06, 0.06, IRON, { res: 0.04 });
  S.box([SX, SY, FZ - 0.6], [BW - 0.3, 0.05, 0.05], IRON, { res: 0.04 });
  for (const [cx, cy, hx, hy] of [[SX, SY + BH + 0.08, BW + 0.16, 0.12], [SX, SY - BH - 0.08, BW + 0.16, 0.12], [SX - BW - 0.08, SY, 0.12, BH + 0.2], [SX + BW + 0.08, SY, 0.12, BH + 0.2]])
    S.box([cx, cy, FZ - 0.3], [hx, hy, 0.32], IRON, { rd: 0.03, res: 0.05 });
  for (const sx of [-1, 1]) { const lx = SX + sx * (BW - 1.2), gy = hf(lx, FZ - 0.3) - 0.4;
    S.tube([[lx, gy, FZ - 0.32], [lx, SY - BH, FZ - 0.32]], 0.16, 0.13, IRON, { res: 0.05 });
    S.tube([[lx, gy + 0.6, FZ - 0.3], [lx + sx * 0.9, SY - BH - 0.05, FZ - 0.25]], 0.07, 0.06, IRON, { res: 0.04 }); }
  for (const sx of [-1, 0, 1]) { const lx = SX + sx * 3.2; S.tube([[lx, SY + BH + 0.15, FZ - 0.05], [lx, SY + BH + 0.6, FZ + 0.4], [lx, SY + BH + 0.45, FZ + 0.75]], 0.05, 0.04, IRON, { res: 0.03 });
    S.ball([lx, SY + BH + 0.4, FZ + 0.8], [0.18, 0.1, 0.12], IRON, { res: 0.03 }); }
  const NEON = { r: [27, 28, 28], em: true, v: 0.6 }, CORE = { r: [29], em: true };
  // буквы со сбоями — свои части рига: в сбое светящаяся трубка уходит за щит, на месте остаётся тёмное стекло
  const FLICK = { 'НЕЙРО:2': 'nf0', 'СТРИМ:3': 'nf2' }, GLASS = { r: [30, 27, 27], s: [27, 20], gloss: { c: 21, at: 0.9 } }, DIM = { r: [27, 27, 28], em: true, v: 0.45 };
  const lay = (txt, cy) => { const n = txt.length, ww = (n * 4 + (n - 1) * 1.6) * k;
    [...txt].forEach((ch, i) => { const x0 = SX - ww / 2 + i * 5.6 * k, part = FLICK[txt + ':' + i], tg = part ? { tag: part, whole: true } : {};
      for (const st of GLYPHS[ch]) { const pts = []; for (let j = 0; j + 1 < st.length; j += 2) pts.push([x0 + +st[j] * k, cy - 3 * k + +st[j + 1] * k]);
        if (part) { S.tube(pts.map(p => [p[0], p[1], FZ + 0.06]), 0.105, 0.105, GLASS, { res: 0.028, whole: true }); S.tube(pts.map(p => [p[0], p[1], FZ + 0.06]), 0.11, 0.11, DIM, { res: 0.03, whole: true, tag: part + 'd' }); for (const q of [pts[0], pts[pts.length - 1]]) S.ball([q[0], q[1], FZ + 0.06], 0.13, { r: [13, 13, 14] }, { res: 0.025, whole: true }); }
        S.tube(pts.map(p => [p[0], p[1], FZ + 0.06]), 0.115, 0.115, NEON, Object.assign({ res: 0.03 }, tg));
        S.tube(pts.map(p => [p[0], p[1], FZ + 0.15]), 0.045, 0.045, CORE, Object.assign({ res: 0.025 }, tg));
        for (const q of pts) S.ball([q[0], q[1], FZ - 0.02], 0.06, IRON, { res: 0.03 }); } }); };
  lay('НЕЙРО', SY + 1.15); lay('СТРИМ', SY - 1.15);
  for (let i = 0; i < 56; i++) { const per = 4 * (BW + BH), d = i / 56 * per; let x, y;
    if (d < 2 * BW) { x = -BW + d; y = BH; } else if (d < 2 * BW + 2 * BH) { x = BW; y = BH - (d - 2 * BW); } else if (d < 4 * BW + 2 * BH) { x = BW - (d - 2 * BW - 2 * BH); y = -BH; } else { x = -BW; y = -BH + (d - 4 * BW - 2 * BH); }
    bulbs.push([SX + x * 1.03, SY + y * 1.06]); }
  S.lights.push({ p: [SX, SY + 0.6, FZ + 1.4], r: 3.2, s: 0.9 }, { p: [SX, SY - 1.4, FZ + 1.4], r: 3.2, s: 0.9 });

  // ---- причал: доски, сваи, фонарь на конце; лодка с фонариком
  const WOOD = { r: [13, 32, 33], s: [33, 34], mod: (x, y, z) => 0.3 * (n3(x * 6, y, z * 0.7) - 0.5) }, PX = 4.2, PZ0 = 9.5, PZ1 = -1.5, PY = 0.42;
  for (let z = PZ1; z < PZ0; z += 0.34) S.box([PX + rr(-0.03, 0.03), PY, z], [0.85, 0.05, 0.15], WOOD, { res: 0.05 });
  for (let z = PZ1 + 0.2; z < PZ0; z += 2.1) for (const sx of [-1, 1]) S.tube([[PX + sx * 0.8, -0.6, z], [PX + sx * 0.8, PY + 0.35, z]], 0.09, 0.08, WOOD, { res: 0.04 });
  S.tube([[PX + 0.75, PY, PZ1 + 0.2], [PX + 0.75, PY + 2.1, PZ1 + 0.2], [PX + 0.4, PY + 2.25, PZ1 + 0.2]], 0.06, 0.05, IRON, { res: 0.035 });
  S.ball([PX + 0.4, PY + 2.05, PZ1 + 0.2], [0.12, 0.17, 0.12], { r: [22, 23], em: true }, { res: 0.03 });
  S.lights.push({ p: [PX + 0.4, PY + 1.6, PZ1 + 0.8], r: 4, s: 0.9 });
  // лодка у пирса: корпус-плоскодонка вдоль пирса, борта, две скамьи, вёсла, верёвка к свае
  const BX = PX + 1.9, BZ = 0.8, HULL = { r: [32, 33, 34, 35], s: [34, 35, 36], tex: (x, y, z) => Math.abs(y - 0.54) < 0.045 ? 36 : undefined };
  const hullO = S.ball([BX, 0.36, BZ], [0.78, 0.48, 2.0], HULL, H), hullI = S.ball([BX, 0.54, BZ], [0.66, 0.42, 1.86], HULL, H), cutTop = S.box([BX, 1.14, BZ], [1.2, 0.5, 2.4], HULL, H), cutBot = S.box([BX, -0.41, BZ], [1.2, 0.5, 2.4], HULL, H);
  S.join('cut', hullO, [hullI, cutTop, cutBot], { res: 0.04 });
  for (const dz of [-0.55, 0.45]) S.box([BX, 0.38, BZ + dz], [0.6, 0.035, 0.12], WOOD, { res: 0.03 });
  for (const sx of [-1, 1]) S.tube([[BX + sx * 0.25, 0.44, BZ - 0.1], [BX + sx * 0.45, 0.47, BZ + 0.5], [BX + sx * 0.55, 0.44, BZ + 1.25]], 0.025, 0.02, WOOD, { res: 0.022 });
  S.tube([[BX - 0.5, 0.33, BZ - 1.2], [PX + 0.9, 0.55, BZ - 1.5], [PX + 0.8, PY + 0.25, BZ - 1.6]], 0.02, 0.02, { r: [33, 34] }, { res: 0.02 });

  // ---- олени: модель оленя автора (Last Transmission, makeTransmissionDeer) — рыжее тело, светлое брюхо, пятна, шея и голова цепочкой,
  // хвост; повёрнута мордой к −x; ноги — бедро и голень отдельными частями, чтобы шагать
  const CHEST = { r: [13, 32, 33, 33, 34], s: [33, 34, 35] }, BELLY = { r: [33, 34, 35], s: [35, 36] }, HOOF = { r: [13, 13, 32] };
  const deer = (id, s, DZ, antl) => { const CHEST = antl ? { r: [32, 32, 33, 33, 34], s: [33, 34, 35] } : { r: [32, 33, 33, 34, 35], s: [34, 35, 36] }; const at = (u, v, w = 0) => [-u * s, v * s, DZ + w * s], o = r => ({ tag: id, whole: true, res: r * s });
    S.ball(at(0, 0.73), [0.6 * s, 0.252 * s, 0.222 * s], CHEST, o(0.05)); S.ball(at(0.31, 0.71), [0.277 * s, 0.263 * s, 0.193 * s], CHEST, o(0.05)); S.ball(at(-0.14, 0.62), [0.39 * s, 0.126 * s, 0.182 * s], BELLY, o(0.05));
    S.tube([at(0.42, 0.76), at(0.54, 0.96), at(0.67, 1.12)], 0.133 * s, 0.073 * s, CHEST, { tag: id + 'n', whole: true, res: 0.04 * s });
    const hd = { tag: id + 's', whole: true, res: 0.034 * s };
    S.ball(at(0.72, 1.14), [0.15 * s, 0.11 * s, 0.1 * s], CHEST, hd); S.tube([at(0.78, 1.12), at(0.93, 1.05)], 0.07 * s, 0.045 * s, CHEST, hd); S.ball(at(0.95, 1.05), 0.038 * s, HOOF, hd);
    const legs = [];
    for (const side of [-1, 1]) {
      S.tube([at(0.67, 1.2, 0.058 * side), at(0.615, 1.342, 0.157 * side)], 0.052 * s, 0.013 * s, CHEST, hd); S.ball(at(0.768, 1.156, 0.096 * side), 0.026 * s, HOOF, hd);
      if (antl) { const AN = { r: [33, 34, 36], s: [34, 36] }, ar = { tag: id + 's', whole: true, res: 0.022 * s }, T = (pts, r0, r1) => S.tube(pts.map(q => at(q[0], q[1], q[2] * side)), r0 * s, r1 * s, AN, ar);
        T([[0.66, 1.22, 0.06], [0.6, 1.45, 0.17], [0.5, 1.72, 0.25], [0.42, 1.95, 0.3]], 0.03, 0.016); T([[0.61, 1.4, 0.15], [0.76, 1.58, 0.17]], 0.022, 0.01);
        T([[0.53, 1.65, 0.23], [0.66, 1.9, 0.25]], 0.02, 0.01); T([[0.45, 1.88, 0.28], [0.52, 2.08, 0.3]], 0.018, 0.009); T([[0.44, 1.9, 0.29], [0.34, 2.06, 0.34]], 0.017, 0.009); }
      for (const front of [false, true]) { const st = front ? 0.352 : -0.42, off = side * 0.13, i = legs.length;
        const upper = at(st, 0.7, off), knee = at(st + (front ? -0.015 : 0.105), 0.33, off), foot = at(st - (front ? 0.02 : 0.11), 0.045, off + 0.016 * side);
        S.tube([upper, knee], (front ? 0.067 : 0.091) * s, 0.043 * s, CHEST, { tag: id + 'a' + i, whole: true, res: 0.035 * s });
        S.tube([knee, foot], 0.046 * s, 0.029 * s, CHEST, { tag: id + 'b' + i, whole: true, res: 0.03 * s });
        S.ball([foot[0] - 0.014 * s, foot[1] - 0.016 * s, foot[2]], [0.052 * s, 0.039 * s, 0.032 * s], HOOF, { tag: id + 'b' + i, whole: true, res: 0.03 * s });
        legs.push({ hip: upper, knee, front, side }); } }
    S.tube([at(-0.57, 0.72), at(-0.68, 0.651), at(-0.695, 0.59)], 0.065 * s, 0.023 * s, BELLY, { tag: id + 't', whole: true, res: 0.036 * s });
    return { id, s, DZ, legs, neck: at(0.42, 0.76), skull: at(0.67, 1.12), rump: at(-0.57, 0.72), at }; };
  const HERD = [Object.assign(deer('deerA', 1.35, 16.4, true), { lag: 0, off: 0, back: 0 }), Object.assign(deer('deerB', 0.95, 17.3, false), { lag: 0, off: 0, back: 1.7 })];
  S.bake();

  // ---- небо: полосы по высоте, каждая дальше предыдущей; солнце с прорезями; облака; звёзды
  const SKY_R = 72, FOOT = -6;
  for (let a = -1.25; a <= 1.25; a += 0.018) { const sa = Math.sin(a), ca = Math.cos(a);
    for (let e = -0.02; e < 0.55; e += 0.03) { const band = Math.min(8, Math.floor((e + 0.02) / 0.062)), R = SKY_R + 2 * band, y = 0 + R * Math.tan(e);
      stick(R * sa, y, -R * ca, [ca, 0, sa], 1.5, 1.4, P[9 - band], 3, { em: true }); } }
  const SUN = [0, 10, -76];
  for (let y = -10; y <= 10; y += 0.16) { const hw = Math.sqrt(Math.max(0, 100 - y * y)); if (hw < 0.3) continue; if (y < 1.5 && Math.floor((y + 10) / (0.6 + 0.12 * (y + 10))) % 2 === 1) continue;
    stick(SUN[0], SUN[1] + y, SUN[2] + 4, [1, 0, 0], hw, 0.09, P[y > 3 ? 9 : y > -3 ? 8 : 7], 3, { em: true, nd: true }); }
  for (let i = 0; i < 26; i++) { const a = rr(-1.1, 1.1), R = SKY_R - 4, y = rr(9, 24), len = rr(3, 9), c = y > 18 ? 4 : y > 13 ? 5 : 6;
    rig.own('cloud' + (i % 3), () => { for (let j = 0; j < 4; j++) stick(R * Math.sin(a) + rr(-1, 1), y + j * 0.35 - 0.5, -R * Math.cos(a), [Math.cos(a), 0, Math.sin(a)], len * (1 - j * 0.18), 0.3, P[j === 0 ? c + 1 : c], 3, { em: true, nd: true }); }); }
  for (let i = 0; i < 420; i++) { const a = rr(-1.2, 1.2), e = 0.2 + 0.36 * Math.sqrt(B.R()), R = SKY_R - 2.5, y = R * Math.tan(e); if (n3(a * 7 + 3, e * 9, 2) < 0.5) continue; const tw = B.R() < 0.15;
    iso(R * Math.sin(a), y, -R * Math.cos(a), tw ? 0.1 : B.pick([0.06, 0.06, 0.08]), P[B.pick([38, 38, 39, 29, 23])], 3, tw ? { em: true, nd: true, k: 4, ph: rr(0, TAU), sp: w * B.pick([2, 3, 5]) } : { em: true, nd: true }); }
  for (let i = 0; i < 90; i++) { const a = rr(-1.2, 1.2), R = SKY_R + 18, y = rr(32, 60); iso(R * Math.sin(a), y, -R * Math.cos(a), B.pick([0.12, 0.2]), P[i % 3 ? 23 : 9], 3, { em: true, nd: true, k: 4, ph: rr(0, TAU), sp: w * B.pick([1, 2, 3]) }); }

  // ---- горы: три кольца силуэтов, дальние светлее
  for (const [R, col, hh, off] of [[60, 10, 13, 3], [50, 11, 9, 7], [42, 12, 6, 11]]) for (let a = -1.25; a <= 1.25; a += 0.012) {
    const h = hh * (0.35 + fbm(a * 3 + off, off, 0, 4)) * (1 - 0.35 * Math.cos(a * 2.5)), sa = Math.sin(a), ca = Math.cos(a);
    for (let y = FOOT; y < h; y += 0.8) disc(R * sa, y, -R * ca, [-sa, 0, ca], 0.85, 0.2, P[col], 3, { em: true, nd: true }); }

  // ---- вода: отражение неба полосами, солнечная дорожка, отражения фонарей и окон поезда не трогаем
  for (let z = 9; z > -40; z -= 0.3 + 0.012 * Math.abs(z)) { const st = 0.32 + 0.012 * Math.abs(z), half = 34 + Math.abs(z) * 0.6;
    for (let x = -half; x <= half; x += st) { if (z > 7.9 + 0.6 * Math.sin(x * 0.35)) continue; if (Math.abs(x - (PX0 + 1.9)) < 0.95 && Math.abs(z - 0.8) < 2.2) continue; const f = Math.abs(z) / 40, nz = n3(x * 0.25, z * 0.6, 3);
      const col = f > 0.75 ? 26 : nz > 0.62 ? 26 : nz > 0.4 ? 25 : 24; disc(x, 0.02, z, B.UP, st * 0.62, 0.02, P[col], 3, { nd: true }); } }
  for (let z = -38; z < 8; z += 0.55) { const spread = 0.8 + 3.6 * (z + 38) / 46; for (let i = 0; i < 3; i++) { const x = rr(-spread, spread), len = rr(0.25, 0.9) * (1.2 - Math.abs(x) / (spread + 1));
    stick(x, 0.05, z, [1, 0, 0], len, 0.06, P[Math.abs(x) < spread * 0.35 ? 9 : 8], 3, { em: true, nd: true, k: 4, ph: rr(0, TAU), sp: w * B.pick([2, 3, 4]) }); } }

  // ---- фонари на виадуке и их отражения
  const BLAMP = { [-17.5]: 'bl0', [7.5]: 'bl1' };
  for (let x = XL + 2.5; x < XR; x += 5) { const lamp = () => iso(x, VY + 1.05, VZ + 0.8, 0.09, P[23], 3, { em: true, nd: true, k: 7, ph: x, sp: w * 6 }); if (BLAMP[x]) { iso(x, VY + 1.05, VZ + 0.78, 0.06, P[8], 3, { em: true, nd: true }); rig.own(BLAMP[x], lamp); } else lamp(); stick(x, VY + 0.6, VZ + 0.8, B.UP, 0.4, 0.035, P[13], 3, {});
    for (let j = 0; j < 4; j++) stick(x + rr(-0.15, 0.15), 0.06, VZ + 1.6 + j * 0.9, [1, 0, 0], 0.32 - j * 0.06, 0.07, P[j < 2 ? 22 : 8], 3, { em: true, nd: true, k: 4, ph: j + x, sp: w * 3 }); }

  // ---- лампочки вывески бегут волной; дым из трубы; трава с огоньками; светлячки у домика
  // лампочки рамы: почти все горят ровно; перегоревшие — холодное стекло; две иногда проседают на кадр до тусклого янтаря; одна слабая
  const DEADB = new Set([11, 30, 47]), STUT = { 6: 53, 37: 71 }, WEAK = 22;
  bulbs.forEach(([x, y], i) => { if (DEADB.has(i)) { iso(x, y, FZ + 0.05, 0.06, P[20], 3, {}); iso(x + 0.02, y + 0.02, FZ + 0.09, 0.02, P[21], 3, {}); return; }
    iso(x, y, FZ + 0.02, 0.06, P[STUT[i] ? 8 : 32], 3, STUT[i] ? { em: true, nd: true } : {});
    const lit = () => iso(x, y, FZ + 0.07, 0.07, P[i === WEAK ? 8 : i % 2 ? 22 : 23], 3, { em: true, nd: true }); if (STUT[i]) rig.own('bulb' + i, lit); else lit(); });
  rig.own('smoke', () => { for (let i = 0; i < 20; i++) iso(CH[0] + rr(-0.05, 0.05), CH[1] + 1.0, CH[2], 0.08, P[i % 4 === 0 ? 7 : i % 2 ? 20 : 21], 2.6, { k: 3, ph: i / 20, sp: 2.6 * 2 / L, rg: 2.6, ex: 1.6 }); });
  for (const cu of [-1.65, 1.65]) for (let f = 0; f < 6; f++) iso(HX + cu - 0.3 + f * 0.12, HY + 1.55, HZ + HD + 0.2, 0.045, P[f % 2 ? 28 : 22], 3, { k: 11, ph: f, sp: w * 2, rg: 0.01 });
  for (let i = 0; i < 40; i++) { const x = rr(-18, 24), z = rr(9, 18); if (Math.abs(x - HX) < 2 && Math.abs(z - HZ) < 1.6) continue; iso(x, hf(x, z) + rr(0.3, 1.4), z, 0.05, P[i % 2 ? 22 : 18], 3, { em: true, nd: true, k: 6, ph: rr(0, TAU), sp: w * B.pick([1, 2]), rg: B.pick([0.15, 0.3]) }); }
  for (const [x, y, z, r] of crown) for (let i = 0; i < 130 * r; i++) { const u = rr(-1, 1), v = rr(-1, 1), q = rr(-1, 1); if (u * u + v * v + q * q > 1) continue;
    disc(x + u * r, y + v * r * 0.6, z + q * r * 0.7, norm([rr(-1, 1), 1, rr(-1, 1)]), 0.2, 0.05, P[v > 0.4 && u < 0 ? 15 : v > 0 ? 14 : 13], 3, { k: 11, ph: x + u, sp: w * 2, rg: 0.05 }); }

  for (let i = 0; i < 70; i++) { const x = rr(-24, 26), z = 7.6 + 0.6 * Math.sin(x * 0.35) + rr(-0.3, 0.4); if (Math.abs(x - PX) < 1.2) continue; const hgt = rr(0.5, 1.3);
    stick(x, hgt * 0.5, z, norm([rr(-0.15, 0.15), 1, 0]), hgt * 0.5, 0.035, P[i % 3 ? 13 : 16], 3, { nd: true, k: 11, ph: x, sp: w * 2, rg: 0.04 });
    if (i % 4 === 0) stick(x, hgt + 0.1, z, B.UP, 0.12, 0.06, P[32], 3, { nd: true, k: 11, ph: x, sp: w * 2, rg: 0.04 }); }
  for (const side of [-1, 1]) for (let i = 0; i < 90; i++) { const x = side * rr(9, 17), z = rr(18.8, 22), hgt = rr(1.0, 2.6) * (Math.abs(x) / 13);
    stick(x, hf(x, z) + hgt * 0.5, z, norm([rr(-0.25, 0.25), 1, rr(-0.1, 0.1)]), hgt * 0.5, 0.05, P[i % 4 ? 13 : 14], 3, { nd: true, k: 11, ph: x * 0.7, sp: w * 2, rg: 0.06 }); }
  for (const [x, z, col] of [[PX + 0.4, PZ1 + 1.4, 22]]) for (let j = 0; j < 5; j++) stick(x + rr(-0.1, 0.1), 0.06, z + j * 0.5, [1, 0, 0], 0.28 - j * 0.04, 0.07, P[j < 2 ? 23 : col], 3, { em: true, nd: true, k: 4, ph: j + x, sp: w * 3 });
  for (let i = 0; i < 18; i++) { const a = rr(0, TAU), r = 1.6 + i * 0.03; disc(BX + Math.cos(a) * r * 0.5, 0.04, BZ + Math.sin(a) * r * 1.1, B.UP, 0.08, 0.02, P[26], 3, { nd: true, k: 4, ph: a, sp: w * 2 }); }

  // светлячки: ядро кремовое, ореол жёлто-зелёный; вспыхивают быстро, держат, медленно гаснут, потом 2–5 с темноты; у каждого свой ритм; у воды, камыша, домика
  const FIRE = []; for (let i = 0; i < 30; i++) { const zone = i % 3, x = zone === 0 ? rr(-16, 11) : zone === 1 ? HX + rr(-3.5, 3.5) : rr(-3, 9), z = zone === 0 ? 8.2 + rr(-0.4, 0.8) : zone === 1 ? HZ + HD + rr(1.8, 3.6) : rr(13.5, 18), y = Math.max(0, hf(x, z)) + rr(0.4, 1.6);
    const id = 'ff' + i; rig.own(id, () => { iso(x, y, z, 0.11, P[37], 0.55, { em: true, nd: true }); iso(x, y, z, 0.045, P[38], 3, { em: true, nd: true }); });
    FIRE.push({ id, p: [x, y, z], cyc: L / B.pick([19, 23, 29]), off: B.R(), k1: B.pick([1, 2]), k2: B.pick([1, 3]), ph: rr(0, TAU) }); }
  // туман по алгоритму K.mist (ke-volume.js), плотность и снос из трёх значений — файл splat-scenes держит не больше 256 стилей и движений
  for (const d of HERD.filter(d => d.id === 'deerB')) rig.own(d.id, () => { for (const side of [-1, 1]) for (let i = 0; i < 8; i++) { const lx = -0.36 + (i % 4) * 0.17, ly = i < 4 ? 0.835 : 0.764, wing = 0.214 * Math.sqrt(Math.max(0, 1 - (lx / 0.6) ** 2 - ((ly - 0.73) / 0.252) ** 2));
    B.dab(...d.at(lx, ly, (wing + 0.02) * side), [0, 0, side], [1, 0, 0], 0.026 * d.s, 0.023 * d.s, 0.015, P[36], 1.14); } });
  // кометы: голова и хвост из мазков, каждая — часть рига; летят по диагонали в своё окно петли, в остальное время спрятаны за кадром
  // метеоры по правилам пиксель-арта: маленькая плотная головка, хвост сужается до точки (белый → жёлтый → розовый),
  // полёт меньше полсекунды: хвост вырастает из точки, держится и втягивается в место остановки головки, там мерцает крестик
  const COMETS = [[18.4, [-30, 23, -62], [-18, 17, -64]], [83.7, [24, 24, -61], [12, 18, -63]], [105.2, [-6, 25, -64], [6, 19, -65]]].map(([t0, a, b], ci) => {
    const id = 'comet' + ci, sp = 'spark' + ci, dir = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    rig.own(id, () => { iso(a[0], a[1], a[2], 0.13, P[23], 3, { em: true, nd: true });
      for (let j = 1; j < 20; j++) { const q = j * 0.2, f = j / 20; stick(a[0] - dir[0] * q, a[1] - dir[1] * q, a[2] - dir[2] * q, dir, 0.14, 0.07 * (1 - f) + 0.02, P[j < 3 ? 23 : j < 8 ? 9 : j < 14 ? 8 : 6], 3, { em: true, nd: true }); } });
    rig.own(sp, () => { for (const ax of [[1, 0, 0], [0, 1, 0]]) stick(b[0], b[1], b[2], ax, 0.42, 0.05, P[23], 3, { em: true, nd: true }); iso(b[0], b[1], b[2], 0.1, P[23], 3, { em: true, nd: true }); });
    return { id, sp, t0, a, b, dir }; });
  const W = B.finish({ cam: { target: [0, 4.4, -3], dist: 40, pitch: 0.08, yaw: 0 }, detail: 10, palName: 'Dusk', dither: 0.22, radius: 26, ao: { k: 0.4, range: 0.6 }, fog: { c: 11, start: 0.55, max: 0.45 } });
  const st = K.stage(W); rig.bind(st);
  const PATH = (XR - XL) + TLEN + 24;
  const ease = u => u * u * (3 - 2 * u), seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), X0 = 19, XG = 1.5, X1 = -19;
  const bump = (t, a, b) => Math.sin(Math.PI * seg(t, a, b));
  // путь оленей: из-за домика вдоль забора → смотрят на зрителя → луг (пасутся) → к воде (пьют) → вдоль берега за вывеской влево
  // у каждого оленя свой путь: точки (x, z) и расписание [время, номер точки]; между точками — плавный ход, на месте — стоят
  const makePath = (WP, spec) => { const SPL = B.spline(WP.map(([x, z]) => [x, 0, z]), 24), ARC = [0]; for (let i = 1; i < SPL.length; i++) ARC.push(ARC[i - 1] + Math.hypot(SPL[i][0] - SPL[i - 1][0], SPL[i][2] - SPL[i - 1][2]));
    const arcOf = p => { let bi = 0, bd = 1e9; SPL.forEach((q, i) => { const dd = Math.hypot(q[0] - p[0], q[2] - p[1]); if (dd < bd) { bd = dd; bi = i; } }); return ARC[bi]; };
    const KEYS = spec.map(([tk, wi]) => [tk, wi === 0 ? 0 : wi === WP.length - 1 ? ARC[ARC.length - 1] : arcOf(WP[wi])]), sEnd = ARC[ARC.length - 1];
    const arcAt = t => { for (let i = 1; i < KEYS.length; i++) if (t <= KEYS[i][0]) { const [t0, s0] = KEYS[i - 1], [t1, s1] = KEYS[i], u = (t - t0) / (t1 - t0); return s0 + (s1 - s0) * (s1 > s0 ? ease(u) : u); } return sEnd; };
    const onPath = sv => { let i = 1; while (i < ARC.length - 1 && ARC[i] < sv) i++; const u = (sv - ARC[i - 1]) / Math.max(1e-6, ARC[i] - ARC[i - 1]), a = SPL[i - 1], b = SPL[i];
      return { x: a[0] + (b[0] - a[0]) * u, z: a[2] + (b[2] - a[2]) * u, hx: b[0] - a[0], hz: b[2] - a[2] }; };
    return { arcAt, onPath, sEnd }; };
  HERD[0].path = makePath([[30, 11.5], [22, 12.2], [16, 14.6], [9.5, 16.2], [5.5, 16.8], [2, 16.6], [-0.6, 15.4], [0.6, 12.6], [-0.8, 9.1], [-6, 8.8], [-14, 8.9], [-25, 9.0], [-34, 9.0]],
    [[0, 0], [0.4, 0], [3.0, 3], [3.8, 3], [5.6, 5], [8.6, 5], [11.0, 8], [12.8, 8], [15.8, 12], [16, 12]]);
  Object.assign(HERD[0], { grazeW: [[5.6, 8.6], [11.0, 12.8]], lookW: [[3.0, 3.8, 0.85], [7.2, 8.1, 0.85], [13.2, 14.3, -1.0]], hopW: null, dip: 0 });
  HERD[1].path = makePath([[31, 13.8], [24, 15.2], [20, 16.8], [15, 17.4], [10, 18.0], [5.6, 18.3], [2.5, 18.6], [-1.5, 18.0], [2.8, 14.0], [2.6, 11.5], [1.8, 9.6], [-6, 9.7], [-14, 9.7], [-25, 9.7], [-34, 9.7]],
    [[0, 0], [1.6, 0], [5.0, 5], [7.0, 5], [7.8, 7], [10.4, 7], [12.2, 10], [13.4, 10], [15.9, 14], [16, 14]]);
  Object.assign(HERD[1], { grazeW: [[5.0, 7.0], [7.8, 10.4], [12.2, 13.4]], lookW: [[6.1, 6.6, 0.8], [9.3, 9.9, -0.6]], hopW: [7.0, 7.8], dip: 1.7 });

  st.add({ update(dt, t) { const phase = t % L;
    const trainPhase = (phase - trainStart) / trainDuration;
    const x = trainPhase >= 0 && trainPhase <= 1 ? XL - TLEN - 12 + PATH * trainPhase : -400; rig.set('train', M.id(), [0, 0, 0], [x, 0, 0]);
    for (const d of HERD) { const deerTime = (phase - deerStart) / deerStretch;
      if (deerTime < 0 || deerTime > 16) { rig.set(d.id, M.id(), [0, 0, 0], [400, 0, 0]); continue; }
      const tt = deerTime, { arcAt, onPath, sEnd } = d.path, sv = arcAt(tt), sp = Math.abs(arcAt(Math.min(L, tt + 0.05)) - sv) / 0.05, amp = Math.min(1, sp / 2.2);
      const P0 = onPath(sv), P1 = onPath(Math.min(sEnd, sv + 0.8)), hx = P1.x - P0.x || P0.hx, hz = P1.z - P0.z || P0.hz, yaw = Math.atan2(hz, -hx), px = P0.x, pz = P0.z;
      const ph = TAU * sv / (1.1 * d.s), hw = d.hopW ? seg(tt, d.hopW[0], d.hopW[1]) : 0, hop = hw > 0 && hw < 1 ? Math.abs(Math.sin(Math.PI * 3 * hw)) : 0;
      const gy = Math.max(0.02, hf(px, pz)) - 0.03 + 0.03 * d.s * amp * Math.abs(Math.sin(ph)) + 0.4 * d.s * hop;
      rig.set(d.id, M.mul(M.rot([0, 1, 0], yaw), M.rot([0, 0, 1], -0.2 * hop * Math.cos(Math.PI * 3 * hw))), [0, 0, d.DZ], [px, gy, pz]);
      let look = 0, lookYaw = 0; for (const [a0, a1, yw] of d.lookW) { const v = bump(tt, a0, a1); if (v > look) { look = v; lookYaw = yw; } }
      let gz = 0; for (const [g0, g1] of d.grazeW) gz = Math.max(gz, seg(tt, g0, g0 + 0.5) * (1 - seg(tt, g1 - 0.4, g1)));
      const graze = gz * (1 - look) * (1 - 0.55 * Math.pow(Math.max(0, Math.sin(TAU * tt / (2.3 + 0.9 * d.dip) + d.dip)), 6)), chew = graze * 0.07 * Math.sin(TAU * (2.2 + 0.5 * d.dip) * tt);
      rig.child(d.id + 'n', d.id, M.mul(M.rot([0, 1, 0], lookYaw * look * 0.6 + 0.06 * Math.sin(TAU * tt / 5.3)), M.rot([0, 0, 1], 1.85 * graze - 0.12 * look + 0.05 * amp * Math.sin(2 * ph))), d.neck);
      rig.child(d.id + 's', d.id + 'n', M.mul(M.mul(M.rot([0, 1, 0], lookYaw * look * 0.5 + 0.1 * Math.sin(TAU * tt / 4)), M.rot([1, 0, 0], 0.18 * Math.pow(Math.sin(TAU * tt / 2.7 + d.DZ), 8))), M.rot([0, 0, 1], 0.1 * graze + chew)), d.skull);
      rig.child(d.id + 't', d.id, M.rot([0, 1, 0], 0.4 * Math.sin(TAU * 3 * tt) * Math.pow(Math.sin(TAU * tt / 4 + d.DZ), 8) + 0.5 * hop), d.rump);
      d.legs.forEach((lg, i) => { const q = ph + (lg.side * (lg.front ? 1 : -1) > 0 ? 0 : Math.PI), tuck = hop * (lg.front ? 0.9 : -0.7);
        rig.child(d.id + 'a' + i, d.id, M.rot([0, 0, 1], 0.4 * amp * Math.sin(q) + tuck * 0.5), lg.hip);
        rig.child(d.id + 'b' + i, d.id + 'a' + i, M.rot([0, 0, 1], (lg.front ? 1 : -1) * (0.6 * amp * Math.max(0, Math.sin(q + 1.3)) + 0.8 * hop)), lg.knee); }); }
    for (const c of COMETS) { const u = ((t % L) - c.t0) / 0.45, d = c.dir, far = [c.a[0] + 400, c.a[1], c.a[2]];
      const sv = (u - 0.78) / 0.32; rig.set(c.sp, sv >= 0 && sv <= 1 ? [1 - 0.8 * sv, 0, 0, 0, 1 - 0.8 * sv, 0, 0, 0, 1 - 0.8 * sv] : M.id(), c.b, sv >= 0 && sv <= 1 ? c.b : [c.b[0] + 400, c.b[1], c.b[2]]);
      if (u < 0 || u > 1) { rig.set(c.id, M.id(), c.a, far); continue; }
      const hu = Math.min(1, u / 0.72), len = Math.max(0.03, Math.min(1, u / 0.15) * (u > 0.72 ? 1 - (u - 0.72) / 0.28 : 1));
      const A = [0, 1, 2].flatMap(r => [0, 1, 2].map(k => (r === k ? 1 : 0) + (len - 1) * d[r] * d[k]));
      rig.set(c.id, A, c.a, [c.a[0] + (c.b[0] - c.a[0]) * hu, c.a[1] + (c.b[1] - c.a[1]) * hu, c.a[2] + (c.b[2] - c.a[2]) * hu]); }
    // сбои неона: короткие серии выключений, у каждой буквы своё расписание
    // сбои неона: вывеска горит ровно большую часть петли; серии рваные, перед погасанием кадр тусклый (кадры по 1/30 с: d тускло, o выкл, n вкл)
    const NEONSEQ = { nf0: [[14.0, 'doonooooonnod'], [50.6, 'dooooodn'], [93.9, 'dodn']], nf2: [[38.2, 'donnooodn'], [97.4, 'doonon']] };
    for (const [id, seqs] of Object.entries(NEONSEQ)) { let st = 'n'; for (const [t0, q] of seqs) { const f = Math.floor(((t % L) - t0) * 30); if (f >= 0 && f < q.length) st = q[f]; }
      rig.set(id, M.id(), [0, 0, 0], [0, 0, st === 'n' ? 0 : -0.4]); rig.set(id + 'd', M.id(), [0, 0, 0], [0, 0, st === 'o' ? -0.4 : 0]); }
    for (const [bi, per] of Object.entries(STUT)) { const f = Math.floor((t % L) * 30); rig.set('bulb' + bi, M.id(), [0, 0, 0], [0, 0, f > 20 && f < L * 30 - 20 && f % (per * 5) === 0 ? -0.4 : 0]); }
    for (const f of FIRE) { const tl2 = t % L, q = ((tl2 / f.cyc + f.off) % 1) * f.cyc, dx = 0.35 * Math.sin(w * f.k1 * tl2 + f.ph), dy = 0.2 * Math.sin(w * f.k2 * tl2 + 2 * f.ph), dz = 0.3 * Math.cos(w * f.k1 * tl2 + f.ph);
      const g = q < 0.1 ? 0.3 + 7 * q : q < 0.25 ? 1 : q < 0.75 ? 1 - 1.7 * (q - 0.25) : 0;
      rig.set(f.id, g > 0 ? [g, 0, 0, 0, g, 0, 0, 0, g] : M.id(), f.p, g > 0 ? [f.p[0] + dx, f.p[1] + dy + 0.15 * g, f.p[2] + dz] : [f.p[0] + 400, f.p[1], f.p[2]]); }
    for (let ci = 0; ci < 3; ci++) rig.set('cloud' + ci, M.rot([0, 1, 0], [0.025, 0.04, 0.05][ci] * Math.sin(w * t + ci * 2)), [0, 0, 0], [0, 0, 0]);
    rig.set('smoke', M.rot([0, 0, 1], -0.38 - 0.06 * Math.sin(w * 2 * t)), [CH[0], CH[1] + 1.0, CH[2]], [CH[0], CH[1] + 1.0, CH[2]]);
    // фонари моста: изредка коротко гаснут, вразнобой (кадры по 1/30 с: o выкл, n вкл)
    for (const [id, seqs] of [['bl0', [[23.4, 'oonoooon'], [68.7, 'onn' + 'o'.repeat(12)]]], ['bl1', [[46.1, 'ooonoo'], [91.5, 'onoon']]]]) { let off = false;
      for (const [t0, q] of seqs) { const f = Math.floor(((t % L) - t0) * 30); if (f >= 0 && f < q.length) off = q[f] === 'o'; } rig.set(id, M.id(), [0, 0, 0], [0, off ? -400 : 0, 0]); }
    rig.apply(); } });
  return require('../../kit/loop.cjs')(W, L);
}});
