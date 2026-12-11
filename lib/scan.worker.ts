import jsQR from "jsqr";

self.onmessage = (e: MessageEvent<{ id: number; data: Uint8ClampedArray; width: number; height: number }>) => {
  const { id, data, width, height } = e.data;
  let text: string | null = null;
  try {
    text = jsQR(data, width, height)?.data ?? null;
  } catch {
    text = null;
  }
  self.postMessage({ id, text });
};
