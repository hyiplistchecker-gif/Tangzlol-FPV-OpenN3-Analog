/* SPDX-License-Identifier: GPL-3.0-or-later */
/* OpenN3 Mod Tangzlol_FPV (M5): PC test of upstream's goggles drawing (OpenN3Display v0.4.2 n3_ui_draw.h with
 * goggles/m5/n3_ui_draw.thai.patch) built with -DN3_UI_THAI. Reuses upstream's own test harness (test_n3_ui.c:
 * nothing drawn outside the blended areas, no texts over each other) and adds:
 *   - the lookup of English texts, with %s and %u;
 *   - every page, the HUD, the cards, the search and the banners drawn in Thai, nothing shortened;
 *   - every letter and mark inside an area (outside one, the goggles would not draw it);
 *   - the pixels of each text where n3_th_draw (the PC build and, through tests/cross-c, the web) puts them.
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

/* Each text alone, white on black: where n3_th_draw puts ink, and only there, the goggles' Y is lit. */
static uint8_t cover[1080][1920];
static void same_pixels(void)
{
    static const uint8_t white = 235; /* overlay_px_of(0xFFFFFFFF).y */
    const unsigned count = list.count;
    static ui_item items[UI_ITEMS];
    memcpy(items, list.item, sizeof items);
    for (unsigned i = 0; i < count; i++) {
        if (!items[i].text || !items[i].s[0]) continue;
        ui_list one = { .areas = 1, .count = 1 };
        one.area[0] = (overlay_rect){ 0, 360, 0, 640 };
        one.item[0] = items[i];
        one.item[0].color = overlay_px_of(0xFFFFFFFFu);
        memset(&screen, 0, sizeof screen);
        for (int y = 0; y < 1080; y++) ui_compose(screen.y[y], y, 0, &one);
        memset(cover, 0, sizeof cover);
        n3_th_draw(&cover[0][0], 1920, 1080, one.item[0].size, one.item[0].x, one.item[0].y + ui_up[one.item[0].size],
                   one.item[0].s);
        int differ = 0, lit = 0;
        for (int y = 0; y < 1080; y++)
            for (int x = 0; x < 1920; x++) {
                lit += cover[y][x] != 0;
                differ += (cover[y][x] != 0) != (screen.y[y][x] != 0) || (cover[y][x] == 255 && screen.y[y][x] != white);
            }
        checks++;
        if (differ || !lit) { failures++; printf("pixels differ from n3_th_draw (%d): %s\n", differ, items[i].s); }
    }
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
        }
        same_pixels();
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
    /* every warning line of the table as a notice, alone and next to the open menu */
    for (size_t i = 0; i < N3_MENU_TH_COUNT; i++) {
        if (strcmp(n3_menu_th[i].where, "warn") || strchr(n3_menu_th[i].en, '%')) continue;
        static const menu_page_t pages[] = { MP_CLOSED, MP_MAIN, MP_CHANNEL };
        for (int p = 0; p < 3; p++) {
            v = view(pages[p]);
            g_hud.warn = WARN_NOTICE;
            v.notice = n3_menu_th[i].en;
            thai_checked(&v, r);
            CHECK(drew_th(n3_menu_th[i].en));
            if (pages[p] == MP_CLOSED) CHECK(!drew_part("..."));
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

/* every warning line of the table as the banner of n3_analog_disp, with another one above it */
static void thai_banners(void)
{
    const char *last = "Starting the receiver";
    for (size_t i = 0; i < N3_MENU_TH_COUNT; i++) {
        if (strcmp(n3_menu_th[i].where, "warn") || strchr(n3_menu_th[i].en, '%')) continue;
        n_texts = 0;
        ui_banner(&list, n3_menu_th[i].en);
        ui_banner_above(&list, last, UI_PICK);
        CHECK(list.areas == 2 && drew_th(n3_menu_th[i].en) && drew_th(last) && !drew_part("..."));
        ink_inside();
        same_pixels();
        last = n3_menu_th[i].en;
    }
}

int main(void)
{
    thai_lookup();
    thai_pages();
    thai_hud_and_cards();
    thai_banners();
    printf("thai: %d checks, %d failed\n", checks, failures);
    return !checks || failures;
}
