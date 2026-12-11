import type QRCodeStyling from "qr-code-styling";
import type { Options } from "qr-code-styling";
import type { Style } from "./qr";

let ctor: Promise<typeof QRCodeStyling> | null = null;

export function loadEngine() {
  if (!ctor) ctor = import("qr-code-styling").then((m) => m.default);
  return ctor;
}

export function toOptions(data: string, style: Style, logoUrl: string | null, size: number): Partial<Options> {
  const rad = (style.gradientRotation * Math.PI) / 180;
  const gradient = style.gradient
    ? {
        type: style.gradientKind,
        rotation: rad,
        colorStops: [
          { offset: 0, color: style.gradientFrom },
          { offset: 1, color: style.gradientTo },
        ],
      }
    : undefined;
  const ink = style.gradient ? undefined : style.dotColor;
  return {
    width: size,
    height: size,
    type: "svg",
    margin: Math.round(size * 0.05),
    data,
    image: logoUrl ?? undefined,
    qrOptions: { errorCorrectionLevel: style.ecc },
    imageOptions: { hideBackgroundDots: true, imageSize: style.logoSize, margin: 4, saveAsBlob: true },
    dotsOptions: { type: style.dotShape, color: ink, gradient },
    cornersSquareOptions: { type: style.cornerOuter, color: ink, gradient },
    cornersDotOptions: { type: style.cornerInner, color: ink, gradient },
    backgroundOptions: { color: style.transparent ? "transparent" : style.bgColor },
  };
}

export async function renderBlob(
  data: string,
  style: Style,
  logoUrl: string | null,
  size: number,
  ext: "png" | "svg",
): Promise<Blob> {
  const Q = await loadEngine();
  const opts = toOptions(data, style, logoUrl, size);
  const q = new Q({ ...opts, type: ext === "svg" ? "svg" : "canvas" });
  const raw = await q.getRawData(ext);
  if (!raw) throw new Error("render failed");
  return raw instanceof Blob ? raw : new Blob([new Uint8Array(raw)], { type: ext === "svg" ? "image/svg+xml" : "image/png" });
}
