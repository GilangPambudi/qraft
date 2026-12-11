"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "./Icons";
import styles from "./Overlays.module.css";

export function Modal({
  title,
  onClose,
  closeLabel,
  role = "dialog",
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  closeLabel: string;
  role?: "dialog" | "alertdialog";
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  return createPortal(
    <div className={styles.dialogRoot} data-open={open}>
      <div className={styles.scrim} onClick={onClose} />
      <div className={styles.dialog} role={role} aria-modal="true" aria-label={title}>
        <div className={styles.dialogHead}>
          <h2 className={styles.dialogTitle}>{title}</h2>
          <button className={styles.x} onClick={onClose} aria-label={closeLabel}>
            <CloseIcon size={18} />
          </button>
        </div>
        <div className={styles.dialogBody}>{children}</div>
        <div className={styles.dialogFoot}>{footer}</div>
      </div>
    </div>,
    document.body,
  );
}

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
  return (
    <Modal
      title={title}
      onClose={onCancel}
      closeLabel={closeLabel}
      role="alertdialog"
      footer={
        <>
          <button className={styles.danger} onClick={onConfirm} autoFocus>
            {confirm}
          </button>
          <button className={styles.outline} onClick={onCancel}>
            {cancel}
          </button>
        </>
      }
    >
      <p className={styles.text}>{body}</p>
    </Modal>
  );
}

export { styles as overlayStyles };
