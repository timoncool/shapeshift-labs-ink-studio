// Каменные детали из Die Watcher (demos/labscenes.js, siliconjungle), на ролях палитры.

function stoneMat(ctx, { moss = true } = {}) {
  const { B, S, R } = ctx, n3 = B.n3;
  return { r: R.stone, g: R.stoneTop, mod: (x, y, z) => 0.22 * (n3(x * 0.7, y * 0.7, z * 0.7) - 0.5),
    tex: moss ? (x, y, z, ny, t) => ny > 0.6 && n3(x * 1.4, y, z * 1.4) > 0.5 ? S.pick([R.moss[0], R.moss[0], R.moss[1]], t) : undefined : undefined };
}

// Ступенчатый постамент: верхняя плита half×top, спускается к земле ступенями n на все стороны. Возвращает высоту верха.
function steppedDais(ctx, c, { half = 2.2, top = 1.0, base = 5, steps = 4, round = 1.0 } = {}) {
  const { S } = ctx, ST = stoneMat(ctx), H = { hold: true }, y0 = ctx.hf(c[0], c[2]);
  S.join('stairs', S.box([c[0], y0 + top / 2, c[2]], [half, top / 2, half], ST, H), S.box([c[0], y0 - 0.5, c[2]], [base, 0.5, base], ST, H), { r: round, n: steps, res: 0.085 });
  return y0 + top;
}

// Кольцо столбиков с шарами вокруг центра c: count штук на радиусе rad
function postRing(ctx, c, { rad = 4.4, count = 10, h = 0.9 } = {}) {
  const { S } = ctx, ST = stoneMat(ctx), H = { hold: true }, y0 = ctx.hf(c[0], c[2]);
  S.fold(S.lathe([c[0] + rad, y0, c[2]], h, [0.22, 0.15], ST, H), { polar: count, c: [c[0], 0, c[2]] }, { res: 0.08 });
  S.fold(S.ball([c[0] + rad, y0 + h + 0.08, c[2]], 0.2, ST, H), { polar: count, c: [c[0], 0, c[2]] }, { res: 0.07 });
}

// Витая колонна с каннелюрами, базой и капителью. twist > 0 — по часовой. Кладёт точки для мха на капитель. Возвращает верх.
function twistedColumn(ctx, x, z, { h = 5.4, r = 0.5, twist = 0.55 } = {}) {
  const { S } = ctx, ST = stoneMat(ctx), H = { hold: true }, y0 = ctx.hf(x, z);
  const col = S.lathe([x, y0, z], h, r, ST, H), fl = S.fold(S.lathe([x + r, y0 + 0.4, z], h - 0.8, 0.22 * r, ST, H), { polar: 6, c: [x, 0, z] }, H);
  S.warp(S.join('cut', col, fl, H), { twist, c: [x, 0, z], wide: 0.7 }, { res: 0.075 });
  S.lathe([x, y0 + h, z], 0.4, [1.5 * r, 1.2 * r], ST, { res: 0.08 }); S.lathe([x, y0, z], 0.38, [1.6 * r, 1.24 * r], ST, { res: 0.08 });
  ctx.moss.push([x + 0.6, y0 + h + 0.2, z], [x - 0.5, y0 + h + 0.1, z + 0.3]);
  return y0 + h + 0.4;
}

// Светящийся камень-реликвия с лампой
function glowStone(ctx, p, { size = [0.55, 0.85, 0.55], light = 11, power = 1.1 } = {}) {
  const { S, R } = ctx;
  S.ball(p, size, { r: R.light, em: true }, { res: 0.05 });
  S.lights.push({ p: [p[0], p[1] + 0.3, p[2] + 0.9], r: light, s: power, sh: true });
}

module.exports = { stoneMat, steppedDais, postRing, twistedColumn, glowStone };
