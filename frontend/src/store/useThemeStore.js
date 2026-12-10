import { create } from "zustand";
import { DEFAULT_THEME, THEMES } from "../constants";

const THEME_STORAGE_KEY = "chat-theme";
const VALID_THEMES = new Set(THEMES);

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved && VALID_THEMES.has(saved) ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
};

/** Zustand store managing active DaisyUI theme persistence. */
export const useThemeStore = create((set) => ({
  theme: getInitialTheme(),
  setTheme: (theme) => {
    const nextTheme = VALID_THEMES.has(theme) ? theme : DEFAULT_THEME;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
    set({ theme: nextTheme });
  },
}));
