import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { QrConfig, Style } from "./qr";

export type HistoryEntry = { id: string; config: QrConfig; label: string; thumb: Blob; createdAt: number };
export type Preset = { id: string; name: string; style: Style; updatedAt: number };
export type LogoRecord = { logoId: string; blob: Blob; mime: string };

interface QraftDB extends DBSchema {
  history: { key: string; value: HistoryEntry; indexes: { createdAt: number } };
  presets: { key: string; value: Preset };
  logos: { key: string; value: LogoRecord };
  draft: { key: string; value: { config: QrConfig; savedAt: number } };
}

export const HISTORY_LIMIT = 200;

let dbp: Promise<IDBPDatabase<QraftDB>> | null = null;

export function db() {
  if (!dbp) {
    dbp = openDB<QraftDB>("qraft", 1, {
      upgrade(d) {
        d.createObjectStore("history", { keyPath: "id" }).createIndex("createdAt", "createdAt");
        d.createObjectStore("presets", { keyPath: "id" });
        d.createObjectStore("logos", { keyPath: "logoId" });
        d.createObjectStore("draft");
      },
    });
    dbp.catch(() => {
      dbp = null;
    });
  }
  return dbp;
}

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export async function loadDraft() {
  const d = await db();
  return (await d.get("draft", "current"))?.config ?? null;
}

export async function saveDraft(config: QrConfig) {
  const d = await db();
  await d.put("draft", { config, savedAt: Date.now() }, "current");
}

export async function listHistory() {
  const d = await db();
  return (await d.getAllFromIndex("history", "createdAt")).reverse();
}

export async function addHistory(entry: HistoryEntry) {
  const d = await db();
  const tx = d.transaction("history", "readwrite");
  const key = JSON.stringify(entry.config);
  const all = await tx.store.getAll();
  await Promise.all(all.filter((h) => JSON.stringify(h.config) === key).map((h) => tx.store.delete(h.id)));
  await tx.store.put(entry);
  let count = await tx.store.count();
  let cursor = await tx.store.index("createdAt").openCursor();
  while (cursor && count > HISTORY_LIMIT) {
    await cursor.delete();
    count--;
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function deleteHistory(id: string) {
  const d = await db();
  await d.delete("history", id);
}

export async function clearHistory() {
  const d = await db();
  await d.clear("history");
}

export async function listPresets() {
  const d = await db();
  return (await d.getAll("presets")).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function savePreset(p: Preset) {
  const d = await db();
  await d.put("presets", p);
}

export async function deletePreset(id: string) {
  const d = await db();
  await d.delete("presets", id);
}

export async function putLogo(blob: Blob) {
  const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const logoId = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
  const d = await db();
  await d.put("logos", { logoId, blob, mime: blob.type });
  return logoId;
}

export async function getLogo(logoId: string) {
  const d = await db();
  return (await d.get("logos", logoId))?.blob ?? null;
}

export async function pruneLogos(keep: Set<string>) {
  const d = await db();
  const ids = await d.getAllKeys("logos");
  await Promise.all(ids.filter((id) => !keep.has(id)).map((id) => d.delete("logos", id)));
}

export function usedLogoIds(styles: Style[]) {
  return new Set(styles.map((s) => s.logoId).filter((id): id is string => !!id));
}
