"use client";

import { useEffect, useState } from "react";
import { CloseIcon } from "./Icons";
import styles from "./Sheet.module.css";

type SheetProps = {
  title: string;
  closeLabel: string;
  onClose: () => void;
  side?: "auto" | "right";
  children: React.ReactNode;
};

export function Sheet({ title, closeLabel, onClose, side = "auto", children }: SheetProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className={styles.root} data-open={open} data-side={side}>
      <div className={styles.scrim} onClick={onClose} />
      <div className={styles.panel} role="dialog" aria-modal="true" aria-label={title}>
        <div className={styles.head}>
          <h2 className={styles.title}>{title}</h2>
          <button className={styles.close} onClick={onClose} aria-label={closeLabel}>
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
