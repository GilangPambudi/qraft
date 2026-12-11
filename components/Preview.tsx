"use client";

import { useEffect, useRef } from "react";
import type QRCodeStyling from "qr-code-styling";
import { loadEngine, toOptions } from "@/lib/engine";
import { fmt, type Strings } from "@/lib/i18n";
import type { Qraft } from "@/lib/useQraft";
import { AlertIcon, CheckIcon, CopyIcon, DownloadIcon, LockIcon, ShareIcon } from "./Icons";
import styles from "./Preview.module.css";

export type ExportAction = "png" | "svg" | "copy" | "share";

export function Preview({
  q,
  L,
  onScan,
  onAction,
  busy,
}: {
  q: Qraft;
  L: Strings;
  onScan: () => void;
  onAction: (a: ExportAction) => void;
  busy: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const inst = useRef<QRCodeStyling | null>(null);
  const { data, style, logoUrl, payload, scan } = q;

  useEffect(() => {
    if (!data) return;
    let alive = true;
    loadEngine().then((Q) => {
      if (!alive || !box.current) return;
      const opts = toOptions(data, style, logoUrl, 320);
      if (!inst.current) {
        inst.current = new Q(opts);
        box.current.replaceChildren();
        inst.current.append(box.current);
      } else {
        inst.current.update(opts);
        if (!box.current.firstChild) inst.current.append(box.current);
      }
    });
    return () => {
      alive = false;
    };
  }, [data, style, logoUrl]);

  const off = !data || busy;

  return (
    <section className={styles.card} aria-label={L.preview}>
      <div className={styles.stage} data-transparent={style.transparent}>
        <div ref={box} className={styles.qr} hidden={!data} />
        {!data && (
          <div className={styles.placeholder}>
            {q.loaded && <p>{payload.kind === "wifiError" ? L.wifiNeedPass : q.tooLong ? L.exportErr : L.emptyPreview}</p>}
          </div>
        )}
      </div>

      <div className={styles.meta} hidden={payload.kind !== "ok"}>
        {data ? (
          <button className={styles.badge} data-state={scan} onClick={onScan}>
            {scan === "ok" ? <CheckIcon size={14} /> : scan === "bad" ? <AlertIcon size={14} /> : <span className={styles.spin} />}
            {scan === "ok" ? L.scanOk : scan === "bad" ? L.scanBad : L.scanChecking}
          </button>
        ) : (
          <span />
        )}
        {payload.kind === "ok" && (
          <span className={styles.bytes} data-over={q.tooLong}>
            {q.tooLong
              ? fmt(L.tooLong, { n: (q.bytes - q.capacity).toLocaleString() })
              : fmt(L.bytesLeft, { n: (q.capacity - q.bytes).toLocaleString() })}
          </span>
        )}
      </div>

      <div className={styles.actions}>
        <button className={styles.primary} disabled={off} onClick={() => onAction("png")}>
          <DownloadIcon size={18} />
          {L.downloadPng}
        </button>
        <div className={styles.secondary}>
          <button disabled={off} onClick={() => onAction("svg")}>
            <DownloadIcon size={18} />
            SVG
          </button>
          <button disabled={off} onClick={() => onAction("copy")} aria-label={L.copyImage}>
            <CopyIcon size={18} />
            {L.copyShort}
          </button>
          <button className={styles.share} disabled={off} onClick={() => onAction("share")}>
            <ShareIcon size={18} />
            {L.share}
          </button>
        </div>
      </div>

      <p className={styles.privacy}>
        <LockIcon size={16} />
        {L.privacy}
      </p>
    </section>
  );
}
