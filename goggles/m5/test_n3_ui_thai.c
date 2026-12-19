/* SPDX-License-Identifier: GPL-3.0-or-later */
/* OpenN3 Mod Tangzlol_FPV (M5): PC test of upstream's goggles drawing (OpenN3Display v0.4.2 n3_ui_draw.h with
 * goggles/m5/n3_ui_draw.thai.patch) built with -DN3_UI_THAI. Reuses upstream's own test harness (test_n3_ui.c:
 * nothing drawn outside the blended areas, no texts over each other) and adds:
 *   - the lookup of English texts, with %s and %u;
 *   - every page, the HUD, the cards, the search and the banners drawn in Thai, nothing shortened;
 *   - every letter and mark inside an area (outside one, the goggles would not draw it);
 *   - each text drawn alone: its luma, grey levels included, is n3_th_draw's coverage (the PC build and, through
 *     tests/cross-c, the web) blended as upstream blends, and its colour pairs are inked exactly where that coverage is.
 * Built and run by tools/build-goggles-m5.mjs in a staged copy of upstream's device/analog-sdr. Not the goggles. */
#ifndef N3_UI_THAI
#error build with -DN3_UI_THAI
#endif
#define main upstream_test_main
#include "test_n3_ui.c"
#undef main

static const char *th(const char *en)
{
    static char buf[4][128];
    static int k;
    k = (k + 1) & 3;
    return n3_ui_tr(en, buf[k], sizeof buf[k]);
}
/* upstream's harness keeps 63 bytes of each text */
static int drew_th(const char *en)
{
    const char *t = th(en);
    for (int i = 0; i < n_texts; i++)
        if (!strncmp(texts[i].s, t, sizeof texts[0].s - 1)) return 1;
    return 0;
}

static void thai_lookup(void)
{
    char out[128], small[8];
    CHECK(!strcmp(n3_ui_tr("Record", out, sizeof out), "บันทึก"));
    CHECK(!strcmp(n3_ui_tr("Analog", out, sizeof out), "Analog"));
    CHECK(!strcmp(n3_ui_tr("A1", out, sizeof out), "A1"));                  /* not in the table: as it is */
    CHECK(!strcmp(n3_ui_tr("", out, sizeof out), ""));
    n3_ui_tr("Stop 01:40", out, sizeof out);
    CHECK(strstr(out, "01:40") && !strstr(out, "Stop"));
    char want[128];
    snprintf(want, sizeof want, "%s", n3_ui_tr("Trying %s, %u MHz", out, sizeof out));
    CHECK(strstr(want, "%s") && strstr(want, "%u"));
    n3_ui_tr("Trying R5, 5806 MHz", out, sizeof out);
    CHECK(strstr(out, "R5") && strstr(out, "5806") && !strstr(out, "Trying") && !strchr(out, '%'));
    CHECK(strstr(out, "R5") < strstr(out, "5806"));                          /* same order as the English */
    n3_ui_tr("Checking 5769 MHz", out, sizeof out);
    CHECK(strstr(out, "5769") && !strstr(out, "Checking"));
    CHECK(!strcmp(n3_ui_tr("Checking MHz", out, sizeof out), "Checking MHz")); /* %u needs digits */
    CHECK(!strcmp(n3_ui_tr("Checking 57x MHz", out, sizeof out), "Checking 57x MHz"));
    n3_ui_tr("No signal on H3", out, sizeof out);
    CHECK(strstr(out, "H3") && !strstr(out, "No signal"));
    CHECK(!strcmp(n3_ui_tr("No signal on ", out, sizeof out), "No signal on ")); /* %s needs something */
    /* too long for out: English, cut on a character */
    CHECK(!strcmp(n3_ui_tr("Record", small, sizeof small), "Record"));
    CHECK(!strcmp(n3_ui_tr("Recordings!", small, sizeof small), "Recordi"));
    n3_ui_tr("กขค", small, 5);                                              /* 3 bytes each: one fits */
    CHECK(!strcmp(small, "ก"));
    CHECK(ui_text_width(UI_TEXT, "Record") == ui_text_width(UI_TEXT, th("Record")));
    CHECK(ui_text_width(UI_TEXT, "Record") != ui_text_width(UI_TEXT, "Recor"));
    /* every Thai in the table has a glyph for each character (n3_th_width counts what has none as '?') */
    for (size_t i = 0; i < N3_MENU_TH_COUNT; i++) {
        const char *s = n3_menu_th[i].th;
        n3_th_state st = { 0 };
        const uint32_t *bits;
        for (uint32_t id; (id = n3_th_next(&s, &st));)
            for (int size = 0; size < 3; size++)
                if (!n3_th_glyph(size, id, &bits)) { failures++; printf("no glyph U+%04X in %s\n", (unsigned)id, n3_menu_th[i].th); }
    }
}

