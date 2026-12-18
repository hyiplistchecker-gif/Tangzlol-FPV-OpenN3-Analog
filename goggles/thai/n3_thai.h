/* SPDX-License-Identifier: GPL-3.0-or-later */
/* OpenN3 Mod Tangzlol_FPV: Thai text for the N3 analog menu and HUD (prototype, not yet on the goggles).
 *
 * Upstream (OpenN3Display v0.4.2, n3_ui_draw.h) draws ASCII from n3_ui_font.h one glyph after another. Thai needs
 * three more things, all here and all without a shaping engine or any allocation:
 *   1. UTF-8 decoding (the strings stay plain C strings);
 *   2. positional forms of marks, chosen by n3_th_next() from the letter before and the one after
 *      (the forms are extra slots of n3_ui_font_th.h: the same pixels at another offset);
 *   3. a cut that never separates a mark or a following vowel from its letter (n3_th_fit).
 * Marks have no advance, so a text is still measured and drawn glyph after glyph: the cost per letter is one
 * table look-up more than upstream's, and nothing changes for text without Thai.
 * Same rules as web/src/js/thai-shape.js; both are checked against vectors.tsv. */
#ifndef N3_THAI_H
#define N3_THAI_H
#include <stddef.h>
#include <stdint.h>
#include <string.h>
#include "n3_ui_font_th.h"

#define N3_TH_ID 0xF0000u /* a shaped Thai glyph: N3_TH_ID + slot; anything else is its own code point */

static inline uint32_t n3_utf8(const char **s)
{
    const unsigned char *p = (const unsigned char *)*s;
    uint32_t c = p[0];
    int n = c < 0x80 ? 1 : (c >> 5) == 6 ? 2 : (c >> 4) == 14 ? 3 : (c >> 3) == 30 ? 4 : 0;
    if (!n) { *s += 1; return 0xFFFDu; }
    if (n > 1) c &= 0x3Fu >> (n - 1);
    for (int i = 1; i < n; i++) {
        if ((p[i] & 0xC0) != 0x80) { *s += i; return 0xFFFDu; }
        c = c << 6 | (p[i] & 0x3Fu);
    }
    *s += n;
    /* overlong forms, UTF-16 surrogates and values past U+10FFFF are not text */
    if ((n == 2 && c < 0x80) || (n == 3 && c < 0x800) || (n == 4 && c < 0x10000) || (c >= 0xD800 && c <= 0xDFFF) || c > 0x10FFFFu)
        return 0xFFFDu;
    return c;
}

static inline int n3_th_upper(uint32_t c) { return c == 0x0E31 || (c >= 0x0E34 && c <= 0x0E37) || c == 0x0E47 || c == 0x0E4D; }
static inline int n3_th_tone(uint32_t c) { return c >= 0x0E48 && c <= 0x0E4C; }
static inline int n3_th_lower(uint32_t c) { return c >= 0x0E38 && c <= 0x0E3A; }
static inline int n3_th_tall(uint32_t c) { return c == 0x0E1B || c == 0x0E1D || c == 0x0E1F || c == 0x0E2C; }
static inline int n3_th_desc(uint32_t c) { return c == 0x0E0E || c == 0x0E0F; }
static inline int n3_th_tail(uint32_t c) { return c == 0x0E0D || c == 0x0E10; }
static inline int n3_th_consonant(uint32_t c) { return c >= 0x0E01 && c <= 0x0E2E; }
static inline int n3_th_mark(uint32_t c) { return n3_th_upper(c) || n3_th_tone(c) || n3_th_lower(c) || c == 0x0E4E; }

typedef struct {
    uint32_t base;    /* the consonant the marks sit on; 0: none */
    int upper;        /* an upper vowel or nikhahit is already above it */
    int am;           /* the SARA AA that follows a decomposed SARA AM is still to come */
} n3_th_state;

static inline uint32_t n3_th_id(int form, uint32_t c) { return N3_TH_ID + (uint32_t)form * 128u + (c - 0x0E00u); }

/* The next glyph of *s to draw, or 0 at the end. */
static inline uint32_t n3_th_next(const char **s, n3_th_state *st)
{
    if (st->am) { st->am = 0; return n3_th_id(N3_TH_PLAIN, 0x0E32); }
    if (!**s) return 0;
    uint32_t c = n3_utf8(s);
    const char *peek = *s;
    uint32_t next = *peek ? n3_utf8(&peek) : 0;
    if (c < 0x0E01 || c > 0x0E5B) { st->base = 0; st->upper = 0; return c; }
    const int tall = n3_th_tall(st->base);
    if (c == 0x0E33) {              /* SARA AM: NIKHAHIT over the letter, then SARA AA */
        st->upper = 1; st->am = 1;
        return n3_th_id(tall ? N3_TH_LEFT : N3_TH_PLAIN, 0x0E4D);
    }
    if (n3_th_upper(c)) { st->upper = 1; return n3_th_id(tall ? N3_TH_LEFT : N3_TH_PLAIN, c); }
    if (n3_th_tone(c)) {
        const int high = st->upper || next == 0x0E33;
        return n3_th_id(tall ? (high ? N3_TH_HIGHLEFT : N3_TH_LEFT) : (high ? N3_TH_HIGH : N3_TH_PLAIN), c);
    }
    if (n3_th_lower(c)) return n3_th_id(n3_th_desc(st->base) ? N3_TH_DROP : N3_TH_PLAIN, c);
    if (c == 0x0E4E) return n3_th_id(tall ? N3_TH_LEFT : N3_TH_PLAIN, c);
    st->base = n3_th_consonant(c) ? c : 0;
    st->upper = 0;
    if (n3_th_tail(c) && n3_th_lower(next)) return n3_th_id(N3_TH_NOTAIL, c);
    return n3_th_id(N3_TH_PLAIN, c);
}

