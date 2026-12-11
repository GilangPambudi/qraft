"use client";

import { useEffect, useRef, useState } from "react";
import { AlertIcon, CheckIcon, CloseIcon } from "./Icons";
import styles from "./Overlays.module.css";

export function Dialog({
  title,
  body,
  cancel,
  confirm,
  onCancel,
  onConfirm,
  closeLabel,
}: {
  title: string;
  body: string;
  cancel: string;
  confirm: string;
  onCancel: () => void;
  onConfirm: () => void;
  closeLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const cancelRef = useRef(onCancel);
  useEffect(() => {
    cancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cancelRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className={styles.dialogRoot} data-open={open}>
      <div className={styles.scrim} onClick={onCancel} />
      <div className={styles.dialog} role="alertdialog" aria-modal="true" aria-label={title}>
        <div className={styles.dialogHead}>
          <h2 className={styles.dialogTitle}>{title}</h2>
          <button className={styles.x} onClick={onCancel} aria-label={closeLabel}>
            <CloseIcon size={18} />
          </button>
        </div>
        <p className={styles.dialogBody}>{body}</p>
        <div className={styles.dialogFoot}>
          <button className={styles.danger} onClick={onConfirm} autoFocus>
            {confirm}
          </button>
          <button className={styles.outline} onClick={onCancel}>
            {cancel}
          </button>
        </div>
      </div>
    </div>
  );
}

export type ToastData = { id: number; text: string; tone: "ok" | "error" | "info"; action?: { label: string; run: () => void } };

export function Toasts({ items, onDone }: { items: ToastData[]; onDone: (id: number) => void }) {
  return (
    <div className={styles.toasts} aria-live="polite">
      {items.map((t) => (
        <Toast key={t.id} t={t} onDone={onDone} />
      ))}
    </div>
  );
}

function Toast({ t, onDone }: { t: ToastData; onDone: (id: number) => void }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const a = requestAnimationFrame(() => setShown(true));
    const b = setTimeout(() => setShown(false), t.action ? 8000 : 3200);
    const c = setTimeout(() => onDone(t.id), t.action ? 8300 : 3500);
    return () => {
      cancelAnimationFrame(a);
      clearTimeout(b);
      clearTimeout(c);
    };
  }, [t, onDone]);
  return (
    <div className={styles.toast} data-tone={t.tone} data-shown={shown} role="status">
      {t.tone === "error" ? <AlertIcon size={16} /> : <CheckIcon size={16} />}
      <span className={styles.toastText}>{t.text}</span>
      {t.action && (
        <button
          className={styles.toastAction}
          onClick={() => {
            t.action?.run();
            onDone(t.id);
          }}
        >
          {t.action.label}
        </button>
      )}
    </div>
  );
}