/* Every letter and mark of every text inside one of the areas: ui_compose draws only there. */
static void ink_inside(void)
{
    for (unsigned i = 0; i < list.count; i++) {
        const ui_item *it = &list.item[i];
        if (!it->text) continue;
        const char *s = it->s;
        n3_th_state st = { 0 };
        int pen = it->x;
        for (uint32_t id; (id = n3_th_next(&s, &st));) {
            const uint32_t *bits;
            const ui_glyph *g = n3_th_glyph(it->size, id, &bits);
            if (!g) g = &ui_font[it->size]['?' - 32];
            const int top = it->y + ui_up[it->size] + g->y, left = pen + g->x;
            pen += g->adv;
            if (!g->w || !g->h) continue;
            int in = 0;
            for (unsigned k = 0; k < list.areas; k++)
                in |= top >= 3 * (int)list.area[k].first && top + g->h <= 3 * (int)list.area[k].end &&
                      left >= 3 * (int)list.area[k].left && left + g->w <= 3 * (int)list.area[k].right;
            if (!in) { failures++; printf("ink outside its area: %s\n", it->s); break; }
            checks++;
        }
    }
}

static unsigned thai_checked(const ui_view *v, overlay_rect r[3])
{
    const unsigned n = draw_checked(v, r);
    ink_inside();
    return n;
}

/* Each text alone, white on black. Luma: n3_th_draw's coverage v (17 * ink) blended as upstream does, so where
 * glyphs do not overlap Y = v == 255 ? white : mix(0, white, v). Colour: a pair is inked iff its 2x2 has coverage. */
static uint8_t cover[1080][1920];
static void same_pixels(void)
{
    const overlay_px white = overlay_px_of(0xFFFFFFFFu);
    const unsigned count = list.count;
    static ui_item items[UI_ITEMS];
    memcpy(items, list.item, sizeof items);
    for (unsigned i = 0; i < count; i++) {
        if (!items[i].text || !items[i].s[0]) continue;
        ui_list one = { .areas = 1, .count = 1 };
        one.area[0] = (overlay_rect){ 0, 360, 0, 640 };
        one.item[0] = items[i];
        one.item[0].color = white;
        const int y0 = one.item[0].y - 2 < 0 ? 0 : (one.item[0].y - 2) & ~1;
        int y1 = (one.item[0].y + one.item[0].h + 3) & ~1;   /* even: a colour row covers rows y, y + 1 < y1 */
        if (y1 > 1080) y1 = 1080;
        for (int y = y0; y < y1; y++) {
            memset(screen.y[y], 0, sizeof screen.y[y]);
            memset(cover[y], 0, sizeof cover[y]);
            if (!(y & 1)) memset(screen.uv[y / 2], 0, sizeof screen.uv[y / 2]);
        }
        for (int y = y0; y < y1; y++) {
            ui_compose(screen.y[y], y, 0, &one);
            if (!(y & 1)) ui_compose(screen.uv[y / 2], y, 1, &one);
        }
        n3_th_draw(&cover[0][0], 1920, 1080, one.item[0].size, one.item[0].x, one.item[0].y + ui_up[one.item[0].size],
                   one.item[0].s);
        int luma = 0, colour = 0, lit = 0;
        for (int y = y0; y < y1; y++)
            for (int x = 0; x < 1920; x++) {
                const int v = cover[y][x];
                lit += v != 0;
                luma += screen.y[y][x] != (v == 255 ? white.y : n3_ui_mix(0, white.y, v));
                if (!(y & 1) && !(x & 1)) {
                    const int inked = cover[y][x] || cover[y][x + 1] || cover[y + 1][x] || cover[y + 1][x + 1];
                    colour += inked != (screen.uv[y / 2][x] != 0 && screen.uv[y / 2][x + 1] != 0) ||
                              (!inked && (screen.uv[y / 2][x] || screen.uv[y / 2][x + 1]));
                }
            }
        checks++;
        if (luma || colour || !lit) { failures++; printf("pixels differ from n3_th_draw (luma %d, colour %d): %s\n", luma, colour, items[i].s); }
    }
}

