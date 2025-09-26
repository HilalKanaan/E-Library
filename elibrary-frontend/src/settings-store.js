// src/settings-store.js
const KEY = "elibrary.settings.v1";

const DEFAULTS = {
  // Appearance
  theme: "system",           // "light" | "dark" | "system"
  compact: false,            // tighter paddings

  // Home rows toggles
  rows: { recs: true, popular: true, new: true, following: true },

  // Recommendations
  recs: { enabled: true, genres: [] },  // genres are strings you decide

  // Notifications
  notifications: { enabled: true, pollSeconds: 30 }, // affects bell polling

  // Privacy
  privacy: { publicProfile: false },

  // Data / local prefs
  home: { cardsPerStep: 3 }, // row chevrons step
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw);
    return merge(DEFAULTS, parsed);
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

function merge(base, override) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const k of Object.keys(override || {})) {
    if (
      base?.[k] &&
      typeof base[k] === "object" &&
      !Array.isArray(base[k]) &&
      typeof override[k] === "object" &&
      !Array.isArray(override[k])
    ) {
      out[k] = merge(base[k], override[k]);
    } else {
      out[k] = override[k];
    }
  }
  return out;
}

/* ---- Appearance helpers ---- */
export function applyTheme(theme) {
  const choice = theme ?? loadSettings().theme;
  let resolved = choice;
  if (choice === "system") {
    resolved = window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  document.documentElement.setAttribute("data-theme", resolved);
}

export function applyCompact(compact) {
  const on = typeof compact === "boolean" ? compact : loadSettings().compact;
  document.documentElement.classList.toggle("compact-ui", on);
}
