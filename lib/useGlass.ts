"use client";

import { useEffect, type RefObject } from "react";
import { applyGlass, GLASS_DEFAULTS } from "./glass";
import type { GlassSettings } from "./glassSettings";

const TINT = { light: "#ffffff", dark: "#0a0a0a" };

export function useGlass(ref: RefObject<HTMLElement | null>, s: GlassSettings, enabled = true) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let cleanup = () => {};
    const run = () => {
      cleanup();
      const dark = document.documentElement.dataset.theme === "dark";
      const clear = s.preset === "clear";
      cleanup = applyGlass(el, {
        ...GLASS_DEFAULTS,
        strength: s.strength,
        frost: clear ? 0 : s.frost,
        tintOpacity: clear ? Math.min(s.tintOpacity, 0.08) : s.tintOpacity,
        bezel: s.bezel,
        chroma: s.chroma,
        rim: s.rim,
        specularAngle: s.specularAngle,
        saturation: s.saturation,
        tint: dark ? TINT.dark : TINT.light,
      });
    };
    run();
    const mo = new MutationObserver(run);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      mo.disconnect();
      cleanup();
    };
  }, [s, enabled, ref]);
}
