/* SPDX-License-Identifier: GPL-3.0-or-later */
/* OpenN3 Mod Tangzlol_FPV: offline PC renderer for our Thai N3 analog menu mod (no goggles needed).
 *
 *   cc -O2 -std=c11 -I goggles/upstream -I goggles/thai goggles/thai/n3_menu_pc.c -o out/n3_menu_pc
 *   out/n3_menu_pc out/goggles/screens.dump out/goggles      # writes <scene>.<lang>.ppm for every screen
 *
 * It reads out/goggles/screens.dump (tools/dump-screens.mjs, the same layout the website draws) and paints each
 * N3 analog menu screen to a 1920x1080 PPM, drawing the Thai (or English) text with our own mod: n3_thai.h shapes
 * and cuts the text, n3_ui_font_th.h holds the glyphs. The boxes and the backdrop are redrawn here to approximate
 * upstream's look (OpenN3Display v0.4.2 device/analog-sdr/n3_ui_draw.h); the text is this project's localization,
 * the same pixels the website's goggles font draws. This renders on a PC only and is not run on, or verified
 * against, real goggles. Build and credits: docs/THAI_MENU_PC.md, THIRD_PARTY_NOTICES.md. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include "n3_thai.h"

#define W 1920
#define H 1080

static unsigned char rgb[W * H * 3];
static unsigned char cov[W * H];

static void put(int x, int y, int r, int g, int b)
{
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    unsigned char *p = rgb + ((size_t)y * W + x) * 3;
    p[0] = (unsigned char)r; p[1] = (unsigned char)g; p[2] = (unsigned char)b;
}

static void blend(int x, int y, int r, int g, int b, int a)
{
    if (x < 0 || x >= W || y < 0 || y >= H || a <= 0) return;
    unsigned char *p = rgb + ((size_t)y * W + x) * 3;
    p[0] = (unsigned char)((p[0] * (255 - a) + r * a) / 255);
    p[1] = (unsigned char)((p[1] * (255 - a) + g * a) / 255);
    p[2] = (unsigned char)((p[2] * (255 - a) + b * a) / 255);
}

/* a stop list for the backdrop gradient (a stand-in for the camera picture, as web/src/js/goggles-page.js draws) */
static void lerp(double t, const int *a, const int *b, int *o)
{
    for (int i = 0; i < 3; i++) o[i] = (int)(a[i] + (b[i] - a[i]) * t + 0.5);
}

static void background(void)
{
    static const int sky[3] = { 0x3d, 0x6f, 0x9e }, horizon[3] = { 0x9c, 0xc3, 0xde };
    static const int grass[3] = { 0x5f, 0x7f, 0x45 }, ground[3] = { 0x2f, 0x44, 0x23 };
    for (int y = 0; y < H; y++) {
        double t = (double)y / H;
        int c[3];
        if (t < 0.55) lerp(t / 0.55, sky, horizon, c);
        else if (t < 0.56) lerp((t - 0.55) / 0.01, horizon, grass, c);
        else lerp((t - 0.56) / 0.44, grass, ground, c);
        for (int x = 0; x < W; x++) put(x, y, c[0], c[1], c[2]);
    }
    for (int i = 0; i < 6; i++) {               /* a few bright marks on the ground */
        int bx = 200 + i * 300, by = 640 + (i % 2) * 40;
        for (int y = by; y < by + 12; y++)
            for (int x = bx; x < bx + 160; x++) blend(x, y, 255, 255, 255, (int)(0.18 * 255));
    }
}

static void box(int x, int y, int w, int h, int r, int cr, int cg, int cb)
{
    if (w <= 0 || h <= 0) return;
    if (r < 0) r = 0;
    int py0 = y < 0 ? 0 : y, py1 = y + h > H ? H : y + h;   /* clamp to the canvas */
    int px0 = x < 0 ? 0 : x, px1 = x + w > W ? W : x + w;
    for (int py = py0; py < py1; py++) {
        for (int px = px0; px < px1; px++) {
            if (r > 0) {                        /* leave the four corners rounded */
                int dx = -1, dy = -1;
                if (px < x + r && py < y + r) { dx = x + r - 1 - px; dy = y + r - 1 - py; }
                else if (px >= x + w - r && py < y + r) { dx = px - (x + w - r); dy = y + r - 1 - py; }
                else if (px < x + r && py >= y + h - r) { dx = x + r - 1 - px; dy = py - (y + h - r); }
                else if (px >= x + w - r && py >= y + h - r) { dx = px - (x + w - r); dy = py - (y + h - r); }
                if (dx >= 0 && dx * dx + dy * dy > r * r) continue;
            }
            put(px, py, cr, cg, cb);
        }
    }
}

