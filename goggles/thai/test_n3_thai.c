/* SPDX-License-Identifier: GPL-3.0-or-later */
/* OpenN3 Mod Tangzlol_FPV: PC test and offline renderer for n3_thai.h (no goggles needed).
 *   cc -O2 -std=c11 -I goggles/upstream -I goggles/thai goggles/thai/test_n3_thai.c -o out/test_n3_thai
 *   out/test_n3_thai goggles/thai/vectors.tsv goggles/thai/menu_th.tsv [out_dir]
 * 1. checks every shaping vector; 2. checks that no cut separates a mark; 3. prints a hash of every menu text drawn
 * at each size (the web tests compare them with the JavaScript renderer); 4. times width + drawing of the English and
 * the Thai menu texts on this PC (not the goggles); 5. with out_dir: writes menu_th.pgm, the Thai texts drawn. */
#define _POSIX_C_SOURCE 199309L
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include "n3_thai.h"

static int fails;
#define CHECK(c, ...) do { if (!(c)) { fails++; printf("FAIL: " __VA_ARGS__); printf("\n"); } } while (0)

static void notation(const char *s, char *out, size_t cap)
{
    static const char *pre[] = { "", "H:", "L:", "HL:", "D:", "N:" };
    n3_th_state st = { 0 };
    size_t n = 0;
    out[0] = 0;
    for (uint32_t id; (id = n3_th_next(&s, &st));) {
        uint32_t cp = id, form = 0;
        if (id >= N3_TH_ID) { form = (id - N3_TH_ID) / 128u; cp = 0x0E00u + (id - N3_TH_ID) % 128u; }
        n += (size_t)snprintf(out + n, cap - n, "%s%s%04X", n ? " " : "", pre[form], (unsigned)cp);
        if (n >= cap) break;
    }
}

static char *field(char **line)
{
    char *s = *line, *t = strchr(s, '\t');
    if (t) { *t = 0; *line = t + 1; } else { *line = s + strlen(s); }
    return s;
}

static void chomp(char *s) { s[strcspn(s, "\r\n")] = 0; }

static uint32_t fnv(const uint8_t *b, size_t n)
{
    uint32_t h = 2166136261u;
    for (size_t i = 0; i < n; i++) h = (h ^ b[i]) * 16777619u;
    return h;
}

#define RW 1400
#define RH 120
static uint8_t canvas[RW * RH];

static double now_s(void)
{
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec + t.tv_nsec / 1e9;
}

