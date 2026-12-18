// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the same Thai rules as goggles/thai/n3_thai.h, for the web preview of the goggles menu.
// Both are checked against goggles/thai/vectors.tsv. A shaped glyph is { form, cp }; form 0 for anything not Thai.
export const FORMS = ["PLAIN", "HIGH", "LEFT", "HIGHLEFT", "DROP", "NOTAIL"];
export const F = { PLAIN: 0, HIGH: 1, LEFT: 2, HIGHLEFT: 3, DROP: 4, NOTAIL: 5 };

export const isUpper = (c) => c === 0x0e31 || (c >= 0x0e34 && c <= 0x0e37) || c === 0x0e47 || c === 0x0e4d;
export const isTone = (c) => c >= 0x0e48 && c <= 0x0e4c;
export const isLower = (c) => c >= 0x0e38 && c <= 0x0e3a;
const isTall = (c) => c === 0x0e1b || c === 0x0e1d || c === 0x0e1f || c === 0x0e2c;
const isDesc = (c) => c === 0x0e0e || c === 0x0e0f;
const isTail = (c) => c === 0x0e0d || c === 0x0e10;
const isConsonant = (c) => c >= 0x0e01 && c <= 0x0e2e;
export const isMark = (c) => isUpper(c) || isTone(c) || isLower(c) || c === 0x0e4e;

/** The glyphs to draw for text, in order. */
export function shape(text) {
  const cps = Array.from(text, (ch) => ch.codePointAt(0));
  const out = [];
  let base = 0, upper = false;
  for (let i = 0; i < cps.length; i++) {
    const c = cps[i], next = cps[i + 1] ?? 0;
    if (c < 0x0e01 || c > 0x0e5b) { base = 0; upper = false; out.push({ form: 0, cp: c }); continue; }
    const tall = isTall(base);
    if (c === 0x0e33) {
      upper = true;
      out.push({ form: tall ? F.LEFT : F.PLAIN, cp: 0x0e4d }, { form: F.PLAIN, cp: 0x0e32 });
    } else if (isUpper(c)) {
      upper = true;
      out.push({ form: tall ? F.LEFT : F.PLAIN, cp: c });
    } else if (isTone(c)) {
      const high = upper || next === 0x0e33;
      out.push({ form: tall ? (high ? F.HIGHLEFT : F.LEFT) : (high ? F.HIGH : F.PLAIN), cp: c });
    } else if (isLower(c)) {
      out.push({ form: isDesc(base) ? F.DROP : F.PLAIN, cp: c });
    } else if (c === 0x0e4e) {
      out.push({ form: tall ? F.LEFT : F.PLAIN, cp: c });
    } else {
      base = isConsonant(c) ? c : 0;
      upper = false;
      out.push({ form: isTail(c) && isLower(next) ? F.NOTAIL : F.PLAIN, cp: c });
    }
  }
  return out;
}

/** The notation of vectors.tsv: "0E01 H:0E48 ..." */
export function notation(glyphs) {
  const pre = { 1: "H:", 2: "L:", 3: "HL:", 4: "D:", 5: "N:" };
  return glyphs.map((g) => (pre[g.form] ?? "") + g.cp.toString(16).toUpperCase().padStart(4, "0")).join(" ");
}

/** May a text be cut just before code point index i (never inside a letter with its marks, never after a leading vowel)? */
export function cutOk(cps, i) {
  if (i <= 0 || i >= cps.length) return true;
  const c = cps[i], before = cps[i - 1];
  if (isMark(c) || c === 0x0e30 || c === 0x0e32 || c === 0x0e33 || c === 0x0e45) return false;
  return !(before >= 0x0e40 && before <= 0x0e44);
}
