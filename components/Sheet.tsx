"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon } from "./Icons";
import styles from "./Sheet.module.css";

type SheetProps = {
  title: string;
  description?: string;
  closeLabel: string;
  onClose: () => void;
  footer?: React.ReactNode;
  live?: boolean;
  children: React.ReactNode;
};

export function Sheet({ title, description, closeLabel, onClose, footer, live, children }: SheetProps) {
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState(0);
  const start = useRef<{ y: number; t: number } | null>(null);
  const closing = useRef(false);

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  const dismiss = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
    setTimeout(() => close.current(), 300);
  };
  const dismissRef = useRef(dismiss);
  useEffect(() => {
    dismissRef.current = dismiss;
  });

  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismissRef.current();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  const onDown = (e: React.PointerEvent) => {
    start.current = { y: e.clientY, t: performance.now() };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    setDrag(Math.max(0, e.clientY - start.current.y));
  };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const d = Math.max(0, e.clientY - s.y);
    const v = d / Math.max(performance.now() - s.t, 1);
    setDrag(0);
    if (d > 120 || v > 0.6) dismiss();
  };

  return (
    <div className={styles.root} data-open={open} data-live={live || undefined}>
      <div className={styles.scrim} onClick={dismiss} />
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={drag ? { transform: `translateY(${drag}px)`, transition: "none" } : undefined}
      >
        <div
          className={styles.handleArea}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <span className={styles.handle} />
        </div>
        <div className={styles.head}>
          <div>
            <h2 className={styles.title}>{title}</h2>
            {description && <p className={styles.description}>{description}</p>}
          </div>
          <button className={styles.close} onClick={dismiss} aria-label={closeLabel}>
            <CloseIcon />
          </button>
        </div>
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>
  );
}
