import { useThemeStore } from "../store/themeStore";

interface ThemeToggleProps {
    className: string;
}

function SunIcon() {
    return (
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <circle cx="12" cy="12" r="4" fill="currentColor" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
    );
}

function MoonIcon() {
    return (
        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
            <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" />
        </svg>
    );
}

export default function ThemeToggle({ className }: ThemeToggleProps) {
    const theme = useThemeStore((state) => state.theme);
    const toggleTheme = useThemeStore((state) => state.toggleTheme);
    const isDark = theme === "dark";

    return (
        <button
            type="button"
            role="switch"
            aria-checked={isDark}
            aria-label="Dark theme"
            className={`${className} theme-toggle-item`}
            onClick={toggleTheme}
        >
            <span>Theme</span>
            <span className={`theme-switch${isDark ? " on" : ""}`} aria-hidden="true">
                <span className="theme-switch-knob">
                    {isDark ? <MoonIcon /> : <SunIcon />}
                </span>
            </span>
        </button>
    );
}
