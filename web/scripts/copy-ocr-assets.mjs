// Copies the OCR engine and English + Malay language data into public/ocr so the app
// serves them itself: screenshots are read on the device and no third-party CDN is used.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
const nm = new URL('../node_modules/', import.meta.url);
const out = new URL('../public/ocr/', import.meta.url);
mkdirSync(new URL('core/', out), { recursive: true });
mkdirSync(new URL('lang/', out), { recursive: true });
cpSync(new URL('tesseract.js/dist/worker.min.js', nm), new URL('worker.min.js', out));
for (const f of readdirSync(new URL('tesseract.js-core/', nm))) {
  if (/^tesseract-core.*lstm\.wasm\.js$/.test(f)) cpSync(new URL(`tesseract.js-core/${f}`, nm), new URL(`core/${f}`, out));
}
for (const l of ['eng', 'msa']) {
  cpSync(new URL(`@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, nm), new URL(`lang/${l}.traineddata.gz`, out));
}
console.log('OCR assets copied to public/ocr');
