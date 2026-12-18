// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the install hand-off helper. The install itself runs in the official OpenN3Display
// Windows app, which holds the root channel this project does not build. This file only helps you verify the
// package you downloaded, on your own PC: it reads the file you pick, computes its SHA-256 in the browser, and
// compares it with the checksum you paste from the official source. It never touches the goggles and sends
// nothing anywhere (no network: the hash is computed locally).
import { t } from "./i18n.js";

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

// Read an expected SHA-256 the way people really paste one, without ever turning a bad paste into a false match.
// Accepts: a bare 64-hex digest (any case, spaces/colons/hyphens between groups), a "sha256:" / "SHA-256:" prefix,
// or a SHA256SUMS line ("<64hex>  filename" or "<64hex> *filename"). Returns one of:
//   {state:"empty"}       nothing typed yet
//   {state:"incomplete"}  only hex so far, still shorter than 64 — wait, do not judge
//   {state:"invalid"}     has non-hex characters or the wrong length: reject, never silently repair
//   {state:"ok", hash}    exactly 64 hex characters (lowercased)
export function parseHash(raw) {
  const typed = String(raw ?? "").trim();
  if (!typed) return { state: "empty" };
  if (/[\r\n]/.test(typed)) return { state: "invalid" }; // one digest only: never pick a line out of several
  if (/^s(?:h(?:a(?:-?(?:2(?:5(?:6)?)?)?)?)?)?$/i.test(typed)) return { state: "incomplete" }; // still typing "sha256"
  const s = typed.replace(/^sha-?256\s*[:=]?\s*/i, ""); // strip an optional label, not the digits of one
  if (!s) return { state: "incomplete" }; // the label alone, digest not pasted yet
  const sums = s.match(/^([0-9a-f]{64})\s+\*?(\S.*)$/i); // a SHA256SUMS line: digest, whitespace, filename
  // a real filename starts with a name character and has something besides hex and separators;
  // "<hex> - <hex>" or "<hex> <hex>" is two digests, not a SHA256SUMS line
  if (sums) return /^[^\s:,;-]/.test(sums[2]) && /[^0-9a-f\s:-]/i.test(sums[2]) ? { state: "ok", hash: sums[1].toLowerCase() } : { state: "invalid" };
  const clean = s.replace(/[\s:-]/g, ""); // allow only spaces/colons/hyphens as separators inside the digest
  if (!clean) return { state: "invalid" }; // separators only
  if (/^[0-9a-f]{64}$/i.test(clean)) return { state: "ok", hash: clean.toLowerCase() };
  if (/^[0-9a-f]+$/i.test(clean) && clean.length < 64) return { state: "incomplete" };
  return { state: "invalid" };
}

function setup() {
  const file = document.getElementById("pkg-file");
  if (!file) return; // only the app page has the verifier
  const out = document.getElementById("pkg-hash");
  const expected = document.getElementById("pkg-expected");
  const match = document.getElementById("pkg-match");
  let current = "";
  let job = 0; // guards against a slow earlier file overwriting a newer pick

  const compare = () => {
    const p = parseHash(expected.value);
    if (p.state === "empty" || p.state === "incomplete") { match.hidden = true; return; }
    if (p.state === "invalid") {
      match.hidden = false;
      match.textContent = t("install.verify.badformat");
      match.className = "msg bad";
      return;
    }
    if (!current) { match.hidden = true; return; }
    const ok = p.hash === current;
    match.hidden = false;
    match.textContent = ok ? t("install.verify.match") : t("install.verify.nomatch");
    match.className = "msg " + (ok ? "ok" : "bad");
  };

  file.addEventListener("change", async () => {
    const id = ++job;
    match.hidden = true;
    current = "";
    const f = file.files && file.files[0];
    if (!f) { out.hidden = true; compare(); return; } // keep a bad-format warning visible without a file
    out.hidden = false;
    out.textContent = t("install.verify.working");
    try {
      const buf = await f.arrayBuffer();
      if (id !== job) return; // a newer file was picked: skip hashing this one
      const digest = await crypto.subtle.digest("SHA-256", buf);
      if (id !== job) return; // a newer file was picked while this one was hashing
      current = toHex(digest);
      out.textContent = `${f.name} · ${(f.size / 1048576).toFixed(1)} MB\nSHA-256: ${current}`;
      compare();
    } catch {
      if (id !== job) return;
      out.textContent = t("install.verify.error");
      compare();
    }
  });
  expected.addEventListener("input", compare);
}

if (typeof document !== "undefined") setup();
