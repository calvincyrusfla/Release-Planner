import { it, expect } from 'vitest';
import { laplacianVariance, frameDiff } from './sharpness.js';

const W = 40, H = 24;
const card = (blur) => {
  const g = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const edge = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 230 : 20; // text-like checker
    g[y * W + x] = blur ? 125 + (edge - 125) * 0.1 : edge;
  }
  return g;
};
it('sharp frames score far higher than blurry ones', () => {
  expect(laplacianVariance(card(false), W, H)).toBeGreaterThan(10 * laplacianVariance(card(true), W, H));
});
it('identical frames do not differ', () => {
  expect(frameDiff(card(false), card(false))).toBe(0);
  expect(frameDiff(card(false), card(true))).toBeGreaterThan(50);
});
