import { dockLightUniform, sunShaftOpacity } from "./dock-light.js";
/* Paints a baked scene with WebGPU as pixel art: a coarse grid of art pixels, each one of the scene's palette colours, with every
   splat posed in the vertex shader by the cloth, its part's matrix and its kind of motion. Each frame lays the solid splats (depth-tested),
   their crisp edges and then the blended splats far to near (order.js) onto the grid, and finishes it with glass, contact shade,
   outline, dither and the nearest palette colour. The finished picture goes onto the canvas, each art pixel a square of pixels. */
import { prepareShader } from '@vgpu/wgsl/prepare';
import { draw, effect, storage, target } from 'vgpu';

import { gridFor, viewFrom } from './camera.js';
import { frameAt } from './motion.js';
import { createOrder as originalOrder } from './order.js';
import { makeRigidOrder } from './rigid-order.mjs';
import { restCentre } from './scene.js';
const createOrder=scene=>makeRigidOrder(scene,restCentre,frameAt,originalOrder,NO_DEPTH);
import { GLASS, NO_DEPTH, NO_FOG } from './scene.js';

const float = x => `${x}f`;
const frac = x => x - Math.floor(x);

// the scene's own numbers, as constants of every shader that reads it
const sceneWgsl = ({ header: h, at }) => /* wgsl */ `
const PALETTE = ${at.palette}u;
const STYLE_DENSITY = ${at.styleDensity}u;
const STYLE_CODE = ${at.styleCode}u;
const STYLE_PART = ${at.stylePart}u;
const MOTION_RANGE = ${at.motionRange}u;
const MOTION_EXTRA = ${at.motionExtra}u;
const CHUNK_BOUNDS = ${at.chunkBounds}u;
const POSITION = ${at.position}u;
const ROTATION = ${at.rotation}u;
const SCALE = ${at.scale}u;
const COLOUR = ${at.colour}u;
const STYLE = ${at.style}u;
const WIDE_STYLE = ${h.version === 2};
const CYCLES = ${at.cycles}u;
const PHASE = ${at.phase}u;
const MOTION = ${at.motion}u;
const TRACK = ${at.track}u;
const CLOTH_POSITION = ${at.clothPosition}u;
const CLOTH_NORMAL = ${at.clothNormal}u;
const CLOTH_COLOUR = ${at.clothColour}u;

const MOVING = ${h.moving}u;
const PARTS = ${h.parts}u;
const CLOTH = ${h.cloth}u;
const CLOTH_FIRST = ${h.clothFirst}u;
const CHUNK = ${h.chunkSize}u;
const COLOURS = ${h.colours}u;
const FOG_INDEX = ${h.fogIndex}u;
const OUTLINE_INDEX = ${h.outlineIndex}u;
const BACKDROP_INDEX = ${h.backdropIndex}u;

const LOG_SCALE_MIN = ${float(h.logScaleMin)};
const LOG_SCALE_SPAN = ${float(h.logScaleMax - h.logScaleMin)};
const CLOTH_MIN = vec3f(${h.clothMin.map(float).join(', ')});
const CLOTH_SPAN = vec3f(${h.clothMax.map((v, k) => float(v - h.clothMin[k])).join(', ')});
const CLOTH_RADIUS = ${float(h.clothRadius)};
const CLOTH_THICKNESS = ${float(h.clothThickness)};
const RADIUS = ${float(h.radius)};
// fog only where it has some strength and starts before the back of the scene, as the toolkit draws it (a smoothstep from 1 to 1
// would not compile)
const FOG_START = ${float(h.fogMax > 0 && h.fogStart < 1 ? h.fogStart : 0)};
const FOG_MAX = ${float(h.fogMax > 0 && h.fogStart < 1 ? h.fogMax : 0)};
const OUTLINE_EDGE = ${float(h.outlineEdge)};
const SHADE_STRENGTH = ${float(h.shadeStrength)};
const SHADE_RANGE = ${float(h.shadeRange)};
const DITHER = ${float(h.dither)};
const GLASS_BEND = ${float(h.glassBend)};
// how far into a loop the clock is when the loop starts (the bake starts it a whole number of loops in, after a warm-up), for a
// motion of one cycle a loop and for sway's slower second swing
const START_TURNS = ${float(frac(h.clockStart / h.loop))};
const SWAY_START_TURNS = ${float(frac((1.3 * h.clockStart) / h.loop))};

const NO_DEPTH = ${NO_DEPTH}u;
const NO_FOG = ${NO_FOG}u;
const GLASS = ${GLASS}u;

@group(0) @binding(1) var<storage, read> words: array<u32>;

// the k-th byte, 16-bit number, signed byte and 32-bit float of a block
fn u8At(block: u32, k: u32) -> u32 {
  return (words[block + (k >> 2u)] >> ((k & 3u) * 8u)) & 255u;
}
fn u16At(block: u32, k: u32) -> u32 {
  return (words[block + (k >> 1u)] >> ((k & 1u) * 16u)) & 65535u;
}
fn i8At(block: u32, k: u32) -> i32 {
  return (i32(u8At(block, k)) << 24u) >> 24u;
}
fn f32At(block: u32, k: u32) -> f32 {
  return bitcast<f32>(words[block + k]);
}

fn paletteColour(index: u32) -> vec3f {
  let value = words[PALETTE + index];
  return vec3f(f32((value >> 16u) & 255u), f32((value >> 8u) & 255u), f32(value & 255u)) / 255.0;
}
`;