/* the parts a template of the table is shown with in these tests */
static const char *sample(const char *en, char out[96])
{
    size_t n = 0;
    int k = 0;
    for (const char *t = en; *t && n < 80; t++)
        if (t[0] == '%' && (t[1] == 's' || t[1] == 'u')) n += (size_t)snprintf(out + n, 96 - n, "%s", t[1] == 'u' ? "5806" : k ? "H3" : "R5"), k++, t++;
        else out[n++] = *t;
    out[n] = 0;
    return out;
}

static void thai_pages(void)
{
    overlay_rect r[3] = { { 0 } };
    static const int widest[] = { MP_LOADING, MP_NOSTICK, MP_MAIN, MP_CHANNEL, MP_PICTURE, MP_RECORDINGS,
                                  MP_ADVANCED, MP_ASK_SCAN, MP_ASK_LEAVE };
    for (unsigned p = 0; p < sizeof widest / sizeof widest[0]; p++) {
        ui_view v = view((menu_page_t)widest[p]);
        int rows = menu_row_count(g_m.page);
        for (int row = 0; row < (rows ? rows : 1); row++) {
            g_m.row = row;
            v.rec_s = row & 1 ? 5999 : -1;
            CHECK(thai_checked(&v, r) == 2);
            CHECK(r[0].left == 20 && r[0].right <= 310 && r[0].first >= 34 && r[0].end <= 322);
            CHECK(!drew_part("..."));                                         /* nothing shortened in Thai either */
            same_pixels();
        }
    }
    ui_view v = view(MP_MAIN);
    thai_checked(&v, r);
    CHECK(drew("Analog") && drew_th("Record") && drew_th("Start") && drew_th("Leave Analog") && !drew("Record"));
    CHECK(drew_th("select") && drew_th("close") && drew("OK") && drew("Back"));
    v.rec_s = 134;
    thai_checked(&v, r);
    CHECK(drew_part("02:14") && !drew_part("Stop"));
    v = view(MP_PICTURE);
    thai_checked(&v, r);
    CHECK(drew_th("Picture") && drew_th("Shape") && drew("‹ 16:9 ›") && drew_th("Video system") && drew("NTSC"));
    v = view(MP_ADVANCED);
    thai_checked(&v, r);
    CHECK(drew_th("Advanced") && drew_th("Decoder") && drew("‹ Quality ›") && drew_th("Dual") && drew("NTSC V-sign"));
    v = view(MP_ASK_LEAVE);
    thai_checked(&v, r);
    CHECK(drew_th("Leave Analog?") && drew_th("normal DJI screen returns."));
}

