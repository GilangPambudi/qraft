"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as store from "./db";
import { renderBlob } from "./engine";
import {
  CAPACITY,
  DEFAULT_CONTENT,
  DEFAULT_STYLE,
  byteLength,
  labelOf,
  payloadOf,
  scanReasons,
  slugOf,
  type Content,
  type QrConfig,
  type Style,
} from "./qr";
import { readBack } from "./scan";

export type ScanState = "none" | "checking" | "ok" | "bad";
export type HistoryView = store.HistoryEntry & { thumbUrl: string };

const LOGO_TYPES = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
const LOGO_MAX = 2 * 1024 * 1024;

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function rasterize(file: Blob) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    const scale = Math.min(size / (img.naturalWidth || size), size / (img.naturalHeight || size));
    const w = (img.naturalWidth || size) * scale;
    const h = (img.naturalHeight || size) * scale;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function useQraft() {
  const [content, setContent] = useState<Content>(DEFAULT_CONTENT);
  const [style, setStyle] = useState<Style>(DEFAULT_STYLE);
  const [loaded, setLoaded] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryView[]>([]);
  const [presets, setPresets] = useState<store.Preset[]>([]);
  const [storageOk, setStorageOk] = useState(true);
  const [scanResult, setScanResult] = useState<{ key: string; ok: boolean } | null>(null);
  const thumbUrls = useRef<string[]>([]);

  const payload = useMemo(() => payloadOf(content), [content]);
  const bytes = payload.kind === "ok" ? byteLength(payload.value) : 0;
  const capacity = CAPACITY[style.ecc];
  const tooLong = payload.kind === "ok" && bytes > capacity;
  const data = payload.kind === "ok" && !tooLong ? payload.value : null;
  const reasons = useMemo(() => scanReasons(style), [style]);
  const scanKey = data ? JSON.stringify([data, style, logoUrl]) : "";
  const scan: ScanState = !data ? "none" : scanResult?.key !== scanKey ? "checking" : scanResult.ok ? "ok" : "bad";

  const refreshHistory = useCallback(async () => {
    const list = await store.listHistory();
    thumbUrls.current.forEach((u) => URL.revokeObjectURL(u));
    const views = list.map((h) => ({ ...h, thumbUrl: URL.createObjectURL(h.thumb) }));
    thumbUrls.current = views.map((v) => v.thumbUrl);
    setHistory(views);
  }, []);

  const refreshPresets = useCallback(async () => {
    setPresets(await store.listPresets());
  }, []);

  useEffect(() => {
    let alive = true;
    store
      .loadDraft()
      .then((draft) => {
        if (!alive) return;
        if (draft) {
          setContent({ ...DEFAULT_CONTENT, ...draft.content, wifi: { ...DEFAULT_CONTENT.wifi, ...draft.content.wifi } });
          setStyle({ ...DEFAULT_STYLE, ...draft.style });
        }
        setLoaded(true);
        return Promise.all([refreshHistory(), refreshPresets()]);
      })
      .catch(() => {
        if (!alive) return;
        setStorageOk(false);
        setLoaded(true);
      });
    const urls = thumbUrls;
    return () => {
      alive = false;
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [refreshHistory, refreshPresets]);

  useEffect(() => {
    if (!loaded || !storageOk) return;
    const t = setTimeout(() => {
      store.saveDraft({ content, style }).catch(() => undefined);
    }, 400);
    return () => clearTimeout(t);
  }, [content, style, loaded, storageOk]);

  useEffect(() => {
    let alive = true;
    if (!style.logoId) {
      Promise.resolve().then(() => alive && setLogoUrl(null));
      return () => {
        alive = false;
      };
    }
    store
      .getLogo(style.logoId)
      .then((blob) => (blob ? blobToDataUrl(blob) : null))
      .then((url) => alive && setLogoUrl(url))
      .catch(() => alive && setLogoUrl(null));
    return () => {
      alive = false;
    };
  }, [style.logoId]);

  useEffect(() => {
    if (!data) return;
    let alive = true;
    const key = scanKey;
    const t = setTimeout(async () => {
      try {
        const png = await renderBlob(data, style, logoUrl, 400, "png");
        const text = await readBack(png);
        if (alive) setScanResult({ key, ok: text === data && reasons.length === 0 });
      } catch {
        if (alive) setScanResult({ key, ok: false });
      }
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [data, style, logoUrl, scanKey, reasons.length]);

  const prune = useCallback(async () => {
    const [h, p] = await Promise.all([store.listHistory(), store.listPresets()]);
    await store.pruneLogos(store.usedLogoIds([style, ...h.map((x) => x.config.style), ...p.map((x) => x.style)]));
  }, [style]);

  const setLogoFile = useCallback(
    async (file: File): Promise<"ok" | "raised" | "invalid"> => {
      if (!LOGO_TYPES.includes(file.type) || file.size > LOGO_MAX) return "invalid";
      try {
        const blob = file.type === "image/svg+xml" ? await rasterize(file) : file;
        const logoId = await store.putLogo(blob);
        let raised = false;
        setStyle((s) => {
          raised = s.ecc !== "H";
          return { ...s, logoId, ecc: "H" };
        });
        return raised ? "raised" : "ok";
      } catch {
        return "invalid";
      }
    },
    [],
  );

  const record = useCallback(async () => {
    if (!data) return;
    try {
      const thumb = await renderBlob(data, { ...style }, logoUrl, 160, "png");
      const config: QrConfig = { content, style };
      await store.addHistory({ id: store.newId(), config, label: labelOf(content, payload), thumb, createdAt: Date.now() });
      await refreshHistory();
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === "QuotaExceededError") return "full" as const;
      return false;
    }
  }, [data, style, logoUrl, content, payload, refreshHistory]);

  return {
    loaded,
    content,
    setContent,
    style,
    setStyle,
    payload,
    data,
    bytes,
    capacity,
    tooLong,
    reasons,
    scan,
    logoUrl,
    fileBase: slugOf(content, payload),
    storageOk,
    history,
    presets,
    setLogoFile,
    record,
    openHistory: (h: HistoryView) => {
      setContent(h.config.content);
      setStyle({ ...DEFAULT_STYLE, ...h.config.style });
    },
    deleteHistory: async (id: string) => {
      await store.deleteHistory(id);
      await refreshHistory();
      prune();
    },
    clearHistory: async () => {
      await store.clearHistory();
      await refreshHistory();
      prune();
    },
    savePreset: async (name: string) => {
      await store.savePreset({ id: store.newId(), name: name.slice(0, 40), style, updatedAt: Date.now() });
      await refreshPresets();
    },
    deletePreset: async (id: string) => {
      await store.deletePreset(id);
      await refreshPresets();
      prune();
    },
  };
}

export type Qraft = ReturnType<typeof useQraft>;
