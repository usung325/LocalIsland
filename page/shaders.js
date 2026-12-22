// The grain look, written as shaders: each grain gets a light level (moon, sky, the lantern), its material's
// tone shift, and is turned into one of its material's 5 tones by a 4 x 4 ordered dither. The dither is
// tied to the world, not the screen, so it slides with the island when the camera pans.
//
// Also here: the checker shadows under things that move, dotted glows around lamps, and the cloud sea.
// three.js compiles these as GLSL ES 3.0 (WebGL 2) and provides gl_FragColor as the output.

import * as THREE from 'three';
import { MOON } from './bake.js';

export const MAX_BLOBS = 40;

const COMMON = /* glsl */ `
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
float bayer(vec2 cell) {
  ivec2 c = min(ivec2(mod(cell, 4.0)), ivec2(3));
  return (BAYER[c.y * 4 + c.x] + 0.5) / 16.0;
}
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
`;

const GRAIN_VERTEX = /* glsl */ `
uniform sampler2D uPalette;
uniform float uTime, uCell, uSizeScale, uDither, uReceive, uFlicker;
uniform vec2 uCanvas, uCellPhase, uWind;
uniform vec4 uShake;   // the tree being shaken: its x, z, how hard (0 to 1), and the lowest leaves that shake
uniform vec3 uMoonDir, uLampPos;
uniform float uAmbient, uSky, uMoon, uBounce, uLampRadius, uLampPower;
uniform vec4 uBlobA[MAX_BLOBS];   // x, z, half-length, half-width
uniform vec4 uBlobB[MAX_BLOBS];   // cos yaw, sin yaw, bottom height, and 1 for a blanket that lies flat there
uniform int uBlobCount;
uniform float uShadowFam;
uniform vec4 uRipples[4];         // rings on the pond: x, z, when it started (s), how strong
uniform vec3 uHole;               // a round piece of the ground left out, where a close-up draws it finer: x, z, how wide
#ifdef BEND
uniform sampler2D uPoints;        // where the points of a cord or a blanket are, from its middle (bend.js)
#endif

attribute vec4 nrm;    // which way it faces, and its size
attribute vec4 info;   // colour family, tone shift, moonlight, kind and weight

flat varying vec3 vColor;
flat varying vec3 vShadowColor;
flat varying float vShadow;

${COMMON}

vec3 tone(float t, float fam) {
  return texelFetch(uPalette, ivec2(int(t), int(fam)), 0).rgb;
}

#ifdef BEND
// a grain of a cord or a blanket (cloth.js says where on it it is): a smooth curve or sheet through the points, and there
vec3 pointAt(int i) { return texelFetch(uPoints, ivec2(i, 0), 0).xyz; }
vec4 along(float t) { float t2 = t * t, t3 = t2 * t; return 0.5 * vec4(-t3 + 2.0 * t2 - t, 3.0 * t3 - 5.0 * t2 + 2.0, -3.0 * t3 + 4.0 * t2 + t, t3 - t2); }
vec4 slope(float t) { float t2 = t * t; return 0.5 * vec4(-3.0 * t2 + 4.0 * t - 1.0, 9.0 * t2 - 10.0 * t, -9.0 * t2 + 8.0 * t + 1.0, 3.0 * t2 - 2.0 * t); }
void bend(inout vec3 p, inout vec3 n) {
#if BEND_ACROSS > 0
  float most = float(BEND_ACROSS - 1);
  vec2 at = clamp(p.xy, 0.0, most), f = min(floor(at), most - 1.0);
  vec4 u = along(at.x - f.x), v = along(at.y - f.y), du = slope(at.x - f.x), dv = slope(at.y - f.y);
  vec3 P = vec3(0.0), U = vec3(0.0), V = vec3(0.0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
    vec3 q = pointAt(clamp(int(f.y) - 1 + j, 0, BEND_ACROSS - 1) * BEND_ACROSS + clamp(int(f.x) - 1 + i, 0, BEND_ACROSS - 1));
    P += u[i] * v[j] * q; U += du[i] * v[j] * q; V += u[i] * dv[j] * q;
  }
  U = normalize(U); V = normalize(V);
  vec3 N = normalize(cross(V, U));
  if (N.y < 0.0) N = -N;                                   // both of its sides look the same
  P += (U * (p.x - at.x) + V * (p.y - at.y)) * BEND_GAP;   // the fringe, past its ends
  P.y += p.z * N.y;                                        // a little off what it lies on, or that would show through
  p = P;
  n = N;
#else
  float at = clamp(p.x, 0.0, 15.0), f = min(floor(at), 14.0);
  vec4 u = along(at - f), du = slope(at - f);
  vec3 P = vec3(0.0), T = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec3 q = pointAt(clamp(int(f) - 1 + i, 0, 15)); P += u[i] * q; T += du[i] * q; }
  T = normalize(T);
  vec3 B = normalize(cross(T, vec3(0.36, 0.48, 0.8))), N = cross(B, T);
  p = P + T * (p.x - at) * BEND_GAP + N * p.y + B * p.z;
  p.y += BEND_LIFT;                                        // from further away, the grass would hide something so thin
  n = T * n.x + N * n.y + B * n.z;
#endif
}
#endif

void main() {
  float fam = floor(info.x * 255.0 + 0.5);
  float bias = info.y * 4.0 - 2.0;
  float moonlit = info.z;
  float w = floor(info.w * 255.0 + 0.5);
  float kind = floor(w / 32.0);
  float weight = mod(w, 32.0) / 31.0;
  float size = nrm.w * 0.25;
  vec3 p = position, facing = nrm.xyz;
  bool shown = true;
#ifdef BEND
  bend(p, facing);
#endif

  if (kind == 1.0) {          // grass: the tips sway in the wind
    float ph = uTime * 1.6 + p.x * 1.9 + p.z * 1.4;
    p.xz += uWind * (0.55 + 0.45 * sin(ph)) * weight * 0.05;
  } else if (kind == 2.0) {   // leaves: a slow shiver
    float ph = uTime * 0.8 + weight * 6.283;
    p += vec3(sin(ph), sin(ph * 1.3) * 0.5, cos(ph * 0.9)) * 0.008;
    p.xz += uWind * 0.012 * sin(uTime * 0.6 + p.x * 0.5 + p.y);
    float shaken = uShake.z * step(uShake.w, p.y) * (1.0 - smoothstep(1.6, 2.6, distance(p.xz, uShake.xy)));
    p.xz += vec2(sin(uTime * 31.0 + p.y * 7.0 + weight * 9.0), cos(uTime * 27.0 + p.x * 6.0)) * shaken * 0.055;
  } else if (kind == 6.0) {   // motes: fireflies wander and blink, the seed's motes circle it
    float id = floor(weight * 31.0 + 0.5);
    if (id < 16.0) {
      float t = uTime * (0.12 + 0.03 * mod(id, 4.0)) + id * 2.17;
      p += vec3(sin(t) * 0.8 + sin(t * 2.3) * 0.2, sin(t * 1.7) * 0.3, cos(t * 0.83) * 0.8);
      shown = sin(uTime * (0.9 + 0.1 * mod(id, 5.0)) + id * 3.1) > -0.35;
    } else {
      float t = uTime * 0.7 + id * 1.9;
      p += vec3(cos(t) * 0.22, sin(t * 1.3) * 0.08 + 0.05, sin(t) * 0.22);
      shown = sin(uTime * 1.3 + id) > -0.6;
    }
  } else if (kind == 7.0) {   // floating rubble bobs
    p.y += sin(uTime * 0.45 + weight * 19.0) * 0.07;
  }

  if (uHole.z > 0.0 && distance(position.xz, uHole.xy) < uHole.z) shown = false;

  vec4 wp = modelMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
  vShadow = 0.0;
  vShadowColor = tone(0.0, uShadowFam);
  if (!shown) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vColor = vec3(0.0); return; }

  // the cell it lands in, counted from a fixed point in the world
  vec2 cell = floor((gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uCanvas) + uCellPhase;
  float th = mix(0.5, bayer(cell), uDither);

  float level;
  bool warm = false;
  if (kind == 4.0) {          // flame: always bright, flickering
    level = 3.3 + bias + (uFlicker - 0.85) * 3.0 + 0.45 * sin(uTime * 11.0 + weight * 40.0);
  } else if (kind == 5.0) {   // glow: pulses slowly
    level = 3.0 + bias + 0.8 * sin(uTime * 1.4);
  } else if (kind == 6.0) {
    level = 4.0;
  } else {
    vec3 n = normalize(mat3(modelMatrix) * facing);
    float light = uAmbient + uSky * (0.5 + 0.5 * n.y) + uMoon * max(dot(n, uMoonDir), 0.0) * moonlit + uBounce * max(-n.y, 0.0);
    vec3 toLamp = uLampPos - wp.xyz;
    float dl = length(toLamp);
    float lamp = max(0.0, 1.0 - dl / uLampRadius);
    lamp = lamp * lamp * uLampPower * uFlicker * (0.35 + 0.65 * max(dot(n, toLamp / max(dl, 0.0001)), 0.0));
    light += lamp * 0.5;
    level = light * 4.0 + bias;
    if (kind == 3.0) {        // water: slow bands and flecks of light, and rings where something landed
      level += 0.35 * sin(wp.x * 2.3 + wp.z * 1.7 + uTime * 0.6);
      if (hash12(floor(wp.xz * 9.0) + floor(uTime * 0.7 + weight * 3.0) * 7.0) > 0.965) level += 2.0;
      for (int i = 0; i < 4; i++) {
        vec4 r = uRipples[i];
        float age = uTime - r.z;
        if (age < 0.0 || age > 2.6) continue;
        float d = length(wp.xz - r.xy);
        float ring = d - age * 0.45, inner = d - age * 0.25;
        level += r.w * (2.6 * exp(-ring * ring * 180.0) + 1.3 * exp(-inner * inner * 260.0)) * (1.0 - age / 2.6);
      }
    }
    warm = lamp > bayer(cell + vec2(2.0, 1.0)) * 0.9;
  }

  vec3 col = tone(clamp(floor(level + th), 0.0, 4.0) + (warm ? 5.0 : 0.0), fam);

  // under something that moves? The fragment shader draws the checker, cell by cell. Not down the sides of things
  if (uReceive > 0.5 && (nrm.y > 0.15 || kind == 1.0)) {
    for (int i = 0; i < MAX_BLOBS; i++) {
      if (i >= uBlobCount) break;
      vec4 a = uBlobA[i];
      vec4 b = uBlobB[i];
      vec2 d = wp.xz - a.xy;
      vec2 q = vec2(d.x * b.x - d.y * b.y, d.x * b.y + d.y * b.x) / a.zw;
      if (b.w > 0.5) {   // a blanket lies here: the grass under it is flat, and it covers its own shadow
        if (kind == 1.0 && max(abs(q.x), abs(q.y)) < 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vColor = vec3(0.0); return; }
        continue;
      }
      if (dot(q, q) < 1.0 && wp.y < b.z + 0.03 && wp.y > b.z - 1.5) { vShadow = 1.0; break; }
    }
  }

  vColor = col;
  gl_PointSize = max(1.0, size * uSizeScale / uCell);
}
`;