int main(int argc, char **argv)
{
    if (argc < 3) { fprintf(stderr, "usage: %s vectors.tsv menu_th.tsv [out_dir]\n", argv[0]); return 2; }
    char line[1024], got[1024];
    int vectors = 0;
    FILE *f = fopen(argv[1], "rb");
    if (!f) { perror(argv[1]); return 2; }
    while (fgets(line, sizeof line, f)) {
        chomp(line);
        if (!line[0] || line[0] == '#') continue;
        char *p = line, *in = field(&p), *want = field(&p);
        notation(in, got, sizeof got);
        CHECK(!strcmp(got, want), "shape '%s': got '%s' want '%s'", in, got, want);
        vectors++;
    }
    fclose(f);

    static char en[128][128], th[128][128];
    int texts = 0;
    f = fopen(argv[2], "rb");
    if (!f) { perror(argv[2]); return 2; }
    while (fgets(line, sizeof line, f) && texts < 128) {
        chomp(line);
        if (!line[0] || line[0] == '#') continue;
        char *p = line, *e = field(&p), *t = field(&p);
        snprintf(en[texts], sizeof en[texts], "%s", e);
        snprintf(th[texts], sizeof th[texts], "%s", t);
        texts++;
    }
    fclose(f);

    /* cuts: shortening never leaves a mark or a following vowel at the start of the cut part */
    int cuts = 0;
    for (int i = 0; i < texts; i++) {
        for (int max = 30; max < 400; max += 37) {
            char out[160];
            n3_th_fit(1, th[i], max, out, sizeof out);
            size_t n = strlen(out);
            if (n >= 3 && !strcmp(out + n - 3, "...") && n - 3 < strlen(th[i])) {
                CHECK(n3_th_cut_ok(th[i], n - 3), "cut of '%s' at %zu", th[i], n - 3);
                CHECK(n3_th_width(1, out) <= max || n == 3, "'%s' fitted to %d is %d wide", out, max, n3_th_width(1, out));
                cuts++;
            }
        }
    }

    /* bad input and small buffers (Antigravity r1): no overlong UTF-8, no cut inside a character, "..." kept */
    {
        const char *p = "\xC0\x80" "A";
        CHECK(n3_utf8(&p) == 0xFFFDu, "overlong NUL decoded");
        p = "\xED\xA0\x80";
        CHECK(n3_utf8(&p) == 0xFFFDu, "surrogate decoded");
        p = "\xF5\x80\x80\x80";
        CHECK(n3_utf8(&p) == 0xFFFDu, "lead byte F5 decoded");
        CHECK(n3_th_width(1, "\xC0\x80" "ABC") > n3_th_width(1, "ABC"), "text after an overlong NUL dropped");
        char o[16] = "x";
        n3_th_fit(1, "abc", 5000, o, 0);
        CHECK(o[0] == 'x', "cap 0 wrote");
        n3_th_fit(1, "abc", 5000, o, 1);
        CHECK(o[0] == 0, "cap 1 not empty");
        n3_th_fit(1, "\xE0\xB8\x81\xE0\xB8\x82", 5000, o, 5);   /* "กข" in 5 bytes: the cut needs "..." room */
        CHECK(!strcmp(o, "\xE0\xB8\x81") || !strcmp(o, "..."), "cut inside a character: '%s'", o);
        n3_th_fit(1, "AAAAAAAAAAAAAAAA", 455, o, 16);
        size_t n = strlen(o);
        CHECK(n >= 3 && !strcmp(o + n - 3, "..."), "dots lost: '%s'", o);
    }

    for (int size = 0; size < 3; size++)
        for (int i = 0; i < texts; i++) {
            memset(canvas, 0, sizeof canvas);
            n3_th_draw(canvas, RW, RH, size, 10, 90, th[i]);
            printf("RENDER %d %08x %s\n", size, (unsigned)fnv(canvas, sizeof canvas), th[i]);
        }

    /* time on this PC: width + drawing of every text at the middle size, English then Thai */
    for (int lang = 0; lang < 2; lang++) {
        const int rounds = 2000;
        size_t chars = 0;
        volatile int sink = 0;
        const double t0 = now_s();
        for (int r = 0; r < rounds; r++)
            for (int i = 0; i < texts; i++) {
                const char *s = lang ? th[i] : en[i];
                sink += n3_th_width(1, s);
                sink += n3_th_draw(canvas, RW, RH, 1, 10, 90, s);
                if (!r) chars += strlen(s);
            }
        (void)sink;
        const double us = (now_s() - t0) * 1e6 / rounds;
        printf("TIME %s %.1f us per menu set (%d texts, %zu bytes), PC only\n", lang ? "th" : "en", us, texts, chars);
    }

    if (argc > 3) {
        char path[512];
        snprintf(path, sizeof path, "%s/menu_th.pgm", argv[3]);
        FILE *o = fopen(path, "wb");
        if (o) {
            const int lh = 70, w = 1400, h = lh * texts + 40;
            uint8_t *img = calloc((size_t)w * h, 1);
            for (int i = 0; i < texts; i++) {
                int x = n3_th_draw(img, w, h, 1, 20, 60 + i * lh, en[i]);
                n3_th_draw(img, w, h, 1, x + 60 > 620 ? x + 60 : 620, 60 + i * lh, th[i]);
            }
            fprintf(o, "P5\n%d %d\n255\n", w, h);
            fwrite(img, 1, (size_t)w * h, o);
            fclose(o);
            free(img);
            printf("WROTE %s\n", path);
        }
    }

    printf("RESULT vectors=%d cuts=%d texts=%d fails=%d\n", vectors, cuts, texts, fails);
    return fails ? 1 : 0;
}
