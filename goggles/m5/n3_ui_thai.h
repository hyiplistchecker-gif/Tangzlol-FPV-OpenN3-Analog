/* SPDX-License-Identifier: GPL-3.0-or-later */
/* OpenN3 Mod Tangzlol_FPV (M5): the goggles menu, HUD and cards of OpenN3Display v0.4.2 in Thai.
 *
 * Included by upstream n3_ui_draw.h when it is built with -DN3_UI_THAI (goggles/m5/n3_ui_draw.thai.patch), after
 * ui_item and before its text functions. Upstream keeps passing English: every text is looked up in
 * goggles/thai/menu_th.tsv (n3_menu_th.h) just before it is measured or drawn, and drawn with the Thai shaping of
 * goggles/thai/n3_thai.h, so the pixels are those of the web preview and of the PC build (tests/cross-c.test.mjs).
 * A text that is not in the table (a channel, a time, a file name) is drawn as it is. No allocation, no files.
 * Not run on goggles yet (NOT RUN): docs/M5_PLAN.md. */
#ifndef N3_UI_THAI_H
#define N3_UI_THAI_H
#include <stddef.h>
#include <stdint.h>
#include <string.h>
#include "n3_thai.h"
#include "n3_menu_th.h"

/* Rows above the baseline that a text of each size reaches with Thai marks (tone over an upper vowel), in display
 * pixels; upstream's ui_up is 36, 48, 63. Same as TH_UP in web/src/js/goggles-screens.js. */
#define N3_UI_TH_UP0 42
#define N3_UI_TH_UP1 56
#define N3_UI_TH_UP2 72

/* Bytes a text may take where it is drawn: upstream's ui_item.s (95 and the NUL). Every buffer a translation goes
 * through has this size, so a text is measured, fitted and drawn as the same Thai or the same English. */
#define N3_UI_TEXT_CAP 96
_Static_assert(sizeof(((ui_item *)0)->s) == N3_UI_TEXT_CAP, "ui_item.s changed upstream");

/* s matched against template t ("Checking %u MHz"): how many parts %s (a run up to the template's next character,
 * or to the end) and %u (digits) stood for, with them in arg and len; -1: no match. At most two. */
static inline int n3_ui_match(const char *t, const char *s, const char *arg[2], size_t len[2])
{
    int n = 0;
    while (*t) {
        if (t[0] == '%' && (t[1] == 's' || t[1] == 'u')) {
            const char *start = s;
            if (n == 2) return -1;
            if (t[1] == 'u') while (*s >= '0' && *s <= '9') s++;
            else if (!t[2]) s += strlen(s);
            else while (*s && *s != t[2]) s++;
            if (s == start) return -1;
            arg[n] = start;
            len[n++] = (size_t)(s - start);
            t += 2;
            continue;
        }
        if (*t++ != *s++) return -1;
    }
    return *s ? -1 : n;
}

/* The Thai of s written to out (cap bytes with its NUL), or s itself when the table has none or the Thai does not
 * fit. Returns out. out must not overlap s. A placeholder of the Thai with no part of s to take is left out
 * (tools/gen-menu-th.mjs refuses such a table). */
static inline const char *n3_ui_tr(const char *s, char *out, size_t cap)
{
    if (!cap) return out;
    for (size_t i = 0; i < N3_MENU_TH_COUNT; i++) {
        const char *arg[2];
        size_t len[2], n = 0;
        int k = 0, ok = 1, parts = 0;
        if (!strchr(n3_menu_th[i].en, '%')) {
            if (strcmp(n3_menu_th[i].en, s)) continue;
        } else if ((parts = n3_ui_match(n3_menu_th[i].en, s, arg, len)) < 0) {
            continue;
        }
        for (const char *t = n3_menu_th[i].th; *t && ok; t++) {
            if (t[0] == '%' && (t[1] == 's' || t[1] == 'u')) {
                if (k < parts) {
                    if (n + len[k] >= cap) ok = 0;
                    else memcpy(out + n, arg[k], len[k]), n += len[k];
                }
                k++, t++;
            } else if (n + 1 >= cap) {
                ok = 0;
            } else {
                out[n++] = *t;
            }
        }
        if (!ok) break;
        out[n] = 0;
        return out;
    }
    size_t n = strlen(s);
    if (n >= cap) {
        n = cap - 1;
        while (n > 0 && ((unsigned char)s[n] & 0xC0) == 0x80) n--; /* never half a character */
    }
    memmove(out, s, n);
    out[n] = 0;
    return out;
}