const GRAIN_FRAGMENT = /* glsl */ `
uniform vec2 uCellPhase;
flat varying vec3 vColor;
flat varying vec3 vShadowColor;
flat varying float vShadow;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.25) discard;   // round grains: they show when the camera comes close
  vec3 col = vColor;
  vec2 cell = floor(gl_FragCoord.xy) + uCellPhase;
  bool odd = mod(cell.x + cell.y, 2.0) < 1.0;
#ifdef GHOST
  if (odd) discard;                // see-through: only every second cell of it
#endif
  if (vShadow > 0.5 && odd) col = vShadowColor;   // a checkerboard of dark cells, fixed to the world
  gl_FragColor = vec4(col, 1.0);
}
`;

// shared uniforms: every material below holds the same objects, so one change reaches them all
export function makeUniforms(palette, families) {
  return {
    uPalette: { value: palette },
    uTime: { value: 0 },
    uCell: { value: 0.05 },
    uCanvas: { value: new THREE.Vector2(1, 1) },
    uCellPhase: { value: new THREE.Vector2(0, 0) },
    uMoonDir: { value: new THREE.Vector3(...MOON) },
    uAmbient: { value: 0.14 },
    uSky: { value: 0.13 },
    uMoon: { value: 0.5 },
    uBounce: { value: 0.22 },
    uLampPos: { value: new THREE.Vector3(0, -100, 0) },
    uLampRadius: { value: 1.9 },
    uLampPower: { value: 1.25 },
    uFlicker: { value: 1 },
    uWind: { value: new THREE.Vector2(0.8, 0.3) },
    uShake: { value: new THREE.Vector4(0, 0, 0, 100) },
    uBlobA: { value: Array.from({ length: MAX_BLOBS }, () => new THREE.Vector4()) },
    uBlobB: { value: Array.from({ length: MAX_BLOBS }, () => new THREE.Vector4(1, 0, -100, 0)) },
    uBlobCount: { value: 0 },
    uShadowFam: { value: families.dark },
    uRipples: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -100, 0)) },
  };
}

