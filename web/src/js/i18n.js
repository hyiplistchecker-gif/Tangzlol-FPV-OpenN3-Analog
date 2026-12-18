// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the page's settings and texts, put in by tools/build.mjs (no request needed).
const el = typeof document !== "undefined" ? document.getElementById("site-config") : null;
export const config = el ? JSON.parse(el.textContent) : { lang: "th", dict: {}, dev: false };
/** text of a key in the page's language; the key itself if missing (a test keeps both languages complete) */
export const t = (key) => config.dict?.[key] ?? key;
