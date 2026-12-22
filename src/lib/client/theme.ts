import { useSyncExternalStore } from "react";

export type AppTheme = "light" | "dark";

const storageKey = "app-theme";
const themeChangeEvent = "app-theme-change";

function getThemeCookie(): AppTheme | undefined {
  const themeCookie = document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${storageKey}=`));
  const value = themeCookie?.slice(storageKey.length + 1);
  return value === "light" || value === "dark" ? value : undefined;
}

export function getAppTheme(): AppTheme {
  const storedTheme = window.localStorage.getItem(storageKey);
  if (storedTheme === "light" || storedTheme === "dark") {
    return storedTheme;
  }

  return getThemeCookie() ?? "dark";
}

export function persistAppThemeCookie(theme: AppTheme) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${storageKey}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

function subscribeToTheme(onStoreChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) {
      document.documentElement.classList.toggle(
        "dark",
        getAppTheme() === "dark",
      );
      onStoreChange();
    }
  };

  window.addEventListener(themeChangeEvent, onStoreChange);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener(themeChangeEvent, onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function setAppTheme(theme: AppTheme) {
  window.localStorage.setItem(storageKey, theme);
  persistAppThemeCookie(theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
  window.dispatchEvent(new Event(themeChangeEvent));
}

export function useAppTheme(serverSnapshot: AppTheme = "dark") {
  return useSyncExternalStore(
    subscribeToTheme,
    getAppTheme,
    () => serverSnapshot,
  );
}
