"use client";

import type { Strings } from "@/lib/i18n";
import { PULL_LIMIT, usePullRefresh } from "@/lib/usePullRefresh";
import { ResetIcon } from "./Icons";
import styles from "./PullRefresh.module.css";

export function PullRefresh({ L, enabled }: { L: Strings; enabled: boolean }) {
  const { pull, refreshing } = usePullRefresh(enabled);
  const progress = Math.min(1, pull / PULL_LIMIT);
  return (
    <div
      className={styles.pull}
      role="status"
      data-moving={pull > 0 && !refreshing}
      style={{ transform: `translate(-50%, ${pull}px)`, opacity: progress }}
    >
      {refreshing ? (
        <span className={styles.spin} role="img" aria-label={L.refreshing} />
      ) : (
        <span className={styles.icon} data-ready={progress === 1} style={{ transform: `rotate(${progress * -270}deg)` }}>
          <ResetIcon />
        </span>
      )}
    </div>
  );
}
