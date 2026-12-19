// Copies the business-card scanner's OCR files (Tesseract) into public/ocr so
// the app serves them itself: no CDN, no API key.
import { copyFileSync, mkdirSync } from 'node:fs';

const dest = new URL('../public/ocr/', import.meta.url);
mkdirSync(dest, { recursive: true });
const nm = new URL('../node_modules/', import.meta.url);
const files = [
  ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz'],
];
for (const [from, to] of files) copyFileSync(new URL(from, nm), new URL(to, dest));
console.log(`copied ${files.length} OCR files to public/ocr`);
