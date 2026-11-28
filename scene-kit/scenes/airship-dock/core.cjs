const TAU = 2 * Math.PI;
const STORY_SECONDS = 120;
const DURATION = 150;
const DOCK_Z = 19;
const SUN_SHAFT_STYLE = 128;
const camera = { eye:[26.37,4.72,46.00], dist:38.4, yaw:.875, pitch:.055 };
const back=[Math.cos(camera.pitch)*Math.sin(camera.yaw),Math.sin(camera.pitch),
  Math.cos(camera.pitch)*Math.cos(camera.yaw)];
const right=[Math.cos(camera.yaw),0,-Math.sin(camera.yaw)];
const up=[-back[1]*Math.sin(camera.yaw),Math.cos(camera.pitch),-back[1]*Math.cos(camera.yaw)];
camera.target=camera.eye.map((x,i)=>x-camera.dist*back[i]);
const view = { eye:camera.eye, forward:back.map(x=>-x), right, up };
const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
const mix = (a, b, t) => a + (b - a) * t;
const phase = (t, a, b) => clamp((t - a) / (b - a));
const smooth = u => u * u * (3 - 2 * u);
const ease = (t, a, b) => smooth(phase(t, a, b));
const lerp = (a, b, u) => a.map((x, i) => mix(x, b[i], u));
const night = { nd: true, em: true };
const colors = [
  0x393852, 0x51445e, 0x6f5570, 0x946a83, 0xb77c8a, 0xd38c8b, 0xf2ab87, 0xffc28d, 0xffdca4,
  0x514961, 0x6a5774, 0x846582, 0xa28095, 0xbd96a1, 0xd9a9a6, 0xf4bea8, 0xffd2b1,
  0x49635c, 0x606e53, 0x79805b, 0x949164, 0xb19e71, 0x6b9ea8, 0xa5bbc0,
  0x2a2736, 0x3f3137, 0x534047, 0x725047, 0x98684f, 0xbb855e, 0xdca974,
  0x351f2a, 0x53252b, 0x763134, 0x994039, 0xb94f3b, 0xd36c4a, 0xe08e60,
  0x1f2c43, 0x2b4158, 0x3c586d, 0x586d7a, 0x8b817f, 0xb6a095, 0xd8bd9c, 0xf2d6ae, 0xffe5bc,
  0x6e3c38, 0xa95132, 0xde893f, 0xffb357, 0xffd77e, 0xffefb3, 0xef554b, 0x86d6a6,
  0x201f2c, 0x343347, 0x513445, 0x713b51, 0xa95364, 0x8a593c, 0xbe814b, 0xe2ad79, 0xf4c495,
];

function toolsFor(B, S, shift = p => p) {
  const material = (r, extra) => ({ r, ...extra });
  const lit = index => material([index], { em: true });
  const box = (p, h, m, tag, res = 0.095, extra = {}) =>
    S.box(shift(p), h, m, { res, tag, whole: true, ...extra });
  function beam(a, b, halfWidth, halfDepth, mat, tag, res = 0.10) {
    const delta = b.map((p, i) => p - a[i]);
    const line = B.norm(delta);
    const reference = Math.abs(line[2]) < 0.93 ? [0, 0, 1] : [0, 1, 0];
    const cross = (v, w) => [v[1]*w[2]-v[2]*w[1], v[2]*w[0]-v[0]*w[2], v[0]*w[1]-v[1]*w[0]];
    const normal = B.norm(cross(line, reference));
    return box(lerp(a, b, 0.5), [Math.hypot(...delta) / 2, halfWidth, halfDepth], mat,
      tag, res, { ax: [line, normal, cross(line, normal)] });
  }
  const globe = (p, r, m, tag, res = 0.075) => S.ball(shift(p), r, m, { tag, whole: true, res });
  return { material, lit, box, beam, globe };
}

module.exports = { TAU, STORY_SECONDS, DURATION, DOCK_Z, SUN_SHAFT_STYLE, camera, view, clamp, mix, phase, smooth, ease, lerp, colors, night, toolsFor };