/* Width in display pixels of what a text is drawn as. */
static inline int n3_ui_px(int size, const char *s)
{
    char t[N3_UI_TEXT_CAP];
    return n3_th_width(size, n3_ui_tr(s, t, sizeof t));
}

/* Upstream's ui_fit: the Thai of s, shortened with "..." to at most max units, never inside a letter and its marks. */
static inline void n3_ui_fit(char *out, size_t cap, int size, const char *s, int max)
{
    char t[N3_UI_TEXT_CAP];
    n3_th_fit(size, n3_ui_tr(s, t, sizeof t), max * UI_SCALE, out, cap);
}

/* 1 if the ink of what s is drawn as reaches at most up rows above the baseline and down rows below it. Upstream's
 * warning strip (ui_warning) has 51 and 15 rows at UI_TEXT: a tone over an upper vowel (เริ่ม) needs 53, so such a
 * warning takes UI_SMALL, as one that is too wide does. Same rule as the web preview (goggles-screens.js). */
static inline int n3_ui_ink_fits(int size, const char *s, int up, int down)
{
    char t[N3_UI_TEXT_CAP];
    const char *p = n3_ui_tr(s, t, sizeof t);
    n3_th_state st = { 0 };
    for (uint32_t id; (id = n3_th_next(&p, &st));) {
        const uint32_t *bits;
        const ui_glyph *g = n3_th_glyph(size, id, &bits);
        if (!g) g = &ui_font[size]['?' - 32];
        if (g->w && (-g->y > up || g->y + g->h > down)) return 0;
    }
    return 1;
}

static inline uint8_t n3_ui_mix(uint8_t under, uint8_t color, int w) /* upstream's ui_mix */
{
    return (uint8_t)(under + (((color - under) * w + 128) >> 8));
}

static inline int n3_ui_ink(const ui_glyph *g, const uint32_t *bits, int gx, int gy)
{
    if (gx < 0 || gy < 0 || gx >= g->w || gy >= g->h) return 0;
    const uint32_t at = g->at + (uint32_t)(gy * g->w + gx);
    return (int)((bits[at / 8] >> (4 * (at % 8))) & 15);
}

/* Upstream's ui_text_row for a text that is already Thai (ui_text_at stored the translation): the same blending,
 * glyphs from n3_th_next. up: rows of the item above the baseline. */
static inline void n3_ui_text_row(uint8_t *out, const ui_item *it, int dy, int chroma, int up)
{
    const char *s = it->s;
    const int width = (int)CANVAS_W * UI_SCALE;
    n3_th_state st = { 0 };
    int pen = it->x;
    for (uint32_t id; (id = n3_th_next(&s, &st));) {
        const uint32_t *bits;
        const ui_glyph *g = n3_th_glyph(it->size, id, &bits);
        if (!g) g = &ui_font[it->size]['?' - 32], bits = ui_font_bits;
        const int gy = dy - up - g->y, x0 = pen + g->x;
        pen += g->adv;
        if (gy + chroma < 0 || gy >= g->h) continue;
        if (!chroma) { /* as upstream: one row of the glyph, read in order */
            uint32_t at = g->at + (uint32_t)(gy * g->w);
            for (int x = x0; x < x0 + g->w; x++, at++) {
                const int ink = (int)((bits[at / 8] >> (4 * (at % 8))) & 15);
                if (!ink || x < 0 || x >= width) continue;
                out[x] = ink == 15 ? it->color.y : n3_ui_mix(out[x], it->color.y, 17 * ink);
            }
            continue;
        }
        for (int x = x0 & ~1; x < x0 + g->w; x += 2) {
            const int gx = x - x0;
            const int ink = n3_ui_ink(g, bits, gx, gy) + n3_ui_ink(g, bits, gx + 1, gy) +
                            n3_ui_ink(g, bits, gx, gy + 1) + n3_ui_ink(g, bits, gx + 1, gy + 1);
            if (!ink || x < 0 || x >= width) continue;
            out[x] = n3_ui_mix(out[x], it->color.cb, ink * 256 / 60);
            out[x + 1] = n3_ui_mix(out[x + 1], it->color.cr, ink * 256 / 60);
        }
    }
}
#endif
