// Pāḷi Terms: light / dark mode switch
// Loaded in <head> so the chosen theme is applied before the page is drawn.
// The first time, the theme follows the computer's setting; after a click,
// the choice is remembered in this browser.

(function () {
    const KEY = "pali-terms-theme";
    const root = document.documentElement;
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

    function saved() {
        try { return localStorage.getItem(KEY); } catch (e) { return null; }
    }

    function current() {
        return saved() || (systemDark.matches ? "dark" : "light");
    }

    function apply(theme) {
        root.setAttribute("data-theme", theme);
        const button = document.getElementById("theme-toggle");
        if (button) {
            const dark = theme === "dark";
            button.setAttribute("aria-pressed", String(dark));
            button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
            button.title = dark ? "Switch to light mode" : "Switch to dark mode";
        }
    }

    apply(current());

    // Follow the computer's setting until the reader makes a choice.
    systemDark.addEventListener("change", () => {
        if (!saved()) apply(current());
    });

    const SUN = '<svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><g stroke-linecap="round"><line x1="12" y1="1.5" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22.5"/><line x1="1.5" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22.5" y2="12"/><line x1="4.6" y1="4.6" x2="6.3" y2="6.3"/><line x1="17.7" y1="17.7" x2="19.4" y2="19.4"/><line x1="4.6" y1="19.4" x2="6.3" y2="17.7"/><line x1="17.7" y1="6.3" x2="19.4" y2="4.6"/></g></svg>';
    const MOON = '<svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>';

    document.addEventListener("DOMContentLoaded", () => {
        // Put the switch in the header navigation; pages without one get it
        // fixed in the top-right corner.
        let nav = document.querySelector(".site-nav");
        if (!nav) {
            nav = document.createElement("div");
            nav.className = "theme-toggle-corner";
            document.body.append(nav);
        }

        const button = document.createElement("button");
        button.type = "button";
        button.id = "theme-toggle";
        button.className = "theme-toggle";
        button.innerHTML = '<span class="theme-track">' + SUN + MOON + '<span class="theme-knob"></span></span>';
        button.addEventListener("click", () => {
            const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
            try { localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
            apply(next);
        });
        nav.append(button);
        apply(current());
    });
})();