const SPLATS_WGSL = /* wgsl */ `
struct View {
  // the camera's right axis and its focal length in art pixels; its up axis and the nearest a splat may be; its back axis and one
  // over the farthest a splat can be; the eye and its distance from the target
  right: vec4f,
  up: vec4f,
  back: vec4f,
  eye: vec4f,
  // the grid's columns and rows, and how far off the middle a splat's slope is taken
  grid: vec4f,
  // the time into the loop over the loop, and the stored frame shown
  clock: vec4f,
  sunShaftOpacity: f32,
}

@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(2) var<storage, read> ids: array<u32>;

const TAU = 6.283185307179586;
const FLICKER = 1u;
const FALL = 2u;
const RISE = 3u;
const BLINK = 4u;
const ORBIT = 5u;
const BOB = 6u;
const PULSE = 7u;
const SWAY = 11u;

// a splat drawn nowhere: its corners all outside what the graphics card draws
const NOWHERE = vec4f(2.0, 2.0, 2.0, 1.0);

struct Dab {
  @builtin(position) position: vec4f,
  // its centre on the grid, in art pixels from the bottom left, and its density
  @location(0) @interpolate(flat) centre: vec3f,
  // its footprint on the grid: the covariance a, b, c
  @location(1) @interpolate(flat) shape: vec3f,
  // its colour, and its depth from the front of the scene (0) to the back (1)
  @location(2) @interpolate(flat) colour: vec4f,
  @location(3) @interpolate(flat) code: u32,
}

fn restCentre(n: u32) -> vec3f {
  let box = CHUNK_BOUNDS + (n / CHUNK) * 6u;
  let lo = vec3f(bitcast<f32>(words[box]), bitcast<f32>(words[box + 1u]), bitcast<f32>(words[box + 2u]));
  let hi = vec3f(bitcast<f32>(words[box + 3u]), bitcast<f32>(words[box + 4u]), bitcast<f32>(words[box + 5u]));
  let at = vec3f(f32(u16At(POSITION, 3u * n)), f32(u16At(POSITION, 3u * n + 1u)), f32(u16At(POSITION, 3u * n + 2u)));
  return lo + (hi - lo) * at / 65535.0;
}

fn restShape(n: u32) -> mat3x3f {
  let packed = words[ROTATION + n];
  let left = packed >> 30u;
  var q = vec4f(0.0);
  var kept = 0u;
  for (var place = 0u; place < 4u; place++) {
    if (place == left) {
      continue;
    }
    let v = f32((packed >> (20u - 10u * kept)) & 1023u);
    q[place] = (2.0 * v / 1023.0 - 1.0) * 0.7071067811865476;
    kept++;
  }
  q[left] = sqrt(max(0.0, 1.0 - dot(q, q)));
  let x = q.x;
  let y = q.y;
  let z = q.z;
  let w = q.w;
  let turn = mat3x3f(
    vec3f(1.0 - 2.0 * (y * y + z * z), 2.0 * (x * y + z * w), 2.0 * (x * z - y * w)),
    vec3f(2.0 * (x * y - z * w), 1.0 - 2.0 * (x * x + z * z), 2.0 * (y * z + x * w)),
    vec3f(2.0 * (x * z + y * w), 2.0 * (y * z - x * w), 1.0 - 2.0 * (x * x + y * y)),
  );
  let size = exp(LOG_SCALE_MIN + LOG_SCALE_SPAN * vec3f(
    f32(u16At(SCALE, 3u * n)), f32(u16At(SCALE, 3u * n + 1u)), f32(u16At(SCALE, 3u * n + 2u))) / 65535.0);
  let m = mat3x3f(turn[0] * size.x, turn[1] * size.y, turn[2] * size.z);
  return m * transpose(m);
}

// cloth entry k (a dab at one stored frame): its centre, and its disc, round across and thin along the way it faces
fn clothCentre(k: u32) -> vec3f {
  let at = vec3f(f32(u16At(CLOTH_POSITION, 3u * k)), f32(u16At(CLOTH_POSITION, 3u * k + 1u)), f32(u16At(CLOTH_POSITION, 3u * k + 2u)));
  return CLOTH_MIN + CLOTH_SPAN * at / 65535.0;
}
fn clothShape(k: u32) -> mat3x3f {
  var u = 2.0 * f32(u8At(CLOTH_NORMAL, 2u * k)) / 255.0 - 1.0;
  var v = 2.0 * f32(u8At(CLOTH_NORMAL, 2u * k + 1u)) / 255.0 - 1.0;
  let z = 1.0 - abs(u) - abs(v);
  if (z < 0.0) {
    let folded = vec2f((1.0 - abs(v)) * select(-1.0, 1.0, u >= 0.0), (1.0 - abs(u)) * select(-1.0, 1.0, v >= 0.0));
    u = folded.x;
    v = folded.y;
  }
  let facing = normalize(vec3f(u, v, z));
  let r2 = CLOTH_RADIUS * CLOTH_RADIUS;
  return mat3x3f(vec3f(r2, 0.0, 0.0), vec3f(0.0, r2, 0.0), vec3f(0.0, 0.0, r2))
    + (CLOTH_THICKNESS * CLOTH_THICKNESS - r2) * mat3x3f(facing * facing.x, facing * facing.y, facing * facing.z);
}

// how many cycles into a motion of this many cycles a loop the clock is, apart from whole cycles
fn turns(cycles: f32, start: f32, rate: f32) -> f32 {
  return fract(cycles * start + cycles * rate * view.clock.x);
}

@vertex fn vs_main(@builtin(vertex_index) corner: u32, @builtin(instance_index) instance: u32) -> Dab {
  var out: Dab;
  out.position = NOWHERE;
  let n = ids[instance];
  var style: u32;
  if (WIDE_STYLE) { style = u16At(STYLE, n); }
  else { style = u8At(STYLE, n); }
  let code = u8At(STYLE_CODE, style);
  let frame = u32(view.clock.y);
  var alpha = f32At(STYLE_DENSITY, style);
  if ((code & 128u) != 0u) {
    alpha *= view.sunShaftOpacity;
    if (alpha <= 0.0) { return out; }
  }

  // at rest, or where the cloth is this frame
  var p = restCentre(n);
  var sigma = restShape(n);
  var colourIndex = u8At(COLOUR, n);
  if (n >= CLOTH_FIRST && n < CLOTH_FIRST + CLOTH) {
    let k = frame * CLOTH + (n - CLOTH_FIRST);
    p = clothCentre(k);
    sigma = clothShape(k);
    colourIndex = u8At(CLOTH_COLOUR, k);
  }

  // carried by its part
  let track = TRACK + (frame * PARTS + u8At(STYLE_PART, style)) * 12u;
  let nextTrack = TRACK + (u32(view.clock.w) * PARTS + u8At(STYLE_PART, style)) * 12u;
  let moved = vec3f(f32At(track,9u)-f32At(nextTrack,9u), f32At(track,10u)-f32At(nextTrack,10u), f32At(track,11u)-f32At(nextTrack,11u));
  let blend = select(view.clock.z,0.0,dot(moved,moved)>324.0);
  let carry = transpose(mat3x3f(
    vec3f(mix(f32At(track, 0u),f32At(nextTrack,0u),blend), mix(f32At(track, 1u),f32At(nextTrack,1u),blend), mix(f32At(track, 2u),f32At(nextTrack,2u),blend)),
    vec3f(mix(f32At(track, 3u),f32At(nextTrack,3u),blend), mix(f32At(track, 4u),f32At(nextTrack,4u),blend), mix(f32At(track, 5u),f32At(nextTrack,5u),blend)),
    vec3f(mix(f32At(track, 6u),f32At(nextTrack,6u),blend), mix(f32At(track, 7u),f32At(nextTrack,7u),blend), mix(f32At(track, 8u),f32At(nextTrack,8u),blend)),
  ));
  p = carry * p + vec3f(mix(f32At(track, 9u),f32At(nextTrack,9u),blend), mix(f32At(track, 10u),f32At(nextTrack,10u),blend), mix(f32At(track, 11u),f32At(nextTrack,11u),blend));
  sigma = carry * sigma * transpose(carry);

  // moved by its kind; every kind makes a whole number of cycles a loop
  let kind = select(0u, code & 15u, n < MOVING);
  var grow = 1.0;
  var glow = 0.0;
  if (kind != 0u) {
    let m = u8At(MOTION, n);
    let range = f32At(MOTION_RANGE, m);
    let extra = f32At(MOTION_EXTRA, m);
    let cycles = f32(i8At(CYCLES, n));
    let phase = f32(u16At(PHASE, n)) / 65536.0;
    let into = turns(cycles, START_TURNS, 1.0);
    let angle = TAU * (into + phase);
    switch kind {
      case FLICKER: {
        alpha *= 0.62 + 0.38 * sin(angle);
      }
      case FALL: {
        let u = fract(into + phase);
        p.y -= u * range;
        alpha *= 1.0 - u * u;
        grow = 1.0 + u * extra;
      }
      case RISE: {
        let u = fract(into + phase);
        p += vec3f(0.25 * u * sin(7.0 * u + 50.0 * phase), u * range, 0.0);
        alpha *= (1.0 - u) * smoothstep(0.0, 0.1, u);
        grow = 0.6 + u * extra;
      }
      case BLINK: {
        glow = 0.3 * smoothstep(0.75, 1.0, sin(angle));
      }
      case ORBIT: {
        let turn = TAU * into;
        p = vec3f(p.x * cos(turn) + p.z * sin(turn), p.y, p.z * cos(turn) - p.x * sin(turn));
      }
      case BOB: {
        p.y += range * sin(angle);
      }
      case PULSE: {
        alpha *= 0.82 + 0.18 * sin(angle);
      }
      case SWAY: {
        let before = p;
        p.x += range * sin(angle + 1.3 * before.y + 0.9 * before.z);
        p.y += 0.6 * range * sin(TAU * (turns(cycles, SWAY_START_TURNS, 1.3) + phase) + 1.1 * before.x);
      }
      default: {}
    }
  }
  if (alpha <= 0.0) {
    return out;
  }

  // seen by the camera
  let seen = p - view.eye.xyz;
  let c = vec3f(dot(view.right.xyz, seen), dot(view.up.xyz, seen), dot(view.back.xyz, seen));
  if (c.z > -view.up.w) {
    return out;
  }
  let focal = view.right.w;
  let iota = -1.0 / c.z;
  var centre = view.grid.xy * 0.5 + focal * c.xy * iota;
  if (kind == FLICKER) {
    centre = floor(centre) + 0.5;
  }
  let slope = clamp(c.xy * iota, -view.grid.zw, view.grid.zw);
  let across = focal * iota * (view.right.xyz + slope.x * view.back.xyz);
  let upward = focal * iota * (view.up.xyz + slope.y * view.back.xyz);
  let s = sigma * (grow * grow);
  let shape = vec3f(dot(across, s * across) + 0.15, dot(across, s * upward), dot(upward, s * upward) + 0.15);
  if (shape.x * shape.z - shape.y * shape.y <= 0.0) {
    return out;
  }
  let reach = min(3.0 * sqrt(shape.xz), vec2f(2048.0));
  var corners = array<vec2f, 4>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, 1.0));
  let at = centre + corners[corner] * reach;

  // its colour, its depth and the haze
  let depth = clamp((-c.z - (view.eye.w - RADIUS)) / (2.0 * RADIUS), 0.0, 1.0);
  var colour = paletteColour(colourIndex) + glow;
  if ((code & NO_FOG) == 0u) {
    colour = mix(colour, paletteColour(FOG_INDEX), smoothstep(FOG_START, 1.0, depth) * FOG_MAX);
  }

  out.position = vec4f(at / view.grid.xy * 2.0 - 1.0, -c.z * view.back.w, 1.0);
  out.centre = vec3f(centre, alpha);
  out.shape = shape;
  out.colour = vec4f(min(colour, vec3f(1.0)), depth);
  out.code = code;
  return out;
}

// a splat's cover of this art pixel: crisp for a solid splat, soft for the rest
fn weight(dab: Dab) -> f32 {
  let d = vec2f(dab.position.x, view.grid.y - dab.position.y) - dab.centre.xy;
  let s = dab.shape;
  let power = -(s.z * d.x * d.x - 2.0 * s.y * d.x * d.y + s.x * d.y * d.y) / (2.0 * (s.x * s.z - s.y * s.y));
  if (power < -4.5) {
    return 0.0;
  }
  return dab.centre.z * exp(power);
}

fn cover(dab: Dab, w: f32) -> f32 {
  if (dab.centre.z >= 1.0) {
    return 0.99 * smoothstep(0.38, 0.62, w);
  }
  return min(0.99, w);
}

// colour and depth are kept less a half, where a 16-bit float holds them most finely
struct Layers {
  @location(0) colour: vec4f,
  @location(1) depth: vec4f,
  @location(2) glass: vec4f,
}

@fragment fn fs_solid(dab: Dab) -> Layers {
  if (weight(dab) < 0.62) {
    discard;
  }
  return Layers(vec4f(dab.colour.rgb - 0.5, 1.0), vec4f(dab.colour.a - 0.5, 1.0, 0.0, 1.0), vec4f(0.0));
}

@fragment fn fs_edge(dab: Dab) -> Layers {
  let w = weight(dab);
  if (w >= 0.62 || w <= 0.38) {
    discard;
  }
  return over(dab, cover(dab, w));
}

@fragment fn fs_sorted(dab: Dab) -> Layers {
  return over(dab, cover(dab, weight(dab)));
}

fn over(dab: Dab, a: f32) -> Layers {
  if (a < 0.004) {
    discard;
  }
  let solid = dab.centre.z >= 1.0 && (dab.code & NO_DEPTH) == 0u;
  let glass = !solid && (dab.code & GLASS) != 0u;
  var out = Layers(vec4f(a * (dab.colour.rgb - 0.5), a), vec4f(0.0), vec4f(0.0));
  if (solid) {
    out.depth = vec4f(a * (dab.colour.a - 0.5), a, 0.0, a);
    out.glass = vec4f(0.0, 0.0, 0.0, a);
  } else if (glass) {
    out.glass = vec4f(0.5 * a, 0.0, 0.0, 0.0);
  }
  return out;
}
`;