/* The glyph of a shaped id at size 0..2 and the coverage array it points into; NULL: no glyph. */
static inline const ui_glyph *n3_th_glyph(int size, uint32_t id, const uint32_t **bits)
{
    const ui_glyph *g = NULL;
    if (id >= N3_TH_ID && id < N3_TH_ID + N3_TH_SLOTS) {
        g = &ui_font_th[size][id - N3_TH_ID];
        *bits = ui_font_th_bits;
        if (!g->w && !g->adv) {   /* a form the atlas has no own entry for: the plain glyph */
            g = &ui_font_th[size][(id - N3_TH_ID) % 128u];
            if (!g->w && !g->adv) return NULL;
        }
        return g;
    }
    *bits = ui_font_bits;
    if (id >= 32 && id <= 126) return &ui_font[size][id - 32];
    if (id == 0x2039 || id == 0x203A) return &ui_font[size][95 + (id - 0x2039)];
    return NULL;
}

/* Width of s at size 0..2 in display pixels; what has no glyph counts as '?'. */
static inline int n3_th_width(int size, const char *s)
{
    n3_th_state st = { 0 };
    const uint32_t *bits;
    int w = 0;
    for (uint32_t id; (id = n3_th_next(&s, &st));) {
        const ui_glyph *g = n3_th_glyph(size, id, &bits);
        w += g ? g->adv : ui_font[size]['?' - 32].adv;
    }
    return w;
}

/* 1 if a text may be cut just before byte at (never inside a letter with its marks or before a following vowel,
 * never after a leading vowel). */
static inline int n3_th_cut_ok(const char *s, size_t at)
{
    if (at == 0 || !s[at]) return 1;
    if (((unsigned char)s[at] & 0xC0) == 0x80) return 0;
    const char *p = s + at;
    uint32_t c = n3_utf8(&p);
    if (n3_th_mark(c) || c == 0x0E30 || c == 0x0E32 || c == 0x0E33 || c == 0x0E45) return 0;
    size_t b = at - 1;
    while (b > 0 && ((unsigned char)s[b] & 0xC0) == 0x80) b--;
    p = s + b;
    uint32_t before = n3_utf8(&p);
    return !(before >= 0x0E40 && before <= 0x0E44);
}

/* Copies s to out (cap bytes with its NUL), shortened with "..." at a place n3_th_cut_ok allows, to at most
 * max_px. A text that does not fit in cap is shortened the same way, never cut inside a character. Returns out. */
static inline char *n3_th_fit(int size, const char *s, int max_px, char *out, size_t cap)
{
    if (!cap) return out;
    const size_t len = strlen(s);
    size_t n = len;
    if (n >= cap) { n = cap - 1; while (n > 0 && !n3_th_cut_ok(s, n)) n--; }
    memcpy(out, s, n);
    out[n] = 0;
    if (n == len && n3_th_width(size, out) <= max_px) return out;
    const int dots = n3_th_width(size, "...");
    while (n > 0 && (n + 4 > cap || n3_th_width(size, out) + dots > max_px)) {
        do n--; while (n > 0 && !n3_th_cut_ok(s, n));
        out[n] = 0;
    }
    if (n + 4 <= cap) memcpy(out + n, "...", 4);
    return out;
}

/* Draws s with its pen on the baseline at (x, y) into an 8-bit coverage buffer (offline renderer and tests);
 * returns the pen's x after it. Coverage 0..15 is scaled to 0..255 and the brighter value is kept. */
static inline int n3_th_draw(uint8_t *buf, int stride, int height, int size, int x, int y, const char *s)
{
    n3_th_state st = { 0 };
    const uint32_t *bits;
    for (uint32_t id; (id = n3_th_next(&s, &st));) {
        const ui_glyph *g = n3_th_glyph(size, id, &bits);
        if (!g) g = &ui_font[size]['?' - 32], bits = ui_font_bits;
        for (int r = 0; r < g->h; r++) {
            const int py = y + g->y + r;
            if (py < 0 || py >= height) continue;
            for (int c = 0; c < g->w; c++) {
                const int px = x + g->x + c;
                if (px < 0 || px >= stride) continue;
                const uint32_t i = g->at + (uint32_t)(r * g->w + c);
                const uint8_t v = (uint8_t)(((bits[i / 8] >> (4 * (i % 8))) & 15u) * 17u);
                if (v > buf[py * stride + px]) buf[py * stride + px] = v;
            }
        }
        x += g->adv;
    }
    return x;
}
#endif
