"use client";

import { Toaster as Sonner } from "sonner";
import type { Theme } from "@/lib/settings";

export function Toaster({ theme }: { theme: Theme }) {
  return (
    <Sonner
      theme={theme}
      position="top-right"
      richColors
      duration={3200}
      offset={{ top: 88, right: "max(32px, calc((100vw - 1200px) / 2 + 24px))" }}
      mobileOffset={16}
      style={
        {
          "--normal-bg": "var(--bg)",
          "--normal-border": "var(--border)",
          "--normal-text": "var(--ink)",
          "--success-bg": "var(--ok-bg)",
          "--success-border": "var(--ok)",
          "--success-text": "var(--ok)",
          "--error-bg": "var(--error-bg)",
          "--error-border": "var(--error)",
          "--error-text": "var(--error)",
          "--warning-bg": "var(--warn-bg)",
          "--warning-border": "var(--warn)",
          "--warning-text": "var(--warn)",
          "--info-bg": "var(--badge)",
          "--info-border": "var(--badge-border)",
          "--info-text": "var(--accent)",
          "--border-radius": "16px",
        } as React.CSSProperties
      }
      toastOptions={{
        style: {
          fontFamily: "var(--font-figtree), Arial, sans-serif",
          fontSize: "14px",
          boxShadow: "var(--shadow-lg)",
        },
      }}
    />
  );
}
