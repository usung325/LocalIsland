// Grains as something three.js can draw.

import * as THREE from 'three';

export function geometry({ pos, nrm, info }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('nrm', new THREE.BufferAttribute(nrm, 4, true));
  g.setAttribute('info', new THREE.BufferAttribute(info, 4, true));
  g.computeBoundingSphere();
  return g;
}

export const cloud = (grains, material) => new THREE.Points(geometry(grains.arrays()), material);
