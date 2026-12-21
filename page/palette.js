// Every colour on the island. Each material has 5 tones, darkest first. The shader picks a tone from how
// much light a grain gets, and blends neighbouring tones only by dithering. Shadows shift hue as well as
// brightness (green goes blue-green, wood goes plum). Each material also gets 5 warm tones, for grains lit
// by the lantern. Our own colours, for a moonlit night.

import * as THREE from 'three';

export const FAMILIES = {
  grass:    ['#0a1b1f', '#11372e', '#1c5c3c', '#3d8a4a', '#93c35c'],
  soil:     ['#170d17', '#2c1822', '#4a2a2b', '#704337', '#9e6a4c'],
  rock:     ['#0b0b17', '#18172a', '#2a2842', '#454262', '#6f6c92'],
  stone:    ['#151527', '#2e2e48', '#4f4f72', '#7d7ca2', '#b5b3d2'],
  path:     ['#1a1220', '#34242e', '#574040', '#806453', '#ae8f70'],
  bark:     ['#140b14', '#2a1622', '#47262a', '#6c3e34', '#946048'],
  wood:     ['#21141a', '#43292a', '#6e4834', '#9e7048', '#d2a470'],
  ring:     ['#2c1b1c', '#553627', '#865c3b', '#b8884f', '#e6c084'],
  leaves:   ['#091719', '#103127', '#1b5233', '#33783b', '#73aa49'],
  apple:    ['#24070f', '#4e0f1c', '#8a1c28', '#c43538', '#ee7860'],
  water:    ['#060b1c', '#0b1836', '#14305e', '#29578e', '#70a6d6'],
  flame:    ['#3a180c', '#7a3810', '#c26e1a', '#f2b440', '#fff2b8'],
  honey:    ['#2a1505', '#5c340e', '#a06416', '#e2a22e', '#ffe28c'],
  dark:     ['#07050b', '#130f1c', '#211a2c', '#352a44', '#544468'],
  cloud:    ['#05070f', '#0a0f1e', '#131b32', '#202d4a', '#33466a'],
  flower:   ['#270b20', '#561746', '#962c6c', '#d45c94', '#f6aec6'],
  bloom:    ['#1c1c2a', '#3c3c5a', '#6e6e94', '#a8a8cc', '#ecebfa'],
  mushroom: ['#2a2024', '#54443e', '#8e7a66', '#c8b496', '#f2e6ca'],
  seed:     ['#07262a', '#0f5254', '#22928a', '#62d4bc', '#c6fff0'],
  star:     ['#1a1a33', '#3e3e66', '#7c7cae', '#c4c4ea', '#ffffff'],
  mist:     ['#0a0a1c', '#141436', '#211f4e', '#322e68', '#47428a'],
};

export const SKY = '#06060f';
export const SHADOW = '#05040a';
const WARM = [255, 154, 60];

export const FAMILY = {};   // name -> row in the palette texture
Object.keys(FAMILIES).forEach((name, i) => { FAMILY[name] = i; });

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