static void thai_hud_and_cards(void)
{
    overlay_rect r[3] = { { 0 } };
    ui_view v = view(MP_CLOSED);
    CHECK(thai_checked(&v, r) == 1);
    CHECK(drew("A1") && drew("5865") && drew_th("Goggles") && drew("7.9 V") && !drew("Goggles"));
    same_pixels();
    g_hud.warn = WARN_WEAK;
    CHECK(thai_checked(&v, r) == 2 && drew_th("Weak signal"));
    g_hud.warn = WARN_NO_SIGNAL;
    CHECK(thai_checked(&v, r) == 2 && drew_th("No signal") && r[0].left + r[0].right == 640);
    same_pixels();
    g_hud.warn = WARN_NOTICE;
    v.notice = "Trying R5, 5806 MHz";
    CHECK(thai_checked(&v, r) == 2 && drew_part("R5") && !drew_part("Trying"));
    same_pixels();
    v.channel = "H3";
    g_hud.warn = WARN_NONE;
    g_hud.card = 1;
    thai_checked(&v, r);
    CHECK(drew_th("No signal on H3") && !drew_part("No signal"));
    same_pixels();
    v = view(MP_CLOSED);
    /* every warning line of the table as a notice, alone and next to the open menu */
    for (size_t i = 0; i < N3_MENU_TH_COUNT; i++) {
        if (strcmp(n3_menu_th[i].where, "warn")) continue;
        char notice[96];
        static const menu_page_t pages[] = { MP_CLOSED, MP_MAIN, MP_CHANNEL };
        for (int p = 0; p < 3; p++) {
            v = view(pages[p]);
            g_hud.warn = WARN_NOTICE;
            v.notice = sample(n3_menu_th[i].en, notice);
            thai_checked(&v, r);
            CHECK(drew_th(notice));
            if (pages[p] == MP_CLOSED) CHECK(!drew_part("..."));
            same_pixels();
        }
    }

    v = view(MP_CLOSED);
    g_hud.card = 1;
    g_hud.bars = 0;
    CHECK(thai_checked(&v, r) == 2);
    CHECK(drew_th("No signal on A1") && drew_th("Is your drone on, and set to") && drew("A1, 5865 MHz?"));
    same_pixels();
    v.mhz = 0;
    thai_checked(&v, r);
    CHECK(drew_th("Is your drone on?"));

    v = view(MP_CLOSED);
    v.searching = 5769;
    thai_checked(&v, r);
    CHECK(drew_th("Finding your channel") && drew_th("Checking 5769 MHz") && !drew_part("Checking"));
    same_pixels();
}

/* every warning line of the table as the banner of n3_analog_disp, with two more above it (n3_analog_disp stacks
 * up to UI_AREAS) */
static void thai_banners(void)
{
    char a[96], b[96] = "Starting the receiver", c[96] = "Starting the picture";
    for (size_t i = 0; i < N3_MENU_TH_COUNT; i++) {
        if (strcmp(n3_menu_th[i].where, "warn")) continue;
        sample(n3_menu_th[i].en, a);
        n_texts = 0;
        ui_banner(&list, a);
        ui_banner_above(&list, b, UI_PICK);
        ui_banner_above(&list, c, UI_FG);
        CHECK(list.areas == 3 && drew_th(a) && drew_th(b) && drew_th(c) && !drew_part("..."));
        for (unsigned k = 1; k < list.areas; k++) CHECK(list.area[k].first >= list.area[k - 1].end);
        ink_inside();
        same_pixels();
        memcpy(c, b, sizeof c);
        memcpy(b, a, sizeof b);
    }
}

int main(void)
{
    thai_lookup();
    thai_pages();
    thai_hud_and_cards();
    thai_banners();
    draw_sharp();      /* upstream's checks, now on Thai: grey edges, round corners, dark text on the yellow row */
    draw_rows_alone(); /* rows composed in any order give the same picture */
    printf("thai: %d checks, %d failed\n", checks, failures);
    return !checks || failures;
}
