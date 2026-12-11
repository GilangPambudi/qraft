"use client";

import { useRef, useState } from "react";
import { fmt, type Strings } from "@/lib/i18n";
import {
  BG_SWATCHES,
  CORNER_INNER,
  CORNER_OUTER,
  DOT_SWATCHES,
  ECCS,
  GRADIENT_FROM,
  GRADIENT_TO,
  SHAPES,
  type ContentType,
  type CornerInner,
  type CornerOuter,
  type DotShape,
  type Ecc,
  type WifiSecurity,
} from "@/lib/qr";
import type { Qraft } from "@/lib/useQraft";
import { BookmarkIcon, EyeIcon, ResetIcon, TrashIcon, UploadIcon } from "./Icons";
import { Button, ChoiceGrid, ColorField, Group, Hint, Label, Segmented, Slider, Switch, TextArea, TextInput } from "./ui";
import styles from "./Panels.module.css";

type P = { q: Qraft; L: Strings };

export function ContentPanel({ q, L }: P) {
  const { content, setContent, payload } = q;
  const [showPass, setShowPass] = useState(false);
  const [passTouched, setPassTouched] = useState(false);
  const passError = payload.kind === "wifiError" && (passTouched || content.wifi.password.length > 0);
  const set =(patch: Partial<typeof content>) => setContent((c) => ({ ...c, ...patch }));
  const setWifi = (patch: Partial<typeof content.wifi>) => setContent((c) => ({ ...c, wifi: { ...c.wifi, ...patch } }));

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) set(content.type === "text" ? { text: t } : { link: t.trim() });
    } catch {}
  };

  const types: [ContentType, string][] = [
    ["link", L.typeLink],
    ["text", L.typeText],
    ["wifi", L.typeWifi],
  ];
  const secs: [WifiSecurity, string][] = [
    ["WPA", "WPA/WPA2"],
    ["WEP", "WEP"],
    ["nopass", L.secNone],
  ];

  return (
    <div className={styles.stack}>
      <Segmented label={L.contentType} value={content.type} options={types} onChange={(type) => set({ type })} />
      {content.type === "link" && (
        <Group>
          <Label htmlFor="q-link">{L.linkLabel}</Label>
          <div className={styles.inline}>
            <TextInput
              id="q-link"
              type="url"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="off"
              placeholder={L.linkPh}
              value={content.link}
              onChange={(e) => set({ link: e.target.value })}
            />
            <Button onClick={paste}>{L.paste}</Button>
          </div>
          <Hint>{payload.kind === "ok" && payload.asText ? L.linkAsText : L.linkHint}</Hint>
          {content.link && (
            <Button variant="ghost" className={styles.start} onClick={() => set({ link: "" })}>
              {L.clear}
            </Button>
          )}
        </Group>
      )}
      {content.type === "text" && (
        <Group>
          <Label htmlFor="q-text">{L.textLabel}</Label>
          <TextArea id="q-text" placeholder={L.textPh} value={content.text} onChange={(e) => set({ text: e.target.value })} />
          <div className={styles.row}>
            <Button onClick={paste}>{L.paste}</Button>
            {content.text && (
              <Button variant="ghost" onClick={() => set({ text: "" })}>
                {L.clear}
              </Button>
            )}
          </div>
        </Group>
      )}
      {content.type === "wifi" && (
        <Group>
          <Label htmlFor="q-ssid">{L.wifiName}</Label>
          <TextInput id="q-ssid" autoComplete="off" value={content.wifi.ssid} onChange={(e) => setWifi({ ssid: e.target.value })} />
          <span className={styles.labelOnly}>{L.wifiSec}</span>
          <Segmented label={L.wifiSec} value={content.wifi.security} options={secs} onChange={(security) => setWifi({ security })} />
          {content.wifi.security !== "nopass" && (
            <>
              <Label htmlFor="q-pass">{L.wifiPass}</Label>
              <div className={styles.inline}>
                <TextInput
                  id="q-pass"
                  type={showPass ? "text" : "password"}
                  autoComplete="off"
                  value={content.wifi.password}
                  aria-invalid={passError}
                  onBlur={() => setPassTouched(true)}
                  onChange={(e) => setWifi({ password: e.target.value })}
                />
                <Button onClick={() => setShowPass((v) => !v)} aria-label={showPass ? L.hide : L.show}>
                  <EyeIcon size={18} />
                </Button>
              </div>
              {passError && <Hint tone="error">{L.wifiNeedPass}</Hint>}
            </>
          )}
          <Switch label={L.wifiHidden} sub={L.wifiHiddenSub} checked={content.wifi.hidden} onChange={(hidden) => setWifi({ hidden })} />
        </Group>
      )}
      {q.tooLong && <Hint tone="error">{fmt(L.tooLong, { n: (q.bytes - q.capacity).toLocaleString() })}</Hint>}
    </div>
  );
}

