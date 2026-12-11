"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { T, type Lang } from "@/lib/i18n";
import { useSettings, type Theme } from "@/lib/settings";
import {
  ChevronIcon,
  DownloadIcon,
  HistoryIcon,
  ImageIcon,
  LinkIcon,
  LockIcon,
  PaletteIcon,
  SettingsIcon,
} from "./Icons";
import { Sheet } from "./Sheet";
import styles from "./AppShell.module.css";

type SheetKind = "settings" | "about" | "history" | null;

const TAB_ICONS = [LinkIcon, PaletteIcon, ImageIcon, DownloadIcon];

export function AppShell() {
  const { theme, setTheme, lang, setLang } = useSettings();
  const L = T[lang];
  const [tab, setTab] = useState(0);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number; t: number; on: boolean; w: number } | null>(null);
  const blockClick = useRef(false);

  const [width, setWidth] = useState(390);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width || 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const tabs = [L.tabContent, L.tabStyle, L.tabLogo, L.tabExport];
  const notes = [L.contentSoon, L.styleSoon, L.logoSoon, L.exportSoon];
  const pos = Math.max(0, Math.min(3, tab - drag / width));

  const onPointerDown = (e: React.PointerEvent) => {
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

  const closeSheet = useCallback(() => setSheet(null), []);

  const trackStyle = {
    transform: `translateX(calc(${-tab * 25}% + ${drag}px))`,
    transition: dragging ? "none" : undefined,
  };
  const indicatorStyle = {
    transform: `translateX(${pos * 100}%)`,
    transition: dragging ? "none" : undefined,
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

  const tabButtons = (variant: "top" | "bottom") =>
    tabs.map((label, i) => {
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
          {variant === "bottom" && <Icon />}
          <span>{label}</span>
        </button>
      );
    });

  return (
    <div className={styles.app}>
      <header className={styles.header}>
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
      </header>

      <main className={styles.main}>
        <section className={styles.previewCard} aria-label={L.preview}>
          <div className={styles.qrBox}>
            <p className={styles.emptyText}>{L.emptyPreview}</p>
          </div>
          <p className={styles.privacy}>
            <LockIcon size={16} />
            {L.privacy}
          </p>
        </section>

        <div className={styles.panels}>
          <nav className={styles.topTabs} aria-label={L.sections}>
            <span className={styles.indicator} style={indicatorStyle} />
            {tabButtons("top")}
          </nav>
          <div
            ref={viewport}
            className={styles.viewport}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onClickCapture={onClickCapture}
          >
            <div className={styles.track} style={trackStyle}>
              {tabs.map((label, i) => (
                <section key={label} className={styles.panel} aria-label={label} aria-hidden={i !== tab}>
                  <div className={styles.group}>
                    <h2 className={styles.groupTitle}>{label}</h2>
                    <p className={styles.groupNote}>{notes[i]}</p>
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>

      <nav className={styles.bottomNav} aria-label={L.sections}>
        <span className={styles.indicator} style={indicatorStyle} />
        {tabButtons("bottom")}
      </nav>

      {sheet === "settings" && (
        <Sheet title={L.settings} closeLabel={L.close} onClose={closeSheet}>
          <p className={styles.label}>{L.theme}</p>
          <div className={styles.segmented} role="group" aria-label={L.theme}>
            {themes.map(([value, label]) => (
              <button
                key={value}
                className={styles.segment}
                data-active={theme === value}
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className={styles.label}>{L.language}</p>
          <div className={styles.segmented} role="group" aria-label={L.language}>
            {langs.map(([value, label]) => (
              <button
                key={value}
                className={styles.segment}
                data-active={lang === value}
                aria-pressed={lang === value}
                onClick={() => setLang(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <button className={styles.row} onClick={() => setSheet("about")}>
            <span>{L.about}</span>
            <ChevronIcon />
          </button>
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
        <Sheet title={L.history} closeLabel={L.close} onClose={closeSheet} side="right">
          <p className={styles.para}>{L.historySoon}</p>
        </Sheet>
      )}
    </div>
  );
}
