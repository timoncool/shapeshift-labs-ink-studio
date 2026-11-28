import dock from './dock.cjs';
import core from './core.cjs';
import dayCycle from './time-of-day.cjs';

const { lamps, lampHeight, lampPeriods } = dock;
const positions=lamps.map(([x,z],i)=>`vec4f(${x.toFixed(4)}, ${lampHeight}, ${(z+core.DOCK_Z).toFixed(4)}, ${lampPeriods[i%lampPeriods.length]}.0)`);
const vector=v=>`vec3f(${v.map(n=>n.toFixed(7)).join(',')})`;
const shader = `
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
const LAMPS = array<vec4f, ${lamps.length}>(${positions.join(',\n')});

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
  let facing = max(0.1,dot(sky,${vector(core.view.forward)}));
  let p = vec2f(dot(sky,${vector(core.view.right)}),dot(sky,${vector(core.view.up)})) / facing;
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
      for (var i=0u; i<${lamps.length}u; i++) {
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
`;

export function dockLightUniform(view, seconds) {
  const [r,g,b,saturation,lift,strength,sky]=dayCycle.daylight(seconds);
  return {
    eye:view.eye, right:view.right, up:view.up, back:view.back,
    frame:[view.grid[0],view.grid[1],seconds,0],
    grade:[r,g,b,saturation], state:[lift,strength,sky,core.DURATION],
  };
}

export function sunShaftOpacity(seconds) {
  const lampStrength=dayCycle.daylight(seconds)[5];
  return 1-ease(lampStrength,.31,.91);
}
const {ease}=core;

export function addDockLighting(source, uniformModule=import.meta.url) {
  function replace(anchor, update) {
    if (!source.includes(anchor)) throw new Error('Missing lighting anchor: '+anchor);
    source=source.replace(anchor,update);
  }
  replace('clock: [seconds / header.loop, frameAt(header, seconds), 0, 0]',
    'clock: [seconds / header.loop, frameAt(header, seconds), Math.max(0, Math.min(1, seconds * (header.frames / header.loop) - frameAt(header, seconds))), (frameAt(header, seconds) + 1) % header.frames],\n      sunShaftOpacity: sunShaftOpacity(seconds)');
  replace('  clock: vec4f,','  clock: vec4f,\n  sunShaftOpacity: f32,');
  replace('  var alpha = f32At(STYLE_DENSITY, style);',
    `  var alpha = f32At(STYLE_DENSITY, style);
  if ((code & ${core.SUN_SHAFT_STYLE}u) != 0u) {
    alpha *= view.sunShaftOpacity;
    if (alpha <= 0.0) { return out; }
  }`);
  replace('  let carry = transpose(mat3x3f(', `  let nextTrack = TRACK + (u32(view.clock.w) * PARTS + u8At(STYLE_PART, style)) * 12u;
  let moved = vec3f(f32At(track,9u)-f32At(nextTrack,9u), f32At(track,10u)-f32At(nextTrack,10u), f32At(track,11u)-f32At(nextTrack,11u));
  let blend = select(view.clock.z,0.0,dot(moved,moved)>324.0);
  let carry = transpose(mat3x3f(`);
  for(let i=0;i<12;i++) {
    const value='f32At(track, '+i+'u)';
    source=source.replace(value,`mix(${value},f32At(nextTrack,${i}u),blend)`);
  }
  replace('// art pixel (x, y)', shader+'\n// art pixel (x, y)');
  const output='return vec4f(nearest(clamp(colour + ((b + 0.5) / 16.0 - 0.5) * 0.105 * DITHER, vec3f(0.0), vec3f(1.0))), 1.0);';
  replace(output, 'let art = nearest(clamp(colour + ((b + 0.5) / 16.0 - 0.5) * 0.105 * DITHER, vec3f(0.0), vec3f(1.0)));\n  return vec4f(lightScene(art, at.xy, depth), 1.0);');
  replace('finish.set({ words,', 'finish.set({ dockLight: dockLightUniform(first, 0), words,');
  replace('f.pass({ target: picture }, finish);','finish.set({ dockLight: dockLightUniform(view, seconds) });\n      f.pass({ target: picture }, finish);');
  return `import { dockLightUniform, sunShaftOpacity } from "${uniformModule}";\n${source}`;
}

export function browserLighting() {
  return `const grades=${JSON.stringify(dayCycle.grades)};
    const DURATION=${core.DURATION};
    const STORY_SECONDS=${core.STORY_SECONDS};
    const core={DURATION};
    const ease=(t,a,b)=>{
      const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
      return u*u*(3-2*u);
    };
    const lerp=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
    const dayCycle={daylight:${dayCycle.daylight.toString()}};
    export ${dockLightUniform.toString()};
    export ${sunShaftOpacity.toString()};`;
}
