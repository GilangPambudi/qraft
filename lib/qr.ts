export type ContentType = "link" | "text" | "wifi";
export type WifiSecurity = "WPA" | "WEP" | "nopass";
export type DotShape = "square" | "dots" | "rounded" | "extra-rounded" | "classy" | "classy-rounded";
export type CornerOuter = "square" | "dot" | "extra-rounded";
export type CornerInner = "square" | "dot";
export type Ecc = "L" | "M" | "Q" | "H";

export type Wifi = { ssid: string; password: string; security: WifiSecurity; hidden: boolean };

export type Content = { type: ContentType; link: string; text: string; wifi: Wifi };

export type Style = {
  dotColor: string;
  bgColor: string;
  transparent: boolean;
  gradient: boolean;
  gradientKind: "linear" | "radial";
  gradientFrom: string;
  gradientTo: string;
  gradientRotation: number;
  dotShape: DotShape;
  cornerOuter: CornerOuter;
  cornerInner: CornerInner;
  ecc: Ecc;
  logoId: string | null;
  logoSize: number;
};

export type QrConfig = { content: Content; style: Style };

export const SHAPES: DotShape[] = ["square", "dots", "rounded", "extra-rounded", "classy", "classy-rounded"];
export const CORNER_OUTER: CornerOuter[] = ["square", "dot", "extra-rounded"];
export const CORNER_INNER: CornerInner[] = ["square", "dot"];
export const ECCS: Ecc[] = ["L", "M", "Q", "H"];
export const CAPACITY: Record<Ecc, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

export const DOT_SWATCHES = ["#000000", "#111827", "#2563eb", "#1e3a8a", "#0f766e", "#b91c1c", "#c2410c", "#facc15"];
export const BG_SWATCHES = ["#ffffff", "#f8fafc", "#eff6ff", "#fef3c7", "#111827", "#172554"];
export const GRADIENT_FROM = ["#2563eb", "#1e3a8a", "#0f766e", "#111827"];
export const GRADIENT_TO = ["#0f766e", "#2563eb", "#db2777", "#111827"];

export const DEFAULT_STYLE: Style = {
  dotColor: "#000000",
  bgColor: "#ffffff",
  transparent: false,
  gradient: false,
  gradientKind: "linear",
  gradientFrom: "#2563eb",
  gradientTo: "#0f766e",
  gradientRotation: 45,
  dotShape: "square",
  cornerOuter: "square",
  cornerInner: "square",
  ecc: "M",
  logoId: null,
  logoSize: 0.3,
};

export const DEFAULT_CONTENT: Content = {
  type: "link",
  link: "",
  text: "",
  wifi: { ssid: "", password: "", security: "WPA", hidden: false },
};

export type Payload =
  | { kind: "empty" }
  | { kind: "wifiError" }
  | { kind: "ok"; value: string; asText: boolean };

function wifiEscape(s: string) {
  return s.replace(/([\\;,:"])/g, "\\$1");
}

export function payloadOf(c: Content): Payload {
  if (c.type === "link") {
    const v = c.link.trim();
    if (!v) return { kind: "empty" };
    if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return { kind: "ok", value: v, asText: false };
    if (/^[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(v)) return { kind: "ok", value: "https://" + v, asText: false };
    return { kind: "ok", value: v, asText: true };
  }
  if (c.type === "text") return c.text ? { kind: "ok", value: c.text, asText: false } : { kind: "empty" };
  const w = c.wifi;
  if (!w.ssid.trim()) return { kind: "empty" };
  if (w.security !== "nopass" && !w.password) return { kind: "wifiError" };
  const pass = w.security === "nopass" ? "" : wifiEscape(w.password);
  return {
    kind: "ok",
    value: `WIFI:T:${w.security};S:${wifiEscape(w.ssid)};P:${pass};H:${w.hidden ? "true" : "false"};;`,
    asText: false,
  };
}

export function byteLength(s: string) {
  return new TextEncoder().encode(s).length;
}

export function isHex(s: string) {
  return /^#[0-9a-f]{6}$/i.test(s);
}

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const l = c.map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
}

function contrast(a: string, b: string) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export type ScanReason = "lowContrast" | "inverted" | "logoBig" | "lowEcc";

export function scanReasons(s: Style): ScanReason[] {
  const bg = s.transparent ? "#ffffff" : s.bgColor;
  const fg = s.gradient ? s.gradientFrom : s.dotColor;
  const out: ScanReason[] = [];
  if (contrast(fg, bg) < 3 || (s.gradient && contrast(s.gradientTo, bg) < 3)) out.push("lowContrast");
  else if (luminance(fg) > luminance(bg)) out.push("inverted");
  if (s.logoId && s.logoSize > 0.42) out.push("logoBig");
  if (s.logoId && (s.ecc === "L" || s.ecc === "M") && s.logoSize > 0.22) out.push("lowEcc");
  return out;
}

export function slugOf(c: Content, p: Payload) {
  const raw = c.type === "wifi" ? c.wifi.ssid : p.kind === "ok" ? p.value : "";
  const s = raw
    .replace(/^https?:\/\//, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  if (!s) {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `qraft-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  }
  return s.startsWith("qraft") ? s : "qraft-" + s;
}

export function labelOf(c: Content, p: Payload) {
  if (c.type === "wifi") return c.wifi.ssid;
  if (p.kind !== "ok") return "";
  const v = p.value.replace(/^https?:\/\//, "");
  return v.length > 40 ? v.slice(0, 39) + "…" : v;
}
