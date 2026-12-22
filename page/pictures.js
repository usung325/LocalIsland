// Small pictures of things, for buttons: the same drawings as on the island, one cell for each pixel of the font. Each is
// drawn once, by the page's own renderer, and kept.

import * as THREE from 'three';
import { bodyParts } from './build.js';
import { cloud } from './cloud.js';
import { grainMaterial } from './shaders.js';
import { FINE } from './grains.js';
import { WHOLE } from './looks.js';

const N = 36;   // cells

export class Pictures {
  constructor({ renderer, uniforms }) {
    Object.assign(this, { renderer, uniforms });
    this.kept = new Map();
    this.scene = null;
  }

  // a canvas with the thing on it: { kind, props }
  of({ kind, props = {} }) {
    const canvas = document.createElement('canvas'), key = `${kind} ${kind === 'plank' ? props.length : ''}`;
    canvas.width = canvas.height = N;
    canvas.className = 'picture';
    if (!this.kept.has(key)) this.kept.set(key, this.draw(kind, props));
    canvas.getContext('2d').putImageData(this.kept.get(key), 0, 0);
    return canvas;
  }

  draw(kind, props) {
    if (!this.scene) {
      this.scene = new THREE.Scene();
      this.material = grainMaterial(this.uniforms, { fine: FINE });
      this.target = new THREE.WebGLRenderTarget(N, N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 40);
    }
    const { scene, camera, renderer, uniforms: u } = this, long = kind === 'plank' ? props.length : 0;
    const size = long ? long * 0.84 + 0.2 : (WHOLE[kind]?.size || 0.4) * (kind === 'rock' ? 0.8 : 0.72), yaw = 0.6, pitch = kind === 'shell' || kind === 'note' ? 0.95 : 0.6, cell = size / N;
    const group = new THREE.Group();
    for (const part of bodyParts({ id: `${kind}-2`, kind, props }, true, FINE)) if (part.name !== 'open' && part.name !== 'leaf') group.add(cloud(part.grains, this.material));
    if (long) group.rotation.y = yaw + Math.PI / 5;   // from corner to corner
    if (kind === 'gift') group.position.y = -0.02;
    scene.add(group);
    camera.left = camera.bottom = -size / 2; camera.right = camera.top = size / 2;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(20);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    // the island's own numbers for the shaders are borrowed for a moment, and given back
    const was = [u.uCell.value, u.uCanvas.value.clone(), u.uCellPhase.value.clone(), u.uLampPower.value];
    u.uCell.value = cell; u.uCanvas.value.set(N, N); u.uCellPhase.value.set(0, 0); u.uLampPower.value = 0;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, camera);
    const raw = new Uint8Array(N * N * 4), img = new ImageData(N, N);
    renderer.readRenderTargetPixels(this.target, 0, 0, N, N, raw);
    renderer.setRenderTarget(null);
    u.uCell.value = was[0]; u.uCanvas.value.copy(was[1]); u.uCellPhase.value.copy(was[2]); u.uLampPower.value = was[3];
    for (let y = 0; y < N; y++) img.data.set(raw.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4);   // it comes upside down
    scene.remove(group);
    group.traverse((o) => o.geometry?.dispose());
    return img;
  }
}
