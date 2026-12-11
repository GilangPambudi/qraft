const NS = "http://www.w3.org/2000/svg";

export type GlassOptions = {
  strength: number;
  frost: number;
  bezel: number;
  ior: number;
  squircle: number;
  slope: number;
  chroma: number;
  saturation: number;
  tint: string;
  tintOpacity: number;
  rim: number;
  specularAngle: number;
  fallbackBlur: number;
};

export const GLASS_DEFAULTS: GlassOptions = {
  strength: 2,
  frost: 3.5,
  bezel: 26,
  ior: 1.5,
  squircle: 4,
  slope: 0.55,
  chroma: 0.06,
  saturation: 1.5,
  tint: "#ffffff",
  tintOpacity: 0.28,
  rim: 0.9,
  specularAngle: 225,
  fallbackBlur: 12,
};

type GlassEl = HTMLElement & { __lgKey?: string | null; __lgMaps?: [string, string] | null; __lgFilter?: SVGFilterElement | null };

let seq = 0;
let defs: SVGDefsElement | null = null;

export function isRefractive() {
  const ua = navigator.userAgent;
  return /Chrome|Chromium|Edg\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

function profile(o: GlassOptions) {
  const N = 256;
  const out = new Float32Array(N);
  const p = o.squircle;
  const f = (t: number) => Math.pow(1 - Math.pow(1 - t, p), 1 / p);
  let mx = 0;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    const e = 1e-3;
    const s = (f(Math.min(t + e, 1)) - f(Math.max(t - e, 0))) / (2 * e);
    const th = Math.atan(s * o.slope);
    const tr = Math.asin(Math.sin(th) / o.ior);
    out[i] = Math.tan(th - tr);
    if (out[i] > mx) mx = out[i];
  }
  for (let i = 0; i < N; i++) out[i] /= mx || 1;
  return out;
}

function sdf(x: number, y: number, w: number, h: number, r: number) {
  const qx = Math.abs(x - w / 2) - w / 2 + r;
  const qy = Math.abs(y - h / 2) - h / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function maps(w: number, h: number, r: number, B: number, o: GlassOptions): [string, string] {
  const P = profile(o);
  const c1 = document.createElement("canvas");
  const c2 = document.createElement("canvas");
  c1.width = c2.width = w;
  c1.height = c2.height = h;
  const x1 = c1.getContext("2d");
  const x2 = c2.getContext("2d");
  if (!x1 || !x2) return ["", ""];
  const d1 = x1.createImageData(w, h);
  const d2 = x2.createImageData(w, h);
  const a = d1.data;
  const b = d2.data;
  const ang = (o.specularAngle * Math.PI) / 180;
  const Lx = Math.cos(ang);
  const Ly = Math.sin(ang);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const px = x + 0.5;
      const py = y + 0.5;
      const d = sdf(px, py, w, h, r);
      a[i] = 128;
      a[i + 1] = 128;
      a[i + 2] = 128;
      a[i + 3] = 255;
      if (d > 0) continue;
      let nx = sdf(px + 1, py, w, h, r) - sdf(px - 1, py, w, h, r);
      let ny = sdf(px, py + 1, w, h, r) - sdf(px, py - 1, w, h, r);
      const l = Math.hypot(nx, ny) || 1;
      nx /= l;
      ny /= l;
      const t = Math.min(-d / B, 1);
      if (t < 1) {
        const m = P[Math.min(255, (t * 256) | 0)];
        a[i] = 128 - nx * m * 127;
        a[i + 1] = 128 - ny * m * 127;
      }
      const dot = nx * Lx + ny * Ly;
      const lit = Math.pow(Math.abs(dot), 2) * (dot > 0 ? 1 : 0.55);
      const rim = Math.max(0, 1 + d / 1.6);
      const soft = Math.pow(Math.max(0, 1 + d / (B * 0.6)), 2);
      b[i] = b[i + 1] = b[i + 2] = 255;
      b[i + 3] = Math.min(1, lit * (rim * o.rim + soft * 0.35)) * 255;
    }
  x1.putImageData(d1, 0, 0);
  x2.putImageData(d2, 0, 0);
  return [c1.toDataURL(), c2.toDataURL()];
}

function rgba(hex: string, a: number) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  if (isNaN(n)) return `rgba(255,255,255,${a})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function only(c: number) {
  return "1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"
    .split(" ")
    .map((v, k) => (k < 15 && Math.floor(k / 5) !== c ? "0" : v))
    .join(" ");
}

function ensureDefs() {
  if (defs && defs.isConnected) return defs;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  defs = document.createElementNS(NS, "defs");
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return defs;
}

function build(el: GlassEl, o: GlassOptions) {
  const w = Math.round(el.offsetWidth);
  const h = Math.round(el.offsetHeight);
  if (!w || !h) return;
  const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
  const B = Math.max(2, Math.min(o.bezel, r || o.bezel, h / 2, w / 2));
  const key = [w, h, r, B, o.squircle, o.slope, o.ior, o.rim, o.specularAngle].join();
  if (el.__lgKey !== key || !el.__lgMaps) {
    el.__lgKey = key;
    el.__lgMaps = maps(w, h, r, B, o);
  }
  const [disp, spec] = el.__lgMaps;
  const tint = rgba(o.tint, o.tintOpacity);
  el.style.backgroundImage = `url(${spec}),linear-gradient(${tint},${tint})`;
  el.style.backgroundSize = "100% 100%";
  el.style.backgroundRepeat = "no-repeat";
  el.__lgFilter?.remove();
  el.__lgFilter = null;
  if (!isRefractive()) {
    el.style.backdropFilter = `blur(${o.fallbackBlur + o.frost}px) saturate(${o.saturation})`;
    return;
  }
  const S = o.strength * B * 1.7;
  const id = "lg" + ++seq;
  const f = document.createElementNS(NS, "filter");
  [
    ["id", id],
    ["x", "0"],
    ["y", "0"],
    ["width", "100%"],
    ["height", "100%"],
    ["color-interpolation-filters", "sRGB"],
  ].forEach(([k, v]) => f.setAttribute(k, v));
  const ch = [1, 1 - o.chroma, 1 - 2 * o.chroma]
    .map(
      (k, c) =>
        `<feDisplacementMap in="b" in2="m" scale="${S * k}" xChannelSelector="R" yChannelSelector="G" result="d${c}"/>` +
        `<feColorMatrix in="d${c}" type="matrix" values="${only(c)}" result="c${c}"/>`,
    )
    .join("");
  f.innerHTML =
    `<feGaussianBlur in="SourceGraphic" stdDeviation="${o.frost}" result="b"/>` +
    `<feImage href="${disp}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>` +
    ch +
    `<feBlend in="c0" in2="c1" mode="screen" result="rg"/><feBlend in="rg" in2="c2" mode="screen" result="rgb"/>` +
    `<feColorMatrix in="rgb" type="saturate" values="${o.saturation}"/>`;
  ensureDefs().appendChild(f);
  el.__lgFilter = f;
  el.style.backdropFilter = `url(#${id})`;
}

function release(el: GlassEl) {
  el.__lgFilter?.remove();
  el.__lgFilter = el.__lgKey = el.__lgMaps = null;
  el.style.backdropFilter = "";
  el.style.backgroundImage = "";
}

export function applyGlass(el: HTMLElement, o: GlassOptions) {
  const g = el as GlassEl;
  let raf = 0;
  const run = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => build(g, o));
  };
  run();
  const ro = new ResizeObserver(run);
  ro.observe(el);
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    release(g);
  };
}
