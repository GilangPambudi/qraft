"use client";

import type { Strings } from "@/lib/i18n";
import type { GlassPreset, GlassSettings } from "@/lib/glassSettings";
import { Button, Hint, Segmented, Slider, Switch } from "./ui";
import { ResetIcon } from "./Icons";
import styles from "./GlassSettingsPanel.module.css";

type Props = {
  L: Strings;
  glass: GlassSettings;
  refractive: boolean;
  setGlass: (p: Partial<GlassSettings>) => void;
  applyPreset: (p: Exclude<GlassPreset, "custom">) => void;
  resetGlass: () => void;
};

export function GlassSettingsPanel({ L, glass, refractive, setGlass, applyPreset, resetGlass }: Props) {
  const presets: [Exclude<GlassPreset, "custom">, string][] = [
    ["pambudi", "Pambudi"],
    ["halus", L.glassSoft],
    ["frosted", "Frosted"],
    ["clear", "Clear"],
  ];
  const sliders: { key: keyof GlassSettings; label: string; min: number; max: number; step: number; fmt: (v: number) => string }[] = [
    { key: "strength", label: L.glassStrength, min: 0, max: 3, step: 0.1, fmt: (v) => v.toFixed(1) },
    { key: "frost", label: L.glassFrost, min: 0, max: 8, step: 0.5, fmt: (v) => `${v} px` },
    { key: "tintOpacity", label: L.glassTint, min: 0, max: 1, step: 0.02, fmt: (v) => v.toFixed(2) },
    { key: "bezel", label: L.glassBezel, min: 8, max: 40, step: 1, fmt: (v) => `${v} px` },
    { key: "chroma", label: L.glassChroma, min: 0, max: 0.15, step: 0.01, fmt: (v) => v.toFixed(2) },
    { key: "rim", label: L.glassRim, min: 0, max: 1, step: 0.05, fmt: (v) => v.toFixed(2) },
    { key: "specularAngle", label: L.glassLight, min: 0, max: 360, step: 15, fmt: (v) => `${v}°` },
    { key: "saturation", label: L.glassSaturation, min: 1, max: 2, step: 0.1, fmt: (v) => v.toFixed(1) },
  ];

  return (
    <div className={styles.stack}>
      {!refractive && <Hint>{L.glassFallback}</Hint>}
      <div className={styles.block}>
        <span className={styles.label}>
          {L.glassPreset}
          {glass.preset === "custom" && <span className={styles.custom}>{L.glassCustom}</span>}
        </span>
        <Segmented
          label={L.glassPreset}
          value={glass.preset === "custom" ? ("" as Exclude<GlassPreset, "custom">) : glass.preset}
          options={presets}
          onChange={applyPreset}
        />
      </div>
      {sliders.map((s) => (
        <Slider
          key={s.key}
          label={s.label}
          min={s.min}
          max={s.max}
          step={s.step}
          value={glass[s.key] as number}
          display={s.fmt(glass[s.key] as number)}
          onChange={(v) => setGlass({ [s.key]: v })}
        />
      ))}
      <Switch label={L.glassEdge} sub={L.glassEdgeSub} checked={glass.scrollEdge} onChange={(scrollEdge) => setGlass({ scrollEdge })} />
      <Button variant="ghost" className={styles.reset} onClick={resetGlass}>
        <ResetIcon size={18} />
        {L.glassReset}
      </Button>
    </div>
  );
}
