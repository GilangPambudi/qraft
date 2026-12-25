"use client";

import { useEffect, useState } from "react";

export const PULL_LIMIT = 72;
const RESIST = 0.45;
const MAX = 104;

export function usePullRefresh(enabled: boolean) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let start: { x: number; y: number; on: boolean } | null = null;
    let now = 0;

    const onStart = (e: TouchEvent) => {
      const el = e.target as HTMLElement;
      if (e.touches.length !== 1 || window.scrollY > 0 || el.closest('textarea, input[type="range"]')) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false };
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      if (!start.on) {
        if (dy <= 0 || Math.abs(dx) > dy || !e.cancelable) {
          start = null;
          return;
        }
        start.on = true;
      }
      // keeps the browser from scrolling, so the indicator follows the finger
      if (e.cancelable) e.preventDefault();
      now = Math.max(0, Math.min(MAX, (dy - 10) * RESIST));
      setPull(now);
    };
    const onEnd = (e: TouchEvent) => {
      if (!start) return;
      start = null;
      if (e.type === "touchend" && now >= PULL_LIMIT) {
        setRefreshing(true);
        setPull(PULL_LIMIT);
        // long enough for the draft (saved after 400ms) to be written
        setTimeout(() => location.reload(), 600);
      } else setPull(0);
      now = 0;
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [enabled]);

  return { pull, refreshing };
}