// dither: 1 blends tones with the ordered dither, 0 gives flat blocks of tone (for Hornet).
// receive: 1 if checker shadows of moving things fall on it. fine: for Grains made with the same number. ghost: see-through,
// for something that isn't there yet. bend: { points, across, gap } for a cord or a blanket (bend.js)
export function grainMaterial(shared, { dither = 1, receive = 0, fine = 1, ghost = false, bend = null } = {}) {
  return new THREE.ShaderMaterial({
    defines: { MAX_BLOBS, ...(ghost ? { GHOST: 1 } : {}), ...(bend ? { BEND: 1, BEND_ACROSS: bend.across, BEND_GAP: bend.gap.toFixed(5), BEND_LIFT: fine === 1 ? '0.026' : '0.0' } : {}) },
    uniforms: { ...shared, uDither: { value: dither }, uReceive: { value: receive }, uSizeScale: { value: 1 / fine }, uHole: { value: new THREE.Vector3() }, ...(bend ? { uPoints: { value: bend.points } } : {}) },
    vertexShader: GRAIN_VERTEX,
    fragmentShader: GRAIN_FRAGMENT,
  });
}

// a glow made only of dots: denser near the middle, sparser outward, never blurred
// lift: how far towards the camera it's drawn (less than 0 puts it behind the thing it's around)
export function glowMaterial(shared, { family, size = 0.6, core = 0.25, density = 0.9, lift = 0.4 }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uPalette: shared.uPalette, uCellPhase: shared.uCellPhase, uFlicker: shared.uFlicker, uTime: shared.uTime,
      uFam: { value: family }, uSize: { value: size }, uCore: { value: core }, uDensity: { value: density }, uLift: { value: lift },
    },
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uSize, uLift;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mv.xy += position.xy * uSize;
        mv.z += uLift;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPalette;
      uniform vec2 uCellPhase;
      uniform float uFlicker, uCore, uDensity, uTime;
      uniform int uFam;
      varying vec2 vUv;
      ${COMMON}
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        if (r > 1.0) discard;
        float th = bayer(floor(gl_FragCoord.xy) + uCellPhase);
        float dens = (1.0 - smoothstep(uCore, 1.0, r)) * uDensity * uFlicker;
        if (dens <= th) discard;
        int t = dens > th + 0.45 ? 4 : 3;
        gl_FragColor = vec4(texelFetch(uPalette, ivec2(t, uFam), 0).rgb, 1.0);
      }`,
  });
}

// the cloud sea far below the island: patches of dots on the dark, drifting slowly. It's a flat layer in
// the world, so it moves with the island when the camera pans, like the reference's
export function cloudMaterial(shared, { family, scale = 0.045, stretch = 1, cover = 0.42, density = 0.55, drift = 0.004, centre = [0, 0], clear = 0 }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uPalette: shared.uPalette, uCellPhase: shared.uCellPhase, uTime: shared.uTime,
      uFam: { value: family }, uScale: { value: scale }, uStretch: { value: stretch }, uCover: { value: cover },
      uDensity: { value: density }, uDrift: { value: drift }, uCentre: { value: new THREE.Vector2(...centre) }, uClear: { value: clear },
    },
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPalette;
      uniform vec2 uCellPhase, uCentre;
      uniform float uTime, uScale, uStretch, uCover, uDensity, uDrift, uClear;
      uniform int uFam;
      varying vec3 vWorld;
      ${COMMON}
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
        return s / 0.9375;
      }
      void main() {
        vec2 q = vWorld.xz * uScale * vec2(1.0, uStretch) + vec2(uTime * uDrift, uTime * uDrift * 0.4);
        float d = fbm(q);
        float dens = smoothstep(uCover, uCover + 0.3, d) * uDensity;
        dens *= smoothstep(uClear * 0.6, uClear, length(vWorld.xz - uCentre));
        float th = bayer(floor(gl_FragCoord.xy) + uCellPhase);
        if (dens <= th) discard;
        int t = dens > th + 0.3 ? 3 : 2;
        gl_FragColor = vec4(texelFetch(uPalette, ivec2(t, uFam), 0).rgb, 1.0);
      }`,
  });
}
