"use client";

import { useSyncExternalStore } from "react";

export type GlassPreset = "pambudi" | "halus" | "frosted" | "clear" | "custom";

export type GlassSettings = {
  preset: GlassPreset;
  strength: number;
  frost: number;
  tintOpacity: number;
  bezel: number;
  chroma: number;
  rim: number;
  specularAngle: number;
  saturation: number;
  scrollEdge: boolean;
};

export const PRESETS: Record<Exclude<GlassPreset, "custom">, Pick<GlassSettings, "strength" | "frost" | "tintOpacity">> = {
  pambudi: { strength: 2, frost: 3.5, tintOpacity: 0.5 },
  halus: { strength: 1, frost: 0.5, tintOpacity: 0.5 },
  frosted: { strength: 0.8, frost: 6, tintOpacity: 0.5 },
  clear: { strength: 2, frost: 0, tintOpacity: 0.08 },
};

export const GLASS_SETTINGS_DEFAULT: GlassSettings = {
  preset: "pambudi",
  ...PRESETS.pambudi,
  bezel: 26,
  chroma: 0.06,
  rim: 0.9,
  specularAngle: 225,
  saturation: 1.5,
  scrollEdge: false,
};

const KEY = "qraft.glass";
const listeners = new Set<() => void>();
let cacheRaw: string | null | undefined;
let cacheVal: GlassSettings = GLASS_SETTINGS_DEFAULT;

function read(): GlassSettings {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw === cacheRaw) return cacheVal;
  cacheRaw = raw;
  try {
    cacheVal = raw ? { ...GLASS_SETTINGS_DEFAULT, ...JSON.parse(raw) } : GLASS_SETTINGS_DEFAULT;
  } catch {
    cacheVal = GLASS_SETTINGS_DEFAULT;
  }
  return cacheVal;
}

function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
}

function write(v: GlassSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {}
  listeners.forEach((l) => l());
}

export function useGlassSettings() {
  const glass = useSyncExternalStore(subscribe, read, () => GLASS_SETTINGS_DEFAULT);
  return {
    glass,
    setGlass: (patch: Partial<GlassSettings>) => {
      const next = { ...read(), ...patch };
      const tuned = Object.keys(patch).some((k) => k !== "preset" && k !== "scrollEdge");
      if (tuned && !("preset" in patch)) next.preset = "custom";
      write(next);
    },
    applyPreset: (p: Exclude<GlassPreset, "custom">) => write({ ...read(), preset: p, ...PRESETS[p] }),
    resetGlass: () => write(GLASS_SETTINGS_DEFAULT),
  };
}
