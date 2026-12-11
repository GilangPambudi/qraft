"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon } from "./Icons";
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

