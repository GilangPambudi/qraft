"use client";

import { useState } from "react";
import type { Strings } from "@/lib/i18n";
import { isHex } from "@/lib/qr";
import { onRadioKey, radioTab } from "@/lib/radio";
import { ColorDialog } from "./ColorDialog";
import styles from "./ui.module.css";

export function Group({ title, sub, children, action }: { title?: string; sub?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className={styles.group}>
      {(title || action) && (
        <div className={styles.groupHead}>
          <div>
            {title && <h3 className={styles.groupTitle}>{title}</h3>}
            {sub && <p className={styles.groupSub}>{sub}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label className={styles.label} htmlFor={htmlFor}>
      {children}
    </label>
  );
}

export function Hint({ children, tone }: { children: React.ReactNode; tone?: "error" }) {
  return (
    <p className={styles.hint} data-tone={tone} role={tone === "error" ? "alert" : undefined}>
      {children}
    </p>
  );
}

export function Segmented<V extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: V;
  options: [V, string][];
  onChange: (v: V) => void;
  label: string;
}) {
  const checked = options.findIndex(([v]) => v === value);
  return (
    <div className={styles.segmented} role="radiogroup" aria-label={label} onKeyDown={onRadioKey}>
      {options.map(([v, text], i) => (
        <button
          key={v}
          role="radio"
          aria-checked={value === v}
          tabIndex={radioTab(i, checked)}
          className={styles.segment}
          data-active={value === v}
          onClick={() => onChange(v)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  sub,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  sub?: string;
}) {
  return (
    <button className={styles.switchRow} role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      <span className={styles.switchText}>
        <span className={styles.switchLabel}>{label}</span>
        {sub && <span className={styles.switchSub}>{sub}</span>}
      </span>
      <span className={styles.switch} data-on={checked}>
        <span className={styles.knob} />
      </span>
    </button>
  );
}

export function Slider({
  value,
  min,
  max,
  step,
  onChange,
  label,
  display,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  label: string;
  display: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className={styles.slider}>
      <div className={styles.sliderHead}>
        <span className={styles.label}>{label}</span>
        <span className={styles.sliderValue}>{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ "--pct": `${pct}%` } as React.CSSProperties}
      />
    </div>
  );
}

export function ColorField({
  label,
  value,
  swatches,
  onChange,
  L,
  hideLabel,
}: {
  label: string;
  value: string;
  swatches: string[];
  onChange: (v: string) => void;
  L: Strings;
  hideLabel?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const text = draft ?? value.toUpperCase();
  const bad = draft !== null && !isHex(draft);
  const custom = !swatches.includes(value.toLowerCase());
  const hexLabel = L.hex;
  return (
    <div className={styles.color}>
      {!hideLabel && <span className={styles.label}>{label}</span>}
      <div className={styles.swatches} role="radiogroup" aria-label={label} onKeyDown={onRadioKey}>
        {swatches.map((c, i) => (
          <button
            key={c}
            role="radio"
            aria-checked={value.toLowerCase() === c}
            tabIndex={radioTab(i, swatches.indexOf(value.toLowerCase()))}
            aria-label={c}
            className={styles.swatch}
            data-active={value.toLowerCase() === c}
            style={{ background: c }}
            onClick={() => {
              setDraft(null);
              onChange(c);
            }}
          />
        ))}
        <button
          className={styles.picker}
          data-custom={custom}
          data-active={custom}
          aria-label={L.customColour}
          style={custom ? { background: value } : undefined}
          onClick={() => setPicking(true)}
        />
      </div>
      {picking && (
        <ColorDialog
          title={`${L.pickColour}: ${label}`}
          value={value}
          onClose={() => setPicking(false)}
          onApply={(hex) => {
            setDraft(null);
            onChange(hex);
            setPicking(false);
          }}
          labels={{
            apply: L.apply,
            cancel: L.cancel,
            close: L.close,
            hex: L.hex,
            hexError: L.hexError,
            hue: L.hue,
            area: L.colourArea,
            pick: L.eyedropper,
          }}
        />
      )}
      <div className={styles.hexRow}>
        <span className={styles.hexTag}>{hexLabel}</span>
        <input
          className={styles.input}
          value={text}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label} ${hexLabel}`}
          aria-invalid={bad}
          onChange={(e) => {
            let v = e.target.value.trim();
            if (v && !v.startsWith("#")) v = "#" + v;
            setDraft(v);
            if (isHex(v)) onChange(v.toLowerCase());
          }}
          onBlur={() => setDraft(null)}
        />
      </div>
      {bad && <Hint tone="error">{L.hexError}</Hint>}
    </div>
  );
}

export function ChoiceGrid<V extends string>({
  value,
  options,
  onChange,
  label,
  render,
}: {
  value: V;
  options: { v: V; text: string }[];
  onChange: (v: V) => void;
  label: string;
  render: (v: V) => React.ReactNode;
}) {
  return (
    <div className={styles.choiceWrap}>
      <span className={styles.label}>{label}</span>
      <div className={styles.choices} role="radiogroup" aria-label={label} onKeyDown={onRadioKey}>
        {options.map((o, i) => (
          <button
            key={o.v}
            role="radio"
            aria-checked={value === o.v}
            tabIndex={radioTab(i, options.findIndex((x) => x.v === value))}
            className={styles.choice}
            data-active={value === o.v}
            onClick={() => onChange(o.v)}
          >
            {render(o.v)}
            <span>{o.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Button({
  children,
  variant = "secondary",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return (
    <button {...rest} className={`${styles.button} ${rest.className ?? ""}`} data-variant={variant}>
      {children}
    </button>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={styles.input} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${styles.input} ${styles.textarea}`} />;
}