const FINISH_WGSL = /* wgsl */ `
@group(0) @binding(2) var colourLayer: texture_2d<f32>;
@group(0) @binding(3) var depthLayer: texture_2d<f32>;
@group(0) @binding(4) var glassLayer: texture_2d<f32>;


struct DockLight {
  eye: vec4f,
  right: vec4f,
  up: vec4f,
  back: vec4f,
  frame: vec4f,
  grade: vec4f,
  state: vec4f,
}
@group(0) @binding(5) var<uniform> dockLight: DockLight;
const LAMPS = array<vec4f, 26>(vec4f(-8.7250, 1.87, 31.3100, 24.0),
vec4f(-13.3700, 1.87, 31.5800, 30.0),
vec4f(-3.3900, 1.87, 38.6900, 40.0),
vec4f(3.0800, 1.87, 38.6900, 60.0),
vec4f(9.5500, 1.87, 38.6900, 20.0),
vec4f(16.2000, 1.87, 38.6900, 24.0),
vec4f(27.8500, 1.87, 38.9500, 30.0),
vec4f(-13.3600, 1.87, 38.0600, 40.0),
vec4f(-13.3600, 1.87, 44.9600, 60.0),
vec4f(-13.3600, 1.87, 51.8600, 20.0),
vec4f(-13.3600, 1.87, 58.7600, 24.0),
vec4f(-13.3600, 1.87, 65.6600, 30.0),
vec4f(-13.3600, 1.87, 72.5600, 40.0),
vec4f(-13.3600, 1.87, 79.4600, 60.0),
vec4f(27.8600, 1.87, 45.6500, 20.0),
vec4f(27.8600, 1.87, 52.5500, 24.0),
vec4f(27.8600, 1.87, 59.4500, 30.0),
vec4f(27.8600, 1.87, 66.3500, 40.0),
vec4f(27.8600, 1.87, 73.2500, 60.0),
vec4f(27.8600, 1.87, 80.1500, 20.0),
vec4f(-13.1500, 1.87, 87.2800, 24.0),
vec4f(-6.0000, 1.87, 87.2800, 30.0),
vec4f(1.1500, 1.87, 87.2800, 40.0),
vec4f(8.3000, 1.87, 87.2800, 60.0),
vec4f(15.4500, 1.87, 87.2800, 20.0),
vec4f(22.6000, 1.87, 87.2800, 24.0));

fn meteor(p: vec2f, time: f32, start: f32, a: vec2f, b: vec2f) -> vec3f {
  let phase = (time-start)/0.62;
  if (phase < 0.0 || phase > 1.0) {
    return vec3f(0.0);
  }
  let head = mix(a,b,min(1.0,phase/0.76));
  let axis = normalize(b-a);
  let tail = clamp(-dot(p-head,axis),0.0,0.115);
  let alpha = smoothstep(0.0,0.11,phase)*(1.0-smoothstep(0.72,1.0,phase));
  let taper = (1.0-tail/0.115);
  let gap = length(p-head+axis*tail);
  let streak = taper*taper*(1.0-smoothstep(0.0007,0.0023,gap))*step(0.0,-dot(p-head,axis));
  let core = 1.0-smoothstep(0.0016,0.0042,length(p-head));
  return alpha*(vec3f(0.59,0.76,0.91)*streak*0.76+vec3f(1.0,0.96,0.83)*core*0.94);
}

fn nightSky(rgb: vec3f, ray: vec3f, illumination: f32) -> vec3f {
  let sky = normalize(ray);
  let facing = max(0.1,dot(sky,vec3f(-0.7663829,-0.0549723,-0.6400276)));
  let p = vec2f(dot(sky,vec3f(0.6409969,0.0000000,-0.7675435)),dot(sky,vec3f(-0.0421936,0.9984879,-0.0352371))) / facing;
  let darkness = smoothstep(0.73,0.995,illumination);
  if (darkness < 0.001 || p.y < 0.074) {
    return vec3f(0.0);
  }
  let clear = 1.0 - smoothstep(0.29,0.49,dot(rgb,vec3f(0.299,0.587,0.114)));
  let moon = p-vec2f(0.184,0.222);
  let disc = 1.0-smoothstep(0.018,0.021,length(moon));
  let shadow = smoothstep(0.016,0.020,length(moon-vec2f(0.008,0.005)));
  let light = disc*shadow*0.79 + 0.071*(1.0-smoothstep(0.017,0.055,length(moon)));
  let lattice = p*43.0;
  let cell = floor(lattice);
  let hash = fract(sin(dot(cell,vec2f(127.1,311.7)))*43758.5453);
  let second = fract(sin(dot(cell,vec2f(269.5,183.3)))*23511.6381);
  let point = fract(lattice)-vec2f(0.17+second*0.66,0.18+fract(second*37.8)*0.64);
  let t = dockLight.frame.z;
  let angle = 6.2831853*t/dockLight.state.w;
  let envelope = 0.5+0.32*sin(angle*(9.0+floor(second*12.0))+second*62.0)
    +0.18*cos(angle*(22.0+floor(second*17.0))+second*173.0);
  let twinkle = floor(smoothstep(0.14,0.89,envelope)*4.0+0.22)/4.0;
  let stars = step(0.975,hash)*(1.0-smoothstep(.026,.125,length(point)))*twinkle*(.50+.24*second);
  let trails = meteor(p,t,127.70,vec2f(-.405,.290),vec2f(-.165,.179))
    +meteor(p,t,138.84,vec2f(.399,.265),vec2f(.203,.129));
  return darkness*clear*(vec3f(1.0,.93,.77)*light+vec3f(.76,.83,1.0)*stars+trails);
}

fn lightScene(rgb: vec3f, pixel: vec2f, depth: f32) -> vec3f {
  let luminance = dot(rgb, vec3f(0.299, 0.587, 0.114));
  var result = mix(vec3f(luminance), rgb, dockLight.grade.w) * dockLight.grade.rgb;
  result += dockLight.state.x * vec3f(0.60, 0.74, 1.0);
  var bulbDip = 0.0;
  let toPixel = (pixel - dockLight.frame.xy * 0.5) / dockLight.right.w;
  let ray = -dockLight.back.xyz + toPixel.x * dockLight.right.xyz - toPixel.y * dockLight.up.xyz;

  // Recover the hit surface in scene coordinates so the pools track the decking
  // even when the camera moves and the railing occludes a lamp.
  if (depth < 0.999) {
    let point = dockLight.eye.xyz + ray * (dockLight.eye.w - RADIUS + depth * (2.0 * RADIUS));
    var pool = 0.0;
    var mantle = 0.0;
    if (point.y > -2.5 && point.y < 5.8 && point.z > 25.0) {
      for (var i=0u; i<26u; i++) {
        let lamp = LAMPS[i];
        let delta = point - lamp.xyz;
        let distance2 = dot(delta, delta);
        let range = max(0.0, 1.0 - distance2 / 22.0);
        if (range > 0.0) {
          let time = dockLight.frame.z * 120.0 / dockLight.state.w + f32(i) * 6.1;
          let clock = time - floor(time / lamp.w) * lamp.w;
          let blink = (clock > 7.3 && clock < 7.51) || (clock > 7.64 && clock < 7.75);
          let flame = select(0.92 + 0.08 * sin(6.2831853 * (dockLight.frame.z * 78.0 / dockLight.state.w + f32(i) * 0.37)), 0.42, blink);
          pool += flame * range * range;
          let glass = max(0.0, 1.0 - distance2 / 0.48);
          mantle = max(mantle, glass * flame * smoothstep(0.56, 0.83, rgb.r));
          if (blink) {
            bulbDip = max(bulbDip,glass);
          }
        }
      }
    }
    result += min(pool, 1.3) * dockLight.state.y *
      (vec3f(0.31, 0.16, 0.049) + rgb * vec3f(0.26, 0.15, 0.05));
    result = mix(result, vec3f(1.0, 0.83, 0.48), mantle * 0.88);
  }

  // Green emission remains legible independently of the ambient blue night.
  let green = smoothstep(0.15, 0.26, rgb.g-rgb.r) * smoothstep(0.11, 0.18, rgb.g-rgb.b);
  let lightGlass = 1.0 - smoothstep(0.028, 0.115, min(distance(rgb, paletteColour(51u)), distance(rgb, paletteColour(52u))));
  result = mix(result, rgb * 0.92, lightGlass * dockLight.state.y * 0.64);
  let water = 1.0 - smoothstep(0.018, 0.055, distance(rgb, paletteColour(22u)));
  if (depth >= 0.999 && pixel.y > dockLight.frame.y * 0.55) {
    let ripple = sin(pixel.x * 0.098 + pixel.y * 0.19 - dockLight.frame.z * 50.265482 / dockLight.state.w);
    result += vec3f(0.020, 0.024, 0.025) * water * max(0.0, ripple) * (1.0 - dockLight.state.y);
  }
  if (depth >= 0.999 && dockLight.state.z > 0.001) {
    let daylightSky = array<vec3f,9>(
      vec3f(0.31,0.42,0.56), vec3f(0.37,0.49,0.61), vec3f(0.42,0.55,0.67),
      vec3f(0.48,0.61,0.72), vec3f(0.56,0.66,0.74), vec3f(0.68,0.73,0.78),
      vec3f(0.82,0.82,0.80), vec3f(0.94,0.88,0.78), vec3f(1.00,0.94,0.84));
    var skyMatch = false;
    for (var i=0u; i<9u; i++) {
      if (distance(rgb, paletteColour(i))<0.011) {
        let height = pixel.y/dockLight.frame.y;
        result=mix(result, daylightSky[i], dockLight.state.z * (1.0-smoothstep(.49,.71,height)));
        skyMatch = true;
        break;
      }
    }
    if (!skyMatch) {
      let cool = vec3f(luminance*0.91+0.058, luminance*0.95+0.092, luminance*0.95+0.14);
      let skyHeight = 1.0 - smoothstep(0.38,0.62,pixel.y/dockLight.frame.y);
      result = mix(result, cool, dockLight.state.z * skyHeight * 0.88);
    }
  }
  if (depth >= 0.999) {
    result += nightSky(rgb,ray,dockLight.state.y);
  }
  result *= 1.0 - bulbDip * lightGlass * 0.39;
  return clamp(mix(result, rgb, green * 0.78), vec3f(0.0), vec3f(1.0));
}

// art pixel (x, y), counted from the bottom left, as a texel; reads off the grid take the nearest edge
fn texel(x: i32, y: i32) -> vec2i {
  let size = vec2i(textureDimensions(colourLayer));
  return vec2i(clamp(x, 0, size.x - 1), size.y - 1 - clamp(y, 0, size.y - 1));
}

// the layers laid over the backdrop: depth 1 and no glass where nothing covers
fn colourAt(x: i32, y: i32) -> vec3f {
  let c = textureLoad(colourLayer, texel(x, y), 0);
  return c.rgb + 0.5 * c.a + (1.0 - c.a) * paletteColour(BACKDROP_INDEX);
}
fn depthAt(x: i32, y: i32) -> f32 {
  let d = textureLoad(depthLayer, texel(x, y), 0);
  return d.r + 0.5 * d.g + (1.0 - d.g);
}
fn glassAt(x: i32, y: i32) -> f32 {
  return textureLoad(glassLayer, texel(x, y), 0).r;
}

// the nearest palette colour, by 0.3 red, 0.55 green and 0.15 blue; the first of a tie
fn nearest(c: vec3f) -> vec3f {
  var best = vec3f(0.0);
  var bestGap = 1e9;
  for (var i = 0u; i < COLOURS; i++) {
    let candidate = paletteColour(i);
    let d = candidate - c;
    let gap = dot(vec3f(0.3, 0.55, 0.15), d * d);
    if (gap < bestGap) {
      best = candidate;
      bestGap = gap;
    }
  }
  return best;
}

@fragment fn fs_main(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let x = i32(at.x);
  let y = i32(textureDimensions(colourLayer).y) - 1 - i32(at.y);

  var colour = colourAt(x, y);
  let gx = glassAt(x + 1, y) - glassAt(x - 1, y);
  let gy = glassAt(x, y + 1) - glassAt(x, y - 1);
  if (glassAt(x, y) + abs(gx) + abs(gy) > 0.0) {
    colour = colourAt(x + i32(floor(GLASS_BEND * gx + 0.5)), y + i32(floor(GLASS_BEND * gy + 0.5)));
  }

  let depth = depthAt(x, y);
  var around = array<vec2i, 8>(
    vec2i(2, 0), vec2i(-2, 0), vec2i(0, 2), vec2i(0, -2), vec2i(1, 1), vec2i(1, -1), vec2i(-1, 1), vec2i(-1, -1));
  var shut = 0.0;
  for (var i = 0u; i < 8u; i++) {
    let gap = (depth - depthAt(x + around[i].x, y + around[i].y)) / (SHADE_RANGE / (2.0 * RADIUS));
    if (gap > 0.08 && gap < 3.0) {
      shut += min(1.0, gap);
    }
  }
  colour *= 1.0 - SHADE_STRENGTH * min(1.0, shut / 4.0);

  let step = max(2.0 * depth - depthAt(x - 1, y) - depthAt(x + 1, y), 2.0 * depth - depthAt(x, y - 1) - depthAt(x, y + 1));
  if (OUTLINE_EDGE > 0.0 && step > OUTLINE_EDGE / (2.0 * RADIUS)) {
    return vec4f(paletteColour(OUTLINE_INDEX), 1.0);
  }

  var bayer = array<f32, 16>(0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  let b = bayer[u32(y & 3) * 4u + u32(x & 3)];
  let art = nearest(clamp(colour + ((b + 0.5) / 16.0 - 0.5) * 0.105 * DITHER, vec3f(0.0), vec3f(1.0)));
  return vec4f(lightScene(art, at.xy, depth), 1.0);
}
`;

