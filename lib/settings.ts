"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Lang } from "./i18n";

export type Theme = "system" | "light" | "dark";

const THEME_KEY = "qraft.theme";
const LANG_KEY = "qraft.lang";
const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function getTheme(): Theme {
  const t = read(THEME_KEY);
  return t === "light" || t === "dark" ? t : "system";
}

function getLang(): Lang {
  return read(LANG_KEY) === "id" ? "id" : "en";
}

export function applyTheme(theme: Theme) {
  const dark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function useSettings() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "system" as Theme);
  const lang = useSyncExternalStore(subscribe, getLang, () => "en" as Lang);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.classList.remove("lang-wait");
  }, [lang]);

  return {
    theme,
    lang,
    setTheme: (t: Theme) => write(THEME_KEY, t),
    setLang: (l: Lang) => write(LANG_KEY, l),
  };
}

export const themeBootScript = `(function(){try{if(typeof navigator.share!=="function")document.documentElement.classList.add("no-share");var t=localStorage.getItem("${THEME_KEY}")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";var l=localStorage.getItem("${LANG_KEY}");if(l==="id"){var h=document.documentElement;h.lang="id";h.classList.add("lang-wait");setTimeout(function(){h.classList.remove("lang-wait")},1500)}}catch(e){}})();`;