static int hex2(const char *s, int i) { char b[3] = { s[i], s[i + 1], 0 }; return (int)strtol(b, NULL, 16); }

/* a colour is exactly six hex digits (rrggbb); reject anything else so hex2 never reads junk */
static int valid_hex6(const char *s)
{
    if (strlen(s) != 6) return 0;
    for (int i = 0; i < 6; i++) if (!isxdigit((unsigned char)s[i])) return 0;
    return 1;
}

static int write_ppm(const char *dir, const char *name, const char *lang)
{
    char path[512];
    int len = snprintf(path, sizeof path, "%s/%s.%s.ppm", dir, name, lang);
    if (len < 0 || (size_t)len >= sizeof path) { fprintf(stderr, "path too long: %s/%s.%s\n", dir, name, lang); return 1; }
    FILE *o = fopen(path, "wb");
    if (!o) { perror(path); return 1; }
    if (fprintf(o, "P6\n%d %d\n255\n", W, H) < 0 || fwrite(rgb, 1, sizeof rgb, o) != sizeof rgb) {
        perror(path); fclose(o); return 1;
    }
    if (fclose(o) != 0) { perror(path); return 1; }
    printf("WROTE %s\n", path);
    return 0;
}

int main(int argc, char **argv)
{
    if (argc < 3) { fprintf(stderr, "usage: %s screens.dump out_dir\n", argv[0]); return 2; }
    FILE *f = fopen(argv[1], "rb");
    if (!f) { perror(argv[1]); return 2; }

    char line[1024], scene[64] = "", lang[8] = "";
    int screens = 0, open = 0, errs = 0;
    while (fgets(line, sizeof line, f)) {
        line[strcspn(line, "\r\n")] = 0;
        if (!line[0] || line[0] == '#') continue;
        if (!strncmp(line, "SCENE ", 6)) {
            if (sscanf(line + 6, "%63s %7s", scene, lang) != 2
                || strstr(scene, "..") || strpbrk(scene, "/\\") || strpbrk(lang, "/\\")) {
                fprintf(stderr, "bad SCENE line: %s\n", line); errs++; open = 0; continue;
            }
            memset(cov, 0, sizeof cov);
            background();
            open = 1;
        } else if (!strcmp(line, "END")) {
            if (open) { errs += write_ppm(argv[2], scene, lang); screens++; open = 0; }
        } else if (!strncmp(line, "BOX ", 4)) {
            int x, y, w, h, r; char col[16] = "";
            if (sscanf(line + 4, "%d %d %d %d %d %15s", &x, &y, &w, &h, &r, col) == 6 && valid_hex6(col))
                box(x, y, w, h, r, hex2(col, 0), hex2(col, 2), hex2(col, 4));
            else { fprintf(stderr, "bad BOX line: %s\n", line); errs++; }
        } else if (!strncmp(line, "TEXT ", 5)) {
            int px, base, size, clipTop, clipH, n = 0; char col[16] = "";
            if (sscanf(line + 5, "%d %d %d %15s %d %d%n", &px, &base, &size, col, &clipTop, &clipH, &n) < 6
                || !n || !valid_hex6(col) || size < 0 || size > 2 || clipH <= 0) {
                fprintf(stderr, "bad TEXT line: %s\n", line); errs++; continue;
            }
            if (line[5 + n] == ' ') n++;                 /* skip exactly one delimiter, keep leading spaces in text */
            const char *s = line + 5 + n;
            memset(cov, 0, sizeof cov);
            n3_th_draw(cov, W, H, size, px, base, s);
            int cr = hex2(col, 0), cg = hex2(col, 2), cb = hex2(col, 4);
            long y1l = (long)clipTop + clipH;            /* clamp without overflowing int */
            int y0 = clipTop < 0 ? 0 : clipTop, y1 = y1l > H ? H : (int)y1l;
            for (int y = y0; y < y1; y++)
                for (int x = 0; x < W; x++) {
                    int a = cov[(size_t)y * W + x];
                    if (a) blend(x, y, cr, cg, cb, a);
                }
        } else { fprintf(stderr, "unknown line: %s\n", line); errs++; }
    }
    if (ferror(f)) { perror(argv[1]); errs++; }
    if (open) { fprintf(stderr, "unterminated SCENE %s\n", scene); errs++; }
    fclose(f);
    printf("RESULT screens=%d errors=%d\n", screens, errs);
    return (errs || screens == 0) ? 1 : 0;
}