const PRESENT_WGSL = /* wgsl */ `
struct Present {
  // screen pixels to a side of an art pixel (the last three are padding)
  scale: vec4f,
}

@group(0) @binding(0) var<uniform> present: Present;
@group(0) @binding(1) var picture: texture_2d<f32>;

@fragment fn fs_main(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let size = vec2i(textureDimensions(picture));
  return vec4f(textureLoad(picture, clamp(vec2i(floor(at.xy / present.scale.x)), vec2i(0), size - 1), 0).rgb, 1.0);
}
`;

/* A painter for one scene: resize(width, height) fits the grid to a stage of that many screen pixels and returns it; encode(f,
   { yaw, pitch, seconds }, stage) draws one moment into the picture and, when a stage is given, onto it; compile(stage) prepares every
   pipeline before the first frame; picture is the art-pixel picture, each pixel one palette colour, to read back for a GIF or a proof. */
export function createPainter(gpu, scene) {
  const { header } = scene;
  let grid = gridFor(header, 3, 2);
  const layers = target(gpu, {
      size: [grid.columns, grid.rows],
      colors: [{ format: 'rgba16float' }, { format: 'rg16float' }, { format: 'r8unorm' }],
      depth: 'depth32float',
      label: 'splats.layers'
    }),
    picture = target(gpu, { size: [grid.columns, grid.rows], format: 'rgba8unorm', label: 'splats.picture' }),
    words = storage(gpu, scene.words.byteLength, 'read'),
    order = createOrder(scene),
    solidIds = storage(gpu, Math.max(4, order.solid.byteLength), 'read'),
    sortedIds = storage(gpu, Math.max(4, (header.splats - order.solid.length) * 4), 'read');
  words.write(scene.words);
  solidIds.write(order.solid);

  // how far from the world's middle any splat or cloth dab reaches, so the depth test can take each depth as a fraction of the farthest
  // a splat can be from the eye, with room for the moving parts
  const extent =
    Math.sqrt(3) * [...header.clothMin, ...header.clothMax, ...scene.blocks.chunkBounds].reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  const viewOf = ({ right, up, back, eye, distance }, seconds) => {
    const limit = 1.3 / (2 * grid.focal);
    return {
      right: [...right, grid.focal],
      up: [...up, Math.max(0.4, 0.15 * distance)],
      back: [...back, 1 / (2 * (distance + Math.hypot(...header.camTarget) + extent))],
      eye: [...eye, distance],
      grid: [grid.columns, grid.rows, limit * grid.columns, limit * grid.rows],
      clock: [seconds / header.loop, frameAt(header, seconds), Math.max(0, Math.min(1, seconds * (header.frames / header.loop) - frameAt(header, seconds))), (frameAt(header, seconds) + 1) % header.frames],
      sunShaftOpacity: sunShaftOpacity(seconds)
    };
  };
  const first = viewOf(viewFrom(header, header.camYaw, header.camPitch, grid.zoom), 0),
    shader = prepareShader(sceneWgsl(scene) + SPLATS_WGSL, 'splats.wgsl'),
    splats = { shader, geometry: { topology: 'triangle-strip' }, vertices: 4, label: 'splats.splats' },
    solid = draw(gpu, {
      ...splats,
      instances: order.solid.length,
      depth: { write: true, compare: 'less-equal' },
      entry: { vertex: 'vs_main', fragment: 'fs_solid' },
      set: { view: first, words, ids: solidIds }
    }),
    edges = draw(gpu, {
      ...splats,
      instances: order.solid.length,
      blend: 'premultiplied',
      depth: { write: false, compare: 'less' },
      entry: { vertex: 'vs_main', fragment: 'fs_edge' },
      set: { view: first, words, ids: solidIds }
    }),
    blended = draw(gpu, {
      ...splats,
      blend: 'premultiplied',
      depth: { write: false, compare: 'less' },
      entry: { vertex: 'vs_main', fragment: 'fs_sorted' },
      set: { view: first, words, ids: sortedIds }
    }),
    finish = effect(gpu, prepareShader(sceneWgsl(scene) + FINISH_WGSL, 'splats_finish.wgsl'), { label: 'splats.finish' }),
    show = effect(gpu, prepareShader(PRESENT_WGSL, 'splats_present.wgsl'), { label: 'splats.present' });
  const bind = () => {
    finish.set({ dockLight: dockLightUniform(first, 0), words, colourLayer: layers.colors[0], depthLayer: layers.colors[1], glassLayer: layers.colors[2] });
    show.set({ present: { scale: [grid.scale, 0, 0, 0] }, picture: picture.color });
  };
  bind();

  return {
    resize(width, height) {
      const next = gridFor(header, width, height),
        same = next.columns === grid.columns && next.rows === grid.rows && next.scale === grid.scale;
      grid = next;
      if (!same) {
        layers.resize([grid.columns, grid.rows]);
        picture.resize([grid.columns, grid.rows]);
        bind();
      }
      return grid;
    },
    encode(f, { yaw, pitch, seconds }, stage) {
      const camera = viewFrom(header, yaw, pitch, grid.zoom),
        view = viewOf(camera, seconds),
        ids = order.farToNear(camera.back, seconds);
      sortedIds.write(ids);
      solid.set({ view });
      edges.set({ view });
      blended.set({ view });
      // (a scene may have no solid splats, or none to sort; WebGPU warns of a draw of nothing)
      f.pass({ target: layers, clear: [0, 0, 0, 0] }, pass => {
        if (order.solid.length) {
          pass.draw(solid);
          pass.draw(edges);
        }
        if (ids.length) pass.draw(blended, { instances: ids.length });
      });
      finish.set({ dockLight: dockLightUniform(view, seconds) });
      f.pass({ target: picture }, finish);
      if (stage) f.pass({ target: stage }, show);
    },
    async compile(stage) {
      await solid.compile(layers);
      await edges.compile(layers);
      await blended.compile(layers);
      await finish.compile(picture);
      if (stage) await show.compile(stage);
    },
    picture
  };
}
