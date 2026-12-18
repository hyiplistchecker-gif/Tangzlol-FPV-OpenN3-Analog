# SPDX-License-Identifier: GPL-3.0-or-later
# OpenN3 Mod Tangzlol_FPV - Thai glyphs for the N3 analog menu and HUD (offline prototype, M1).
#
# Writes two files from Noto Sans Thai (SIL OFL 1.1, OFL-NotoSansThai.txt) and upstream's Latin atlas
# (../upstream/n3_ui_font.h, Roboto Medium, Apache-2.0, taken unchanged from OpenN3Display v0.4.2):
#   n3_ui_font_th.h                       Thai at 36, 48 and 63 px in upstream's ui_glyph format (4-bit coverage)
#   ../../web/src/assets/goggles-atlas.json  Latin + Thai for the web preview (same pixels, same metrics)
#
# There is no shaping engine on the goggles, so the positional forms Thai needs are extra slots that reuse the
# same pixels with another offset (n3_thai.h chooses them):
#   slot = form * 128 + (cp - 0x0E00); forms: 0 plain, 1 HIGH (tone above an upper vowel or nikhahit),
#   2 LEFT (upper mark beside the ascender of ป ฝ ฟ ฬ), 3 HIGHLEFT, 4 DROP (lower vowel under ฎ ฏ),
#   5 NOTAIL (ญ ฐ without the part below the baseline, before a lower vowel).
# Run with the Pillow venv (Pillow 13, no raqm needed):  python goggles/thai/gen_atlas.py [--check]
import base64
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
FONT = HERE / "NotoSansThai-Regular.ttf"
UPSTREAM = HERE.parent / "upstream" / "n3_ui_font.h"
OUT_H = HERE / "n3_ui_font_th.h"
OUT_JSON = ROOT / "web" / "src" / "assets" / "goggles-atlas.json"
SIZES = (36, 48, 63)  # upstream's sizes: 12, 16 and 21 layout units at 3 display pixels each
FORMS = ("PLAIN", "HIGH", "LEFT", "HIGHLEFT", "DROP", "NOTAIL")
SLOTS = 128 * len(FORMS)

UPPER = [0x0E31, 0x0E34, 0x0E35, 0x0E36, 0x0E37, 0x0E47, 0x0E4D]
TONES = [0x0E48, 0x0E49, 0x0E4A, 0x0E4B, 0x0E4C]
LOWER = [0x0E38, 0x0E39, 0x0E3A]
TALL = [0x0E1B, 0x0E1D, 0x0E1F, 0x0E2C]   # ป ฝ ฟ ฬ
DESC = [0x0E0E, 0x0E0F]                   # ฎ ฏ
TAIL = [0x0E0D, 0x0E10]                   # ญ ฐ
THAI = [c for c in range(0x0E01, 0x0E5C) if not 0x0E3B <= c <= 0x0E3E]


def render(font, ch):
    """(w, h, adv, x, y, coverage list 0..15) with x, y the top left from the pen on the baseline"""
    # Pillow's text bbox of a lone mark reaches down to the baseline, so the ink is found in the pixels:
    # draw on a canvas with the pen at (ox, oy) and crop to what was drawn.
    size = font.size
    ox, oy = 2 * size, 2 * size
    canvas = Image.new("L", (4 * size, 3 * size), 0)
    ImageDraw.Draw(canvas).text((ox, oy), ch, font=font, anchor="ls", fill=255)
    adv = int(round(font.getlength(ch)))
    box = canvas.point(lambda v: 255 if v >= 9 else 0).getbbox()   # coverage that rounds to 0 is not ink
    if not box:
        return (0, 0, adv, 0, 0, [])
    left, top, right, bottom = box
    img = canvas.crop(box)
    cov = [int(round(v / 17)) for v in img.get_flattened_data()]
    return (right - left, bottom - top, adv, left - ox, top - oy, cov)


def ink_top(g):
    return g[4]


