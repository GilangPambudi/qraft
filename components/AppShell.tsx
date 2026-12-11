"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { renderBlob } from "@/lib/engine";
import { fmt, T, type Lang } from "@/lib/i18n";
import { usePwa } from "@/lib/pwa";
import { DEFAULT_STYLE } from "@/lib/qr";
import { useSettings, type Theme } from "@/lib/settings";
import { isRefractive } from "@/lib/glass";
import { useGlassSettings } from "@/lib/glassSettings";
import { useGlass } from "@/lib/useGlass";
import { GlassSettingsPanel } from "./GlassSettingsPanel";
import { useQraft, type HistoryView } from "@/lib/useQraft";
import {
  ChevronIcon,
  DownloadIcon,
  HistoryIcon,
  ImageIcon,
  LinkIcon,
  PaletteIcon,
  SettingsIcon,
  TrashIcon,
} from "./Icons";
import { toast as sonner } from "sonner";
import { Dialog } from "./Overlays";
import { Toaster } from "./Toaster";
import { ContentPanel, ExportPanel, LogoPanel, StylePanel } from "./Panels";
import { Preview, type ExportAction } from "./Preview";
import { Sheet } from "./Sheet";
import { Button, TextInput } from "./ui";
import styles from "./AppShell.module.css";

type SheetKind = "settings" | "about" | "history" | "presets" | "scan" | "glass" | null;
type DialogKind = "clear" | "reset" | null;

const TAB_ICONS = [LinkIcon, PaletteIcon, ImageIcon, DownloadIcon];
const WIDE = "(min-width: 768px)";

const noop = () => () => {};

