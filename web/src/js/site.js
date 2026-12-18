// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: on every page. Marks the current menu entry and registers the service worker,
// whose scope is the site's own path only (never the rest of tangzlol-fpv.com).
import { config } from "./i18n.js";

const page = document.body.dataset.page;
for (const a of document.querySelectorAll(".nav a")) if (a.dataset.nav === page) a.setAttribute("aria-current", "page");

if ("serviceWorker" in navigator && !config.dev && location.protocol === "https:") {
  navigator.serviceWorker.register(config.base + "sw.js", { scope: config.base }).catch(() => {});
}
