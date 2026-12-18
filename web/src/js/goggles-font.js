// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: draws text the way the goggles would, from goggles-atlas.json (the pixels of
// upstream's n3_ui_font.h plus our Thai). Pure functions: the web preview paints the result on a canvas,
// the tests compare it with the C renderer (goggles/thai/test_n3_thai.c).
import { shape, cutOk } from "./thai-shape.js";

function unpack(b64, n) {
  const bin = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = (bin.charCodeAt(i >> 1) >> (4 * (i & 1))) & 15;
  return out;
}

export class GogglesFont {
  /** atlas: the parsed goggles-atlas.json */
  constructor(atlas) {
    this.sizes = atlas.sizes.map((s) => ({ px: s.px, latin: s.latin, thai: s.thai, metrics: s.metrics, cache: new Map() }));
  }

  /** glyph of a shaped { form, cp } at size 0..2, or null */
  glyph(size, g) {
    const s = this.sizes[size];
    const key = g.form * 0x200000 + g.cp;
    if (s.cache.has(key)) return s.cache.get(key);
    let e = null;
    if (g.cp >= 0x0e00 && g.cp <= 0x0e7f) e = s.thai[g.form * 128 + (g.cp - 0x0e00)] ?? s.thai[g.cp - 0x0e00];
    else e = s.latin[g.cp];
    const out = e ? { w: e[0], h: e[1], adv: e[2], x: e[3], y: e[4], cov: unpack(e[5], e[0] * e[1]) } : null;
    s.cache.set(key, out);
    return out;
  }

  /** width of text in display pixels; what has no glyph counts as "?" */
  width(size, text) {
    let w = 0;
    for (const g of shape(text)) w += (this.glyph(size, g) ?? this.glyph(size, { form: 0, cp: 63 })).adv;
    return w;
  }

  /** text shortened with "..." where Thai allows a cut, to at most maxPx */
  fit(size, text, maxPx) {
    if (this.width(size, text) <= maxPx) return text;
    const cps = Array.from(text, (c) => c.codePointAt(0));
    const dots = this.width(size, "...");
    for (let n = cps.length - 1; n > 0; n--) {
      if (!cutOk(cps, n)) continue;
      const head = String.fromCodePoint(...cps.slice(0, n));
      if (this.width(size, head) + dots <= maxPx) return head + "...";
    }
    return "...";
  }

  /** ink extent of text relative to the baseline: { top, bottom } (top negative) */
  extent(size, text) {
    let top = 0, bottom = 0;
    for (const g of shape(text)) {
      const e = this.glyph(size, g);
      if (!e || !e.w) continue;
      top = Math.min(top, e.y);
      bottom = Math.max(bottom, e.y + e.h);
    }
    return { top, bottom };
  }

  /** draw text with the pen on the baseline at (x, y) into an 8-bit coverage buffer; returns the pen x after it */
  draw(buf, stride, height, size, x, y, text) {
    for (const g of shape(text)) {
      const e = this.glyph(size, g) ?? this.glyph(size, { form: 0, cp: 63 });
      for (let r = 0; r < e.h; r++) {
        const py = y + e.y + r;
        if (py < 0 || py >= height) continue;
        for (let c = 0; c < e.w; c++) {
          const px = x + e.x + c;
          if (px < 0 || px >= stride) continue;
          const v = e.cov[r * e.w + c] * 17;
          if (v > buf[py * stride + px]) buf[py * stride + px] = v;
        }
      }
      x += e.adv;
    }
    return x;
  }
}
