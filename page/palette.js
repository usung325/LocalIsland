// The colours (colours.js) as a texture for the shaders. Each material also gets 5 warm tones, for grains lit by the
// lantern.

import * as THREE from 'three';
import { FAMILIES } from './colours.js';

export * from './colours.js';

const WARM = [255, 154, 60];

function rgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function hexToVec3(hex) {
  const [r, g, b] = rgb(hex);
  return new THREE.Vector3(r / 255, g / 255, b / 255);
}

// columns 0-4: the 5 tones. Columns 5-9: the same tones in lantern light (one step brighter, warmer)
export function paletteTexture() {
  const names = Object.keys(FAMILIES);
  const w = 10, h = names.length;
  const data = new Uint8Array(w * h * 4);
  names.forEach((name, row) => {
    const tones = FAMILIES[name].map(rgb);
    for (let i = 0; i < 5; i++) {
      const base = tones[i], lit = tones[Math.min(i + 1, 4)];
      const k = 0.3 + 0.06 * i;
      const warm = lit.map((c, j) => Math.round(c + (WARM[j] - c) * k));
      data.set([...base, 255], (row * w + i) * 4);
      data.set([...warm, 255], (row * w + 5 + i) * 4);
    }
  });
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
