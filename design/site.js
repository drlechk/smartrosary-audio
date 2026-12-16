// Generated from src/main.ts. Run npm run compile after editing.
"use strict";
(() => {
  // src/project-links.ts
  var projectLabels = {
    "en": [
      "Privacy",
      "About us"
    ],
    "de": [
      "Datenschutz",
      "\xDCber uns"
    ],
    "pl": [
      "Prywatno\u015B\u0107",
      "O nas"
    ],
    "fr": [
      "Confidentialit\xE9",
      "\xC0 propos"
    ],
    "es": [
      "Privacidad",
      "Sobre nosotros"
    ],
    "pt": [
      "Privacidade",
      "Sobre n\xF3s"
    ],
    "it": [
      "Privacy",
      "Chi siamo"
    ],
    "la": [
      "De notitiis privatis",
      "De nobis"
    ]
  };
  function projectLinks() {
    const language = document.documentElement.lang.toLowerCase().split("-")[0] || "en";
    const page = ["en", "pl", "de", "fr", "pt", "es"].includes(language) ? language : "en";
    const labels = projectLabels[language] ?? projectLabels.en;
    const base = "https://drlechk.github.io/smartrosary/";
    for (const group of document.querySelectorAll(".sr-project-links")) {
      const links = group.querySelectorAll("a");
      for (const [i, prefix] of ["", "privacy-", "about-"].entries()) {
        const link = links[i];
        if (!link) continue;
        link.textContent = ["Smart Rosary", ...labels][i];
        link.href = base + prefix + page + ".html";
        link.hreflang = page;
      }
    }
  }
  addEventListener("DOMContentLoaded", () => {
    projectLinks();
    new MutationObserver(projectLinks).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  });

  // src/language-links.ts
  function localizeLinks() {
    const root = document.documentElement;
    const lang = root.lang.split("-")[0];
    if (!lang || !/^(de|en|pl|es|fr|pt|it|la)$/.test(lang)) return;
    for (const anchor of document.querySelectorAll("a[href]:not([download])")) {
      if (anchor.getAttribute("href")?.startsWith("#")) continue;
      const url = new URL(anchor.href, location.href);
      const published = url.hostname === "drlechk.github.io" && /^\/smartrosary(?:-(?:dashboard|web-installer|howto|history-editor|intentions(?:-editor)?|audio))?\//.test(url.pathname);
      const local = root.dataset.site === "landing-page" && url.origin === location.origin;
      if (!(published || local) || !/(?:\/|\.html)$/.test(url.pathname)) continue;
      url.searchParams.set(url.pathname.includes("/smartrosary-audio/") ? "ui" : "lang", lang);
      if (anchor.href !== url.href) anchor.href = url.href;
    }
    const current = new URL(location.href);
    const parameter = root.dataset.site === "audio" ? "ui" : "lang";
    if (current.searchParams.has(parameter) && current.searchParams.get(parameter) !== lang) {
      current.searchParams.set(parameter, lang);
      try {
        history.replaceState(history.state, "", current);
      } catch {
      }
    }
  }
  window.addEventListener("DOMContentLoaded", () => setTimeout(() => {
    new MutationObserver(localizeLinks).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    localizeLinks();
  }, 0));
  window.addEventListener("pageshow", localizeLinks);

  // src/theme.ts
  var modes = {
    en: ["Light mode", "Dark mode"],
    pl: ["Tryb jasny", "Tryb ciemny"],
    de: ["Heller Modus", "Dunkler Modus"],
    fr: ["Mode clair", "Mode sombre"],
    es: ["Modo claro", "Modo oscuro"],
    pt: ["Modo claro", "Modo escuro"],
    it: ["Modalit\xE0 chiara", "Modalit\xE0 scura"],
    la: ["Modus clarus", "Modus obscurus"]
  };
  function locale() {
    const language = document.documentElement.lang.split("-")[0] ?? "";
    return Object.hasOwn(modes, language) ? language : "en";
  }
  function translated(render) {
    render(locale());
    new MutationObserver(() => render(locale())).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"]
    });
  }
  function enableTheme() {
    const root = document.documentElement;
    const previous = document.querySelector("#themeToggle");
    const button = document.querySelector("#sr-mode");
    if (!button) return;
    const preference = matchMedia("(prefers-color-scheme: dark)");
    const key = "dashboard-theme";
    let saved = null;
    try {
      saved = localStorage.getItem(key);
    } catch {
    }
    if (saved !== "light" && saved !== "dark") saved = null;
    let dark = false;
    function refreshLabel(lang) {
      if (!button) return;
      button.title = modes[lang][dark ? 0 : 1];
      button.setAttribute("aria-label", button.title);
      button.textContent = dark ? "\u2600" : "\u263E";
    }
    function apply() {
      dark = saved ? saved === "dark" : preference.matches;
      const mode = dark ? "dark" : "light";
      root.dataset.srTheme = mode;
      root.dataset.theme = mode;
      root.classList.toggle("theme-light", !dark);
      document.body.classList.toggle("theme-light", !dark);
      document.body.classList.toggle("dark", dark);
      refreshLabel(locale());
      document.dispatchEvent(new CustomEvent("sr-theme", { detail: mode }));
    }
    apply();
    previous?.setAttribute("hidden", "");
    button.hidden = false;
    translated(refreshLabel);
    button.addEventListener("click", () => {
      saved = dark ? "light" : "dark";
      try {
        localStorage.setItem(key, saved);
      } catch {
      }
      apply();
    });
    preference.addEventListener("change", () => {
      if (!saved) apply();
    });
  }

  // src/main.ts
  addEventListener("DOMContentLoaded", enableTheme);
})();