function ShapeGlyph({ shape }: { shape: DotShape }) {
  const cells = [
    [0, 0], [1, 0], [2, 1], [0, 1], [1, 2], [2, 2], [0, 2],
  ];
  const r: Record<DotShape, string> = {
    square: "0",
    dots: "50%",
    rounded: "30%",
    "extra-rounded": "45%",
    classy: "0 45% 0 45%",
    "classy-rounded": "10% 50% 10% 50%",
  };
  return (
    <span className={styles.glyph} aria-hidden="true">
      {cells.map(([x, y]) => (
        <span key={`${x}${y}`} style={{ gridColumn: x + 1, gridRow: y + 1, borderRadius: r[shape] }} />
      ))}
    </span>
  );
}

function CornerGlyph({ outer, inner }: { outer?: CornerOuter; inner?: CornerInner }) {
  const o = outer === "dot" ? "50%" : outer === "extra-rounded" ? "30%" : "2px";
  const i = inner === "dot" ? "50%" : "1px";
  return (
    <span className={styles.corner} data-dim={!!inner} style={{ borderRadius: o }} aria-hidden="true">
      <span style={{ borderRadius: i }} />
    </span>
  );
}

export function StylePanel({ q, L, onPresets, onReset }: P & { onPresets: () => void; onReset: () => void }) {
  const { style, setStyle } = q;
  const set = (patch: Partial<typeof style>) => setStyle((s) => ({ ...s, ...patch }));
  const eccSub: Record<Ecc, string> = { L: L.eccL, M: L.eccM, Q: L.eccQ, H: L.eccH };

  return (
    <div className={styles.stack}>
      <Group title={L.dotColor}>
        {!style.gradient && (
          <ColorField
            label={L.dotColor}
            hideLabel
            value={style.dotColor}
            swatches={DOT_SWATCHES}
            onChange={(dotColor) => set({ dotColor })}
            L={L}
          />
        )}
        <Switch label={L.gradient} sub={L.gradientSub} checked={style.gradient} onChange={(gradient) => set({ gradient })} />
        {style.gradient && (
          <>
            <Segmented
              label={L.gradient}
              value={style.gradientKind}
              options={[
                ["linear", L.gLinear],
                ["radial", L.gRadial],
              ]}
              onChange={(gradientKind) => set({ gradientKind })}
            />
            <ColorField label={L.gFrom} value={style.gradientFrom} swatches={GRADIENT_FROM} onChange={(gradientFrom) => set({ gradientFrom })} L={L} />
            <ColorField label={L.gTo} value={style.gradientTo} swatches={GRADIENT_TO} onChange={(gradientTo) => set({ gradientTo })} L={L} />
            {style.gradientKind === "linear" && (
              <Slider
                label={L.rotation}
                min={0}
                max={360}
                step={15}
                value={style.gradientRotation}
                display={`${style.gradientRotation}°`}
                onChange={(gradientRotation) => set({ gradientRotation })}
              />
            )}
          </>
        )}
      </Group>

      <Group title={L.bgColor}>
        <Switch label={L.transparent} sub={L.transparentSub} checked={style.transparent} onChange={(transparent) => set({ transparent })} />
        {!style.transparent && (
          <ColorField label={L.bgColor} hideLabel value={style.bgColor} swatches={BG_SWATCHES} onChange={(bgColor) => set({ bgColor })} L={L} />
        )}
      </Group>

      <Group>
        <ChoiceGrid
          label={L.dotShape}
          value={style.dotShape}
          options={SHAPES.map((v) => ({ v, text: L[`sh_${v}`] }))}
          onChange={(dotShape) => set({ dotShape })}
          render={(v) => <ShapeGlyph shape={v} />}
        />
        <ChoiceGrid
          label={L.cornerOuter}
          value={style.cornerOuter}
          options={CORNER_OUTER.map((v) => ({ v, text: L[`co_${v}`] }))}
          onChange={(cornerOuter) => set({ cornerOuter })}
          render={(v) => <CornerGlyph outer={v} />}
        />
        <ChoiceGrid
          label={L.cornerInner}
          value={style.cornerInner}
          options={CORNER_INNER.map((v) => ({ v, text: L[`co_${v}`] }))}
          onChange={(cornerInner) => set({ cornerInner })}
          render={(v) => <CornerGlyph inner={v} />}
        />
      </Group>

      <Group title={L.ecc} sub={eccSub[style.ecc]}>
        <Segmented label={L.ecc} value={style.ecc} options={ECCS.map((e) => [e, e] as [Ecc, string])} onChange={(ecc) => set({ ecc })} />
      </Group>

      <div className={styles.row}>
        <Button onClick={onPresets}>
          <BookmarkIcon size={18} />
          {L.presets}
        </Button>
        <Button variant="ghost" onClick={onReset}>
          <ResetIcon size={18} />
          {L.resetStyle}
        </Button>
      </div>
    </div>
  );
}

