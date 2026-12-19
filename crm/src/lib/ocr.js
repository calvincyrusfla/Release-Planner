// Business-card OCR with Tesseract, served from /ocr (see scripts/copy-ocr.mjs).
let workerPromise = null;
let progressCb = null;

function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      const base = `${window.location.origin}${import.meta.env.BASE_URL}ocr`;
      return createWorker('eng', 1, {
        workerPath: `${base}/worker.min.js`,
        corePath: base,
        langPath: base,
        gzip: true,
        logger: (m) => progressCb?.(m),
      });
    })();
    workerPromise.catch(() => {
      workerPromise = null;
    });
  }
  return workerPromise;
}

export async function recognizeCard(image, onProgress) {
  progressCb = onProgress;
  const worker = await getWorker();
  const { data } = await worker.recognize(image);
  return data.text;
}