function subscribeWide(cb: () => void) {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AppShell() {
  const { theme, setTheme, lang, setLang } = useSettings();
  const L = T[lang];
  const q = useQraft();
  const pwa = usePwa();
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);

  const [tab, setTab] = useState(0);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [pngSize, setPngSize] = useState(1024);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [width, setWidth] = useState(390);
  const [heights, setHeights] = useState<number[]>([0, 0, 0, 0]);

  const viewport = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLElement | null)[]>([]);
  const gesture = useRef<{ x: number; y: number; t: number; on: boolean; w: number } | null>(null);
  const blockClick = useRef(false);

  const toast = useCallback((text: string, tone: "ok" | "error" = "ok") => {
    if (tone === "error") sonner.error(text);
    else sonner.success(text);
  }, []);
  const closeSheet = useCallback(() => setSheet(null), []);
  const closeDialog = useCallback(() => setDialog(null), []);

  const { glass, setGlass, applyPreset, resetGlass } = useGlassSettings();
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  useGlass(headerRef, glass, wide);
  useGlass(navRef, glass, !wide);
  const refractive = useSyncExternalStore(noop, isRefractive, () => true);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setWidth(el.clientWidth || 1);
      setHeights(panelRefs.current.map((p) => p?.offsetHeight ?? 0));
    });
    ro.observe(el);
    panelRefs.current.forEach((p) => p && ro.observe(p));
    return () => ro.disconnect();
  }, []);

  const tabs = [L.tabContent, L.tabStyle, L.tabLogo, L.tabExport];
  const pos = Math.max(0, Math.min(3, tab - drag / width));
  const base = fileName.trim() || q.fileBase;

  const runAction = async (a: ExportAction) => {
    if (!q.data || busy) return;
    setBusy(true);
    try {
      if (a === "png" || a === "svg") {
        const blob = await renderBlob(q.data, q.style, q.logoUrl, a === "png" ? pngSize : 1024, a);
        const name = `${base}.${a}`;
        save(blob, name);
        toast(fmt(L.saved, { f: name }));
      } else if (a === "copy") {
        try {
          const png = renderBlob(q.data, q.style, q.logoUrl, pngSize, "png");
          await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
          toast(L.copied);
        } catch {
          toast(L.copyFailed, "error");
          return;
        }
      } else {
        if (typeof navigator.share !== "function") {
          toast(L.shareUnsupported, "error");
          return;
        }
        const blob = await renderBlob(q.data, q.style, q.logoUrl, pngSize, "png");
        const file = new File([blob], `${base}.png`, { type: "image/png" });
        try {
          if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Qraft" });
          else await navigator.share({ text: q.data });
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") return;
          toast(L.copyFailed, "error");
          return;
        }
      }
      if (q.storageOk) {
        const r = await q.record();
        if (r === "full") toast(L.storageFull, "error");
      }
    } finally {
      setBusy(false);
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (window.matchMedia(WIDE).matches) return;
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    gesture.current = { x: e.clientX, y: e.clientY, t: performance.now(), on: false, w: width };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        g.on = true;
        g.x = e.clientX;
        g.t = performance.now();
        setDragging(true);
      } else if (Math.abs(dy) > 12) {
        gesture.current = null;
      }
      return;
    }
    let d = e.clientX - g.x;
    if ((tab === 0 && d > 0) || (tab === 3 && d < 0)) d *= 0.3;
    setDrag(d);
  };

  const onPointerUp = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g || !g.on) return;
    const v = drag / Math.max(performance.now() - g.t, 1);
    let next = tab;
    if (drag < -g.w * 0.22 || v < -0.45) next = Math.min(3, tab + 1);
    else if (drag > g.w * 0.22 || v > 0.45) next = Math.max(0, tab - 1);
    blockClick.current = true;
    setTimeout(() => {
      blockClick.current = false;
    }, 80);
    setDragging(false);
    setDrag(0);
    setTab(next);
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (blockClick.current) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const themes: [Theme, string][] = [
    ["system", L.system],
    ["light", L.light],
    ["dark", L.dark],
  ];
  const langs: [Lang, string][] = [
    ["en", "English"],
    ["id", "Indonesia"],
  ];

  const panels = [
    <ContentPanel key="c" q={q} L={L} />,
    <StylePanel key="s" q={q} L={L} onPresets={() => setSheet("presets")} onReset={() => setDialog("reset")} />,
    <LogoPanel key="l" q={q} L={L} toast={toast} />,
    <ExportPanel key="e" L={L} size={pngSize} setSize={setPngSize} name={fileName} setName={setFileName} placeholder={q.fileBase} />,
  ];

  const timeOf = (t: number) => {
    return new Date(t).toLocaleString(lang === "id" ? "id-ID" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
  };

  const openEntry = (h: HistoryView) => {
    q.openHistory(h);
    setSheet(null);
    toast(L.opened);
  };

  const preview = (
    <Preview q={q} L={L} busy={busy} onScan={() => setSheet("scan")} onAction={runAction} />
  );

  return (
    <div className={styles.app}>
      {glass.scrollEdge && (
        <>
          <div className={styles.edgeTop} aria-hidden="true" />
          <div className={styles.edgeBottom} aria-hidden="true" />
        </>
      )}
      <header ref={headerRef} className={styles.header}>
        <div className={styles.headerInner}>
        <div className={styles.wordmark}>
          Qraft<span className={styles.dot}>.</span>
        </div>
        <div className={styles.headerActions}>
          <button className={styles.iconButton} onClick={() => setSheet("history")} aria-label={L.history}>
            <HistoryIcon />
            <span className={styles.wideOnly}>{L.history}</span>
          </button>
          <button className={styles.iconButton} onClick={() => setSheet("settings")} aria-label={L.settings}>
            <SettingsIcon />
            <span className={styles.wideOnly}>{L.settings}</span>
          </button>
        </div>
        </div>
      </header>

      <main className={styles.main}>
        <aside className={styles.aside}>{preview}</aside>
        <div
          ref={viewport}
          className={styles.viewport}
          style={{ height: heights[tab] ? heights[tab] : undefined }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClickCapture={onClickCapture}
        >
          <div
            className={styles.track}
            style={{ transform: `translateX(calc(${-tab * 25}% + ${drag}px))`, transition: dragging ? "none" : undefined }}
          >
            {tabs.map((label, i) => {
              const Icon = TAB_ICONS[i];
              const hidden = !wide && i !== tab;
              return (
                <section
                  key={label}
                  ref={(el) => {
                    panelRefs.current[i] = el;
                  }}
                  className={styles.panel}
                  aria-label={label}
                  aria-hidden={hidden || undefined}
                  inert={hidden && !dragging}
                >
                  <h2 className={styles.sectionTitle}>
                    <Icon size={20} />
                    {label}
                  </h2>
                  {panels[i]}
                </section>
              );
            })}
          </div>
        </div>
      </main>

      <nav ref={navRef} className={styles.bottomNav} aria-label={L.sections}>
        <span
          className={styles.indicator}
          style={{ transform: `translateX(${pos * 100}%)`, transition: dragging ? "none" : undefined }}
        />
        {tabs.map((label, i) => {
          const Icon = TAB_ICONS[i];
          const active = Math.round(pos) === i;
          return (
            <button
              key={label}
              className={styles.tabButton}
              data-active={active}
              aria-current={active ? "page" : undefined}
              onClick={() => setTab(i)}
            >
              <span className={styles.tabTarget}>
                <Icon />
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {sheet === "settings" && (
        <Sheet title={L.settings} closeLabel={L.close} onClose={closeSheet}>
          <p className={styles.label}>{L.theme}</p>
          <div className={styles.segmented} role="radiogroup" aria-label={L.theme}>
            {themes.map(([value, label]) => (
              <button key={value} role="radio" className={styles.segment} data-active={theme === value} aria-checked={theme === value} onClick={() => setTheme(value)}>
                {label}
              </button>
            ))}
          </div>
          <p className={styles.label}>{L.language}</p>
          <div className={styles.segmented} role="radiogroup" aria-label={L.language}>
            {langs.map(([value, label]) => (
              <button key={value} role="radio" className={styles.segment} data-active={lang === value} aria-checked={lang === value} onClick={() => setLang(value)}>
                {label}
              </button>
            ))}
          </div>
          <div className={styles.rows}>
            {pwa.canInstall && (
              <button className={styles.row} onClick={pwa.install}>
                <span className={styles.rowText}>
                  <span>{L.install}</span>
                  <small>{L.installSub}</small>
                </span>
                <ChevronIcon />
              </button>
            )}
            <div className={styles.row} data-static="true">
              <span className={styles.rowText}>
                <span>{L.offline}</span>
                <small>{pwa.offlineReady ? L.offlineSub : L.offlinePending}</small>
              </span>
            </div>
            <button className={styles.row} onClick={() => setSheet("glass")}>
              <span className={styles.rowText}>
                <span>{L.glass}</span>
                <small>{L.glassSub}</small>
              </span>
              <ChevronIcon />
            </button>
            <button className={styles.row} onClick={() => setSheet("about")}>
              <span className={styles.rowText}>
                <span>{L.about}</span>
                <small>{L.aboutSub}</small>
              </span>
              <ChevronIcon />
            </button>
          </div>
        </Sheet>
      )}

      {sheet === "glass" && (
        <Sheet title={L.glass} description={L.glassSub} closeLabel={L.close} onClose={closeSheet} live>
          <GlassSettingsPanel
            L={L}
            glass={glass}
            refractive={refractive}
            setGlass={setGlass}
            applyPreset={applyPreset}
            resetGlass={resetGlass}
          />
        </Sheet>
      )}

      {sheet === "about" && (
        <Sheet title={L.about} closeLabel={L.close} onClose={closeSheet}>
          <p className={styles.para}>{L.about1}</p>
          <p className={styles.para}>{L.about2}</p>
          <p className={styles.para}>{L.about3}</p>
          <p className={styles.para}>
            {L.licence} ·{" "}
            <a href="https://github.com/GilangPambudi/qraft" target="_blank" rel="noreferrer">
              {L.source}
            </a>
          </p>
        </Sheet>
      )}

      {sheet === "history" && (
        <Sheet
          title={L.history}
          description={q.storageOk ? fmt(L.historyNote, { n: q.history.length }) : L.historyBlocked}
          closeLabel={L.close}
          onClose={closeSheet}
          footer={
            q.history.length > 0 ? (
              <Button variant="ghost" className={styles.dangerText} onClick={() => setDialog("clear")}>
                <TrashIcon size={18} />
                {L.clearAll}
              </Button>
            ) : undefined
          }
        >
          {q.history.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>{L.historyEmptyT}</p>
              <p className={styles.para}>{L.historyEmptyB}</p>
            </div>
          ) : (
            <ul className={styles.list}>
              {q.history.map((h) => (
                <li key={h.id} className={styles.item}>
                  <button className={styles.itemMain} onClick={() => openEntry(h)} aria-label={`${L.open} ${h.label}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={h.thumbUrl} alt="" className={styles.thumb} />
                    <span className={styles.itemText}>
                      <span className={styles.itemLabel}>{h.label}</span>
                      <small>
                        {h.config.content.type === "wifi" ? L.typeWifi : h.config.content.type === "text" ? L.typeText : L.typeLink} · {timeOf(h.createdAt)}
                      </small>
                    </span>
                  </button>
                  <button
                    className={styles.itemDel}
                    aria-label={`${L.del} ${h.label}`}
                    onClick={async () => {
                      await q.deleteHistory(h.id);
                      toast(L.deleted);
                    }}
                  >
                    <TrashIcon size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}

      {sheet === "presets" && (
        <Sheet title={L.presets} description={L.presetsSub} closeLabel={L.close} onClose={closeSheet}>
          <form
            className={styles.presetForm}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!presetName.trim()) return;
              await q.savePreset(presetName.trim());
              setPresetName("");
              toast(L.presetSaved);
            }}
          >
            <TextInput aria-label={L.presetName} placeholder={L.presetName} value={presetName} maxLength={40} onChange={(e) => setPresetName(e.target.value)} />
            <Button variant="primary" type="submit" disabled={!presetName.trim() || !q.storageOk}>
              {L.save}
            </Button>
          </form>
          {q.presets.length === 0 ? (
            <p className={styles.para}>{L.presetsEmpty}</p>
          ) : (
            <ul className={styles.list}>
              {q.presets.map((p) => (
                <li key={p.id} className={styles.item}>
                  <button
                    className={styles.itemMain}
                    onClick={() => {
                      q.setStyle({ ...DEFAULT_STYLE, ...p.style });
                      setSheet(null);
                      toast(L.presetApplied);
                    }}
                  >
                    <span
                      className={styles.presetDot}
                      style={{ background: p.style.gradient ? p.style.gradientFrom : p.style.dotColor, outlineColor: p.style.transparent ? "var(--border)" : p.style.bgColor }}
                    />
                    <span className={styles.itemText}>
                      <span className={styles.itemLabel}>{p.name}</span>
                      <small>{L.apply}</small>
                    </span>
                  </button>
                  <button
                    className={styles.itemDel}
                    aria-label={`${L.del} ${p.name}`}
                    onClick={async () => {
                      await q.deletePreset(p.id);
                      toast(L.presetDeleted);
                    }}
                  >
                    <TrashIcon size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}

      {sheet === "scan" && (
        <Sheet title={L.scanT} closeLabel={L.close} onClose={closeSheet}>
          {q.scan === "ok" ? (
            <p className={styles.para}>{L.scanOkB}</p>
          ) : (
            <>
              {q.scan === "bad" && q.reasons.length === 0 && <p className={styles.para}>{L.scanFail}</p>}
              <ul className={styles.reasons}>
                {q.reasons.map((r) => (
                  <li key={r}>{L[`r_${r}`]}</li>
                ))}
              </ul>
              <div className={styles.fixes}>
                {(q.reasons.includes("lowEcc") || (q.scan === "bad" && q.style.ecc !== "H")) && (
                  <Button onClick={() => q.setStyle((s) => ({ ...s, ecc: "H" }))}>{L.fixEcc}</Button>
                )}
                {q.reasons.includes("logoBig") && <Button onClick={() => q.setStyle((s) => ({ ...s, logoSize: 0.3 }))}>{L.fixLogo}</Button>}
                {(q.reasons.includes("lowContrast") || q.reasons.includes("inverted")) && (
                  <Button onClick={() => q.setStyle((s) => ({ ...s, gradient: false, dotColor: "#000000", bgColor: "#ffffff", transparent: false }))}>
                    {L.fixColor}
                  </Button>
                )}
              </div>
            </>
          )}
          <p className={styles.note}>{L.scanNote}</p>
        </Sheet>
      )}

      {dialog === "clear" && (
        <Dialog
          title={L.clearT}
          body={fmt(L.clearB, { n: q.history.length })}
          cancel={L.cancel}
          confirm={L.delAll}
          closeLabel={L.close}
          onCancel={closeDialog}
          onConfirm={async () => {
            setDialog(null);
            await q.clearHistory();
            toast(L.cleared);
          }}
        />
      )}

      {dialog === "reset" && (
        <Dialog
          title={L.resetT}
          body={L.resetB}
          cancel={L.cancel}
          confirm={L.reset}
          closeLabel={L.close}
          onCancel={closeDialog}
          onConfirm={() => {
            setDialog(null);
            q.setStyle(DEFAULT_STYLE);
            toast(L.resetDone);
          }}
        />
      )}

      <Toaster theme={theme} />
    </div>
  );
}
