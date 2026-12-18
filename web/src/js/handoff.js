// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the install hand-off helper. The install itself runs in the official OpenN3Display
// Windows app, which holds the root channel this project does not build. This file only helps you verify the
// package you downloaded, on your own PC: it reads the file you pick, computes its SHA-256 in the browser, and
// compares it with the checksum you paste from the official source. It never touches the goggles and sends
// nothing anywhere (no network: the hash is computed locally).
import { t } from "./i18n.js";

const $ = (id) => document.getElementById(id);
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const normHash = (s) => s.toLowerCase().replace(/[^0-9a-f]/g, "");

function setup() {
  const file = $("pkg-file");
  if (!file) return; // only the app page has the verifier
  const out = $("pkg-hash");
  const expected = $("pkg-expected");
  const match = $("pkg-match");
  let current = "";

  const compare = () => {
    const want = normHash(expected.value);
    if (!current || want.length < 64) { match.hidden = true; return; }
    const ok = want === current;
    match.hidden = false;
    match.textContent = ok ? t("install.verify.match") : t("install.verify.nomatch");
    match.className = "msg " + (ok ? "ok" : "bad");
  };

  file.addEventListener("change", async () => {
    match.hidden = true;
    current = "";
    const f = file.files && file.files[0];
    if (!f) { out.hidden = true; return; }
    out.hidden = false;
    out.textContent = t("install.verify.working");
    try {
      const digest = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
      current = toHex(digest);
      out.textContent = `${f.name} · ${(f.size / 1048576).toFixed(1)} MB\nSHA-256: ${current}`;
      compare();
    } catch {
      out.textContent = t("install.verify.error");
    }
  });
  expected.addEventListener("input", compare);
}

setup();