export function LogoPanel({ q, L, toast }: P & { toast: (s: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState(false);
  const { style, setStyle, logoUrl } = q;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    const r = await q.setLogoFile(file);
    setErr(r === "invalid");
    if (r === "raised") toast(L.eccRaised);
  };

  return (
    <div className={styles.stack}>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/svg+xml,image/webp"
        hidden
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <Group>
        {style.logoId && logoUrl ? (
          <div className={styles.logoRow}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoUrl} alt="" className={styles.logoThumb} />
            <div className={styles.row}>
              <Button onClick={() => input.current?.click()}>{L.logoChange}</Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setStyle((s) => ({ ...s, logoId: null }));
                  toast(L.logoRemoved);
                }}
              >
                <TrashIcon size={18} />
                {L.logoRemove}
              </Button>
            </div>
          </div>
        ) : (
          <button
            className={styles.drop}
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pick(e.dataTransfer.files[0]);
            }}
          >
            <UploadIcon size={24} />
            <span className={styles.dropTitle}>{L.logoChoose}</span>
          </button>
        )}
        <Hint tone={err ? "error" : undefined}>{err ? L.logoErr : L.logoHint}</Hint>
        {style.logoId && (
          <Slider
            label={L.logoSize}
            min={0.1}
            max={0.5}
            step={0.02}
            value={style.logoSize}
            display={`${Math.round(style.logoSize * 100)}%`}
            onChange={(logoSize) => setStyle((s) => ({ ...s, logoSize }))}
          />
        )}
      </Group>
    </div>
  );
}

export function ExportPanel({
  L,
  size,
  setSize,
  name,
  setName,
  placeholder,
}: {
  L: Strings;
  size: number;
  setSize: (n: number) => void;
  name: string;
  setName: (s: string) => void;
  placeholder: string;
}) {
  return (
    <div className={styles.stack}>
      <Group>
        <span className={styles.labelOnly}>{L.pngSize}</span>
        <Segmented
          label={L.pngSize}
          value={String(size)}
          options={[
            ["512", "512"],
            ["1024", "1024"],
            ["2048", "2048"],
          ]}
          onChange={(v) => setSize(Number(v))}
        />
        <Label htmlFor="q-name">{L.fileName}</Label>
        <TextInput
          id="q-name"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={name}
          onChange={(e) => setName(e.target.value.replace(/[\\/:*?"<>|]/g, ""))}
        />
      </Group>
    </div>
  );
}