def ascender_left(font, cp, xheight_top, gap):
    """leftmost ink column of a tall consonant's ascender, relative to the pen after it. Only rows clearly above
    the x-height count: the overshoot of the letter's body reaches a row or two above ก's top."""
    w, h, adv, x, y, cov = render(font, chr(cp))
    cols = [i % w for i, v in enumerate(cov) if v > 3 and (y + i // w) < xheight_top - 2 * gap]
    return x + min(cols) - adv


def build_size(px):
    font = ImageFont.truetype(str(FONT), px)
    g = {c: render(font, chr(c)) for c in THAI}
    gap = max(1, round(px / 24))
    x_top = ink_top(g[0x0E01])                      # top of ก: where upper vowels start
    upper_bottom = min(g[c][4] + g[c][1] for c in UPPER)
    upper_top = min(g[c][4] for c in UPPER)
    # LOW tone: sits where an upper vowel would (bottom just above the consonant)
    # HIGH tone: above the upper vowels
    tone_y = {}
    for c in TONES:
        w, h, adv, x, y, cov = g[c]
        low_y = (x_top - gap) - h
        high_y = (upper_top - gap) - h
        tone_y[c] = (low_y, high_y)
    asc_left = min(ascender_left(font, c, x_top, gap) for c in TALL)
    desc_bottom = max(g[c][4] + g[c][1] for c in DESC)
    slots = {}
    for c in THAI:
        slots[(0, c)] = g[c]
    for c in TONES:
        w, h, adv, x, y, cov = g[c]
        low_y, high_y = tone_y[c]
        slots[(0, c)] = (w, h, adv, x, low_y, cov)
        slots[(1, c)] = (w, h, adv, x, high_y, cov)
    for c in UPPER + TONES:
        w, h, adv, x, y, cov = slots[(0, c)]
        left_by = max(0, x + w - asc_left + gap)
        slots[(2, c)] = (w, h, adv, x - left_by, y, cov)
        if c in TONES:
            slots[(3, c)] = (w, h, adv, x - left_by, slots[(1, c)][4], cov)
    for c in LOWER:
        w, h, adv, x, y, cov = g[c]
        drop_by = max(0, desc_bottom + gap - y)
        slots[(4, c)] = (w, h, adv, x, y + drop_by, cov)
    for c in TAIL:
        w, h, adv, x, y, cov = g[c]
        keep = max(1, min(h, -y))                   # rows above the baseline
        slots[(5, c)] = (w, keep, adv, x, y, cov[: w * keep])
    return slots, {"gap": gap, "x_top": x_top, "upper_top": upper_top, "upper_bottom": upper_bottom}


def parse_upstream():
    """upstream's Latin atlas: {size index: {cp: (w,h,adv,x,y,cov)}}"""
    text = UPSTREAM.read_text(encoding="utf-8")
    words = [int(v, 16) for v in re.findall(r"0x([0-9a-f]+),", text.split("ui_font_bits[] = {", 1)[1])]
    chars = list(range(32, 127)) + [0x2039, 0x203A]
    tables = re.findall(r"\{ /\* (\d+) px \*/\n(.*?)\n    \},", text, re.S)
    out = {}
    for si, (px, body) in enumerate(tables):
        rows = re.findall(r"\{ (\d+), (\d+), (\d+), (-?\d+), (-?\d+), (\d+) \}", body)
        assert len(rows) == len(chars), (px, len(rows))
        size = {}
        for cp, (w, h, adv, x, y, at) in zip(chars, rows):
            w, h, adv, x, y, at = map(int, (w, h, adv, x, y, at))
            cov = [(words[(at + i) // 8] >> (4 * ((at + i) % 8))) & 15 for i in range(w * h)]
            size[cp] = (w, h, adv, x, y, cov)
        out[si] = (int(px), size)
    return out


def pack(cov):
    b = bytearray((len(cov) + 1) // 2)
    for i, v in enumerate(cov):
        b[i // 2] |= v << (4 * (i % 2))
    return base64.b64encode(bytes(b)).decode()


def main():
    check = "--check" in sys.argv
    latin = parse_upstream()
    words, nib = [], 0
    pixels = {}          # id(cov) -> at, so the forms share one copy
    tables, meta, js_sizes = [], [], []
    for si, px in enumerate(SIZES):
        slots, m = build_size(px)
        meta.append(m)
        rows = []
        js_thai = {}
        for slot in range(SLOTS):
            form, cp = divmod(slot, 128)
            cp += 0x0E00
            entry = slots.get((form, cp))
            if not entry:
                rows.append("        { 0, 0, 0, 0, 0, 0 },")
                continue
            w, h, adv, x, y, cov = entry
            key = (si, cp, form == 5, tuple(cov[:1]))
            # the NOTAIL form keeps the first rows of the plain glyph: same start, fewer rows
            base = (si, cp)
            if base not in pixels:
                pixels[base] = nib
                full = slots[(0, cp)][5]
                for v in full:
                    if nib % 8 == 0:
                        words.append(0)
                    words[-1] |= v << (4 * (nib % 8))
                    nib += 1
            at = pixels[base] if w * h else 0
            rows.append(f"        {{ {w}, {h}, {adv}, {x}, {y}, {at} }}, /* {FORMS[form]} U+{cp:04X} */")
            js_thai[str(slot)] = [w, h, adv, x, y, pack(cov)]
        tables.append(f"    {{ /* {px} px */\n" + "\n".join(rows) + "\n    },")
        lpx, lat = latin[si]
        assert lpx == px
        js_sizes.append({"px": px, "latin": {str(cp): [*v[:5], pack(v[5])] for cp, v in lat.items()},
                         "thai": js_thai, "metrics": m})
    h = [
        "/* SPDX-License-Identifier: OFL-1.1 */",
        "/* Noto Sans Thai Regular, Copyright 2022 The Noto Project Authors (https://github.com/notofonts/thai).",
        " * Licensed under the SIL Open Font License, Version 1.1 (goggles/thai/OFL-NotoSansThai.txt).",
        " * Changed from the original: drawn as pixels at 36, 48 and 63 px, positional forms added as offsets,",
        " * by goggles/thai/gen_atlas.py (OpenN3 Mod Tangzlol_FPV). Do not edit. Same format as upstream n3_ui_font.h. */",
        "#ifndef N3_UI_FONT_TH_H",
        "#define N3_UI_FONT_TH_H",
        '#include "n3_ui_font.h"',
        "",
        "/* slot = form * 128 + (cp - 0x0E00); w == 0 and adv == 0: no glyph */",
        f"#define N3_TH_SLOTS {SLOTS}",
        "enum { N3_TH_PLAIN, N3_TH_HIGH, N3_TH_LEFT, N3_TH_HIGHLEFT, N3_TH_DROP, N3_TH_NOTAIL };",
        "static const ui_glyph ui_font_th[3][N3_TH_SLOTS] = {",
        *tables,
        "};",
        "/* 4 bits each, lowest bits first */",
        "static const uint32_t ui_font_th_bits[] = {",
    ]
    for i in range(0, len(words), 10):
        h.append("    " + " ".join(f"0x{v:x}," for v in words[i:i + 10]))
    h += ["};", "#endif", ""]
    out_h = "\n".join(h)
    out_json = json.dumps({"comment": "Generated by goggles/thai/gen_atlas.py. Latin: Roboto Medium, Copyright 2011 Google Inc., "
                           "Apache-2.0 (goggles/upstream/LICENSE-Roboto.txt), from OpenN3Display n3_ui_font.h; "
                           "Thai: Noto Sans Thai, Copyright 2022 The Noto Project Authors, SIL OFL 1.1 "
                           "(goggles/thai/OFL-NotoSansThai.txt). Both licence texts are in the source archive linked "
                           "from the About page. Coverage 0..15 packed 2 per byte, low nibble first, base64.", "forms": FORMS, "sizes": js_sizes}, separators=(",", ":"))
    if check:
        ok = OUT_H.read_text(encoding="utf-8") == out_h and OUT_JSON.read_text(encoding="utf-8") == out_json
        print("atlas up to date" if ok else "atlas OUT OF DATE: run gen_atlas.py")
        return 0 if ok else 1
    OUT_H.write_text(out_h, encoding="utf-8", newline="\n")
    OUT_JSON.write_text(out_json, encoding="utf-8", newline="\n")
    print(f"wrote {OUT_H.name} ({len(words)} words) and {OUT_JSON.name} ({len(out_json)} bytes)")
    for px, m in zip(SIZES, meta):
        print(px, m)
    return 0


if __name__ == "__main__":
    sys.exit(main())
