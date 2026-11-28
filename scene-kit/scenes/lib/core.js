// Контекст сцены для библиотеки деталей. Детали не знают номеров цветов палитры — только роли.
// roles: каждая роль — массив номеров палитры (рампа от тёмного к светлому).
//   void: [0]                пустота, тень в дуплах и глазницах
//   bark, barkTop            кора: основная рампа и рампа «сверху» (g)
//   stone, stoneTop          камень
//   moss: [тёмный, светлый]  мох и папоротник
//   light: [слабый, средний, яркий]   свет: светлячки, рты-фонари, зрачки
//   mist: [один номер]       туман
function makeCtx(K, B, S, { roles, hf = () => 0 }) {
  const ctx = { K, B, S, R: roles, hf, moss: [], mouths: [], trees: [], crowSpots: [] };
  ctx.col = i => B.P[i];
  ctx.mat = (r, g, extra) => Object.assign({ r, g: g || r }, extra || {});
  return ctx;
}

const DEFAULT_ROLES = {
  void: [0], bark: [1, 1, 2], barkTop: [2, 2, 3, 3, 4, 5],
  stone: [1, 2, 3, 3], stoneTop: [2, 3, 4, 9],
  moss: [4, 5], light: [6, 7, 8], mist: [9]
};

// Палитры под роли (10 цветов, порядок ролей как в DEFAULT_ROLES)
const PALETTES = {
  hush: [0x05080c, 0x0a1620, 0x122a3a, 0x1e465a, 0x1e5a4a, 0x3f8c60, 0x98a62a, 0xe8e45c, 0xfdffc4, 0x6a8aa0],
  ember: [0x0c0606, 0x1e0e0c, 0x3a1a14, 0x5c2c1e, 0x5a3a1a, 0x8a5a24, 0xc0401a, 0xf08a2a, 0xffe08a, 0x6a4a44],
  frost: [0x070a12, 0x141c2e, 0x26344e, 0x3e5476, 0x4a6a8a, 0x8ab0c8, 0x6a8ae0, 0xa8d0ff, 0xf0f8ff, 0x9ab0c8]
};

module.exports = { makeCtx, DEFAULT_ROLES, PALETTES };
