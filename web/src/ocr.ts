// Reads text from a screenshot or poster on the user's device.
// The OCR engine and the English + Malay language data are served by this site
// (copied into public/ocr by scripts/copy-ocr-assets.mjs), so the image never leaves the device.
// Added during LaunchPad Hacks.
import type { Worker } from 'tesseract.js';

let worker: Promise<Worker> | null = null;
let onProgress: (p: number) => void = () => {};

function assetUrl(path: string) {
  return new URL(`${import.meta.env.BASE_URL}ocr/${path}`, location.href).href;
}

function getWorker(): Promise<Worker> {
  if (!worker) {
    worker = import('tesseract.js').then(({ createWorker }) =>
      createWorker(['eng', 'msa'], 1, {
        workerPath: assetUrl('worker.min.js'),
        corePath: assetUrl('core'),
        langPath: assetUrl('lang'),
        gzip: true,
        logger: (m) => {
          if (m.status === 'recognizing text') onProgress(0.3 + 0.7 * m.progress);
          else if (m.status.startsWith('loading')) onProgress(0.3 * m.progress);
        },
      }),
    );
    worker.catch(() => (worker = null));
  }
  return worker;
}

/** Returns the raw text in the image. Progress runs 0 to 1. */
export async function readImage(file: Blob, progress: (p: number) => void): Promise<string> {
  onProgress = progress;
  const w = await getWorker();
  const { data } = await w.recognize(file);
  progress(1);
  return data.text;
}
