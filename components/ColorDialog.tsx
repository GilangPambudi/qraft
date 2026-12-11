"use client";

import { useState } from "react";
import { isHex } from "@/lib/qr";
import { Modal, overlayStyles } from "./Overlays";
import styles from "./ColorDialog.module.css";

type Hsv = { h: number; s: number; v: number };

function hexToHsv(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

function hsvToHex({ h, s, v }: Hsv) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
  };
  return "#" + [f(5), f(3), f(1)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));

type Eye = { open: () => Promise<{ sRGBHex: string }> };

export function ColorDialog({
  title,
  value,
  onApply,
  onClose,
  labels,
}: {
  title: string;
  value: string;
  onApply: (hex: string) => void;
  onClose: () => void;
  labels: { apply: string; cancel: string; close: string; hex: string; hexError: string; hue: string; area: string; pick: string };
}) {
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(isHex(value) ? value : "#000000"));
  const [draft, setDraft] = useState<string | null>(null);
  const hex = hsvToHex(hsv);
  const text = draft ?? hex.toUpperCase();
  const bad = draft !== null && !isHex(draft);
  const eyeDropper =
    typeof window !== "undefined" && "EyeDropper" in window
      ? (window as unknown as { EyeDropper: new () => Eye }).EyeDropper
      : null;

  const dragArea = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    setDraft(null);
    setHsv((c) => ({ ...c, s: clamp((e.clientX - r.left) / r.width), v: 1 - clamp((e.clientY - r.top) / r.height) }));
  };
  const dragHue = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    setDraft(null);
    setHsv((c) => ({ ...c, h: clamp((e.clientX - r.left) / r.width) * 359.9 }));
  };
  const capture = (fn: (e: React.PointerEvent) => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      fn(e);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) fn(e);
    },
  });
  const nudge = (key: string, d: Partial<Record<"s" | "v" | "h", number>>) => {
    const step = key.startsWith("Arrow") ? 1 : 0;
    if (!step) return;
    setDraft(null);
    setHsv((c) => ({
      h: Math.max(0, Math.min(359.9, c.h + (d.h ?? 0))),
      s: clamp(c.s + (d.s ?? 0)),
      v: clamp(c.v + (d.v ?? 0)),
    }));
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      closeLabel={labels.close}
      footer={
        <>
          <button className={overlayStyles.primary} disabled={bad} onClick={() => onApply(hex)}>
            {labels.apply}
          </button>
          <button className={overlayStyles.outline} onClick={onClose}>
            {labels.cancel}
          </button>
        </>
      }
    >
      <div className={styles.wrap}>
        <div
          className={styles.area}
          style={{ backgroundColor: `hsl(${hsv.h} 100% 50%)` }}
          role="slider"
          tabIndex={0}
          aria-label={labels.area}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(hsv.s * 100)}
          aria-valuetext={hex.toUpperCase()}
          {...capture(dragArea)}
          onKeyDown={(e) => {
            const m: Record<string, Partial<Record<"s" | "v", number>>> = {
              ArrowLeft: { s: -0.02 },
              ArrowRight: { s: 0.02 },
              ArrowUp: { v: 0.02 },
              ArrowDown: { v: -0.02 },
            };
            if (m[e.key]) {
              e.preventDefault();
              nudge(e.key, m[e.key]);
            }
          }}
        >
          <span className={styles.thumb} style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hex }} />
        </div>
        <div
          className={styles.hue}
          role="slider"
          tabIndex={0}
          aria-label={labels.hue}
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(hsv.h)}
          {...capture(dragHue)}
          onKeyDown={(e) => {
            const d = e.key === "ArrowLeft" || e.key === "ArrowDown" ? -3 : e.key === "ArrowRight" || e.key === "ArrowUp" ? 3 : 0;
            if (d) {
              e.preventDefault();
              nudge(e.key, { h: d });
            }
          }}
        >
          <span className={styles.hueThumb} style={{ left: `${(hsv.h / 360) * 100}%`, background: `hsl(${hsv.h} 100% 50%)` }} />
        </div>
        <div className={styles.row}>
          <span className={styles.swatch} style={{ background: hex }} />
          <span className={styles.tag}>{labels.hex}</span>
          <input
            className={styles.input}
            value={text}
            maxLength={7}
            spellCheck={false}
            aria-label={labels.hex}
            aria-invalid={bad}
            onChange={(e) => {
              let v = e.target.value.trim();
              if (v && !v.startsWith("#")) v = "#" + v;
              setDraft(v);
              if (isHex(v)) setHsv(hexToHsv(v.toLowerCase()));
            }}
            onBlur={() => !bad && setDraft(null)}
          />
          {eyeDropper && (
            <button
              className={styles.eye}
              aria-label={labels.pick}
              onClick={async () => {
                try {
                  const r = await new eyeDropper().open();
                  setDraft(null);
                  setHsv(hexToHsv(r.sRGBHex.toLowerCase()));
                } catch {}
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 22l1-4 11-11 3 3-11 11z" />
                <path d="M14 7l3-3a2.1 2.1 0 0 1 3 3l-3 3" />
              </svg>
            </button>
          )}
        </div>
        {bad && <p className={styles.error}>{labels.hexError}</p>}
      </div>
    </Modal>
  );
}
