"use client";

import { useSyncExternalStore } from "react";
import {
  THEME_CHANGE_EVENT,
  resolveTheme,
  storeTheme,
  type Theme,
} from "@/lib/theme";
import styles from "./ThemeToggle.module.css";

function subscribe(callback: () => void): () => void {
  const query = window.matchMedia?.("(prefers-color-scheme: dark)");
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  query?.addEventListener?.("change", callback);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
    query?.removeEventListener?.("change", callback);
  };
}

function getSnapshot(): Theme {
  const applied = document.documentElement.dataset.theme;
  return applied === "light" || applied === "dark" ? applied : resolveTheme();
}

function getServerSnapshot(): Theme {
  return "light";
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const next: Theme = theme === "dark" ? "light" : "dark";

  function toggle() {
    document.documentElement.dataset.theme = next;
    storeTheme(next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  return (
    <button
      type="button"
      className={styles.button}
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
    >
      <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
    </button>
  );
}
