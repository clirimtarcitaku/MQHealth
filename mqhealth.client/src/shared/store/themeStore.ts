import { create } from "zustand";

export type Theme = "dark" | "light";

const STORAGE_KEY = "mqhealth-theme";

function readStoredTheme(): Theme {
    try {
        return localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
    } catch {
        return "dark";
    }
}

function applyTheme(theme: Theme) {
    document.documentElement.dataset.theme = theme;

    try {
        localStorage.setItem(STORAGE_KEY, theme);
    } catch {
        // Storage unavailable (private mode etc.) — theme still applies for this session.
    }
}

interface ThemeState {
    theme: Theme;
    toggleTheme: () => void;
}

const initialTheme = readStoredTheme();
document.documentElement.dataset.theme = initialTheme;

export const useThemeStore =
    create<ThemeState>((set, get) => ({
        theme: initialTheme,

        toggleTheme: () => {
            const next: Theme = get().theme === "dark" ? "light" : "dark";
            applyTheme(next);
            set({ theme: next });
        },
    }));
