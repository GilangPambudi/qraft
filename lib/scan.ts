let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, (text: string | null) => void>();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL("./scan.worker.ts", import.meta.url));
    worker.onmessage = (e: MessageEvent<{ id: number; text: string | null }>) => {
      pending.get(e.data.id)?.(e.data.text);
      pending.delete(e.data.id);
    };
  }
  return worker;
}

export async function readBack(png: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(png);
  const pad = Math.round(bitmap.width * 0.1);
  const size = bitmap.width + pad * 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(bitmap, pad, pad);
  const img = ctx.getImageData(0, 0, size, size);
  const id = ++seq;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    getWorker().postMessage({ id, data: img.data, width: size, height: size }, [img.data.buffer]);
  });
}
