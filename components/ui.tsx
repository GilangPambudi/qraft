"use client";

import { useState } from "react";
import { isHex } from "@/lib/qr";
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
  return (
    <div className={styles.segmented} role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button
          key={v}
          role="radio"
          aria-checked={value === v}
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
  hexLabel,
  hexError,
}: {
  label: string;
  value: string;
  swatches: string[];
  onChange: (v: string) => void;
  hexLabel: string;
  hexError: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? value.toUpperCase();
  const bad = draft !== null && !isHex(draft);
  return (
    <div className={styles.color}>
      <span className={styles.label}>{label}</span>
      <div className={styles.swatches} role="radiogroup" aria-label={label}>
        {swatches.map((c) => (
          <button
            key={c}
            role="radio"
            aria-checked={value.toLowerCase() === c}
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
        <label className={styles.picker} aria-label={label}>
          <input
            type="color"
            value={value}
            onChange={(e) => {
              setDraft(null);
              onChange(e.target.value);
            }}
          />
          <span />
        </label>
      </div>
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
      {bad && <Hint tone="error">{hexError}</Hint>}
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
      <div className={styles.choices} role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.v}
            role="radio"
            aria-checked={value === o.v}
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
