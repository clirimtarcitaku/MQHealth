// Runs before the app renders so the page never flashes the wrong theme.
// A separate file (not inline) so the Content-Security-Policy can forbid inline scripts.
try {
    document.documentElement.dataset.theme =
        localStorage.getItem("mqhealth-theme") === "light" ? "light" : "dark";
} catch {
    document.documentElement.dataset.theme = "dark";
}
