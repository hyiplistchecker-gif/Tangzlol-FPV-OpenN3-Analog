// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the N3 analog menu and HUD as lists of boxes and texts, following upstream's
// n3_ui_draw.h (OpenN3Display v0.4.2) function by function: ui_panel, ui_row, ui_main_page, ui_settings_page,
// ui_text_page, ui_card, ui_search_card, ui_warning, ui_corners. Positions are 640x360 layout units; the
// display is 3 times that. Only the texts change with the language. Pure: tests and the canvas use it.

export const UI = {
  SCALE: 3, PANEL_X: 20, PANEL_Y: 34, PANEL_W: 272, PAD: 14, HEAD_H: 32, ROW_H: 27, FOOT_H: 24,
  WARN_Y: 298, WARN_H: 22, HUD_Y: 326, HUD_H: 24, RIGHT: 620, CANVAS_W: 640, CANVAS_H: 360,
  SMALL: 0, TEXT: 1, LARGE: 2,
  /* rows above and below the baseline that upstream's text box keeps, per size (ui_up, ui_down) */
  UP: [36, 48, 63], DOWN: [12, 16, 21],
  /* proposed for Thai (docs/THAI_LOCALIZATION.md): stacked marks reach 41, 54 and 70 rows above the baseline */
  TH_UP: [42, 56, 72],
  /* bytes of a text upstream keeps (ui_item.s is char[96]); ui_row's fit buffer is char[64] */
  ITEM_BYTES: 95, ROW_VALUE_BYTES: 63,
};
export const COLOR = {
  PANEL: "#10151b", CARD: "#1a222c", CELL: "#1d242c", LINE: "#2c353f", FG: "#e8edf2", MUTED: "#9fb0bf",
  PICK: "#f2c94c", DARK: "#14181d", RED: "#ff6b63", BAR_OFF: "#3a444f",
};

/** parse menu_th.tsv into Map(english → { th, where }) */
export function parseMenuTable(text) {
  const map = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const [en, th, where] = line.split("\t");
    if (en && th) map.set(en, { th, where: where ?? "" });
  }
  return map;
}

export const fmt = (t, ...a) => { let i = 0; return t.replace(/%[sud]/g, () => String(a[i++])); };

/** the scenes the preview shows; values as upstream's ui_now() would give them */
export const SCENES = {
  main: { page: "main", row: 1, warn: "weak" },
  picture: { page: "picture", row: 0 },
  advanced: { page: "advanced", row: 2 },
  loading: { page: "loading" },
  nosignal: { page: "closed", card: true, bars: 0 },
  search: { page: "closed", searching: 5769 },
  leave: { page: "leave" },
};

const BASE_VIEW = {
  channel: "R5", mhz: 5806, db: -62, rec_s: -1, goggles_mv: 7900, status_line: true, bars: 3,
  values: { Shape: "16:9", Colour: "100 %", "Black and white": "Off", "Video system": "Auto", "Status line": "On",
    Decoder: "Hybrid", "Auto level": "On", Antenna: "Dual", "NTSC V-sign": "-1", "Radio width": "10 MHz" },
};

/**
 * The items of one screen. font: a GogglesFont; tr: english → shown text (identity for the original).
 * Item: { kind: "box", x, y, w, h, r, color } in units, or { kind: "text", px, base, size, s, color, src }
 * with px the left edge in display pixels and base the baseline in units; src is the English it came from.
 */
/** baseline of a UI.TEXT warning below UI.WARN_Y (upstream ui_warning) */
export const WARN_BASE = 17;

export function layout(sceneName, font, tr = (s) => s) {
  const scene = SCENES[sceneName];
  const v = { ...BASE_VIEW, ...scene };
  const items = [];
  const areas = [];
  const box = (x, y, w, h, color, r = 0) => items.push({ kind: "box", x, y, w, h, r, color });
  const round = (x, y, w, h, color) => box(x, y, w, h, color, 3);
  const pxw = (size, s) => font.width(size, s);
  const uw = (size, s) => Math.ceil(pxw(size, s) / UI.SCALE);
  const textAt = (px, base, size, s, color, src) => items.push({ kind: "text", px, base, size, s, color, src });
  const text = (x, base, size, s, color, src) => textAt(x * UI.SCALE, base, size, s, color, src);
  const textRight = (right, base, size, s, color, src) => textAt(right * UI.SCALE - pxw(size, s), base, size, s, color, src);
  const fit = (size, s, maxUnits) => font.fit(size, s, maxUnits * UI.SCALE);
  const T = (en, ...args) => (args.length ? fmt(tr(en), ...args) : tr(en));

  function panel(w, bodyH, title, note, hints) {
    const x = UI.PANEL_X, y = UI.PANEL_Y, h = UI.HEAD_H + bodyH + UI.FOOT_H;
    areas.push({ x, y, w, h });
    round(x, y, w, h, COLOR.PANEL);
    text(x + UI.PAD, y + 22, UI.TEXT, title.s, COLOR.FG, title.src);
    if (note) textRight(x + w - UI.PAD, y + 22, UI.SMALL, note.s, COLOR.MUTED, note.src);
    let hx = x + UI.PAD;
    for (const [key, does] of hints) {
      text(hx, y + h - 9, UI.SMALL, key, COLOR.FG, key);
      hx += uw(UI.SMALL, key) + 4;
      text(hx, y + h - 9, UI.SMALL, does.s, COLOR.MUTED, does.src);
      hx += uw(UI.SMALL, does.s) + 12;
    }
    return y + UI.HEAD_H;
  }
  const L = (en, ...a) => ({ s: T(en, ...a), src: en });

  function row(y, label, value, selected) {
    const right = UI.PANEL_X + UI.PANEL_W - UI.PAD;
    if (selected) round(UI.PANEL_X + 6, y, UI.PANEL_W - 12, UI.ROW_H, COLOR.PICK);
    text(UI.PANEL_X + UI.PAD, y + 19, UI.TEXT, label.s, selected ? COLOR.DARK : COLOR.FG, label.src);
    const room = right - (UI.PANEL_X + UI.PAD + uw(UI.TEXT, label.s) + 8);
    const shown = fit(UI.TEXT, value.s, room);
    textRight(right, y + 19, UI.TEXT, shown, selected ? COLOR.DARK : COLOR.MUTED, value.src);
  }
  const recordValue = () => (v.rec_s < 0 ? L("Start") : L("Stop %s", "00:12"));
  const note = { s: `${v.channel}  ${v.db} dB`, src: null };

  if (v.page === "main") {
    const labels = ["Record", "Channel", "Find my channel", "Picture", "Recordings", "Advanced", "Leave Analog"];
    let y = panel(UI.PANEL_W, 7 * UI.ROW_H + 8, L("Analog"), note, [["OK", L("select")], ["Back", L("close")]]);
    labels.forEach((lab, i) => {
      if (i === 6) { box(UI.PANEL_X + UI.PAD, y + 3, UI.PANEL_W - 2 * UI.PAD, 1, COLOR.LINE); y += 8; }
      const value = i === 0 ? recordValue() : i === 1 ? { s: `${v.channel} ›`, src: null } : i === 2 ? L("Scan") : i === 6 ? { s: "", src: null } : { s: "›", src: null };
      row(y, L(lab), value, i === v.row);
      y += UI.ROW_H;
    });
  } else if (v.page === "picture" || v.page === "advanced") {
    const labels = v.page === "picture" ? ["Shape", "Colour", "Black and white", "Video system", "Status line"]
      : ["Decoder", "Auto level", "Antenna", "NTSC V-sign", "Radio width"];
    const picked = labels[v.row];
    const hints = picked === "Radio width" ? [["Back", L("menu")]] : [["‹ ›", L("change")], ["Back", L("menu")]];
    let y = panel(UI.PANEL_W, labels.length * UI.ROW_H, L(v.page === "picture" ? "Picture" : "Advanced"), null, hints);
    labels.forEach((lab, i) => {
      const raw = v.values[lab];
      let value = { s: T(raw), src: raw };
      if (i === v.row && lab !== "Radio width") value = { s: `‹ ${value.s} ›`, src: raw };
      row(y, L(lab), value, i === v.row);
      y += UI.ROW_H;
    });
  } else if (v.page === "loading" || v.page === "leave") {
    const x = UI.PANEL_X + UI.PAD, w = UI.PANEL_W - 2 * UI.PAD;
    if (v.page === "loading") {
      const y = panel(UI.PANEL_W, 70, L("Analog"), note, [["Back", L("close")]]);
      text(x, y + 19, UI.TEXT, T("Loading menu"), COLOR.FG, "Loading menu");
      box(x, y + 34, w, 5, COLOR.LINE);
      box(x + 40, y + 34, 80, 5, COLOR.PICK);
      text(x, y + 60, UI.SMALL, T("Your video keeps running"), COLOR.MUTED, "Your video keeps running");
    } else {
      const y = panel(UI.PANEL_W, 52, L("Leave Analog?"), null, [["OK", L("leave")], ["Back", L("no")]]);
      text(x, y + 18, UI.TEXT, T("The picture goes away and the"), COLOR.MUTED, "The picture goes away and the");
      text(x, y + 38, UI.TEXT, T("normal DJI screen returns."), COLOR.MUTED, "normal DJI screen returns.");
    }
  } else if (v.searching) {
    const w = 300, h = 88, x = (UI.CANVAS_W - w) / 2, y = (UI.CANVAS_H - h) / 2;
    areas.push({ x, y, w, h });
    round(x, y, w, h, COLOR.CARD);
    text(x + 18, y + 36, UI.LARGE, T("Finding your channel"), COLOR.FG, "Finding your channel");
    text(x + 18, y + 64, UI.TEXT, T("Checking %u MHz", v.searching), COLOR.MUTED, "Checking %u MHz");
  } else if (v.card) {
    const w = 300, h = 124, x = (UI.CANVAS_W - w) / 2, y = (UI.CANVAS_H - h) / 2, tx = x + 18;
    areas.push({ x, y, w, h });
    round(x, y, w, h, COLOR.CARD);
    text(tx, y + 34, UI.LARGE, T("No signal on %s", v.channel), COLOR.FG, "No signal on %s");
    text(tx, y + 60, UI.TEXT, T("Is your drone on, and set to"), COLOR.MUTED, "Is your drone on, and set to");
    text(tx, y + 80, UI.TEXT, `${v.channel}, ${v.mhz} MHz?`, COLOR.MUTED, null);
    text(tx, y + 108, UI.TEXT, "OK", COLOR.FG, "OK");
    text(tx + uw(UI.TEXT, "OK") + 8, y + 108, UI.TEXT, T("menu or scan"), COLOR.MUTED, "menu or scan");
  }

  // the warning above the HUD (ui_warning), centred in what the panel leaves free
  const panelRight = v.page === "closed" ? 0 : areas[0].x + areas[0].w;
  const warn = v.warn === "weak" ? ["Weak signal", COLOR.DARK, COLOR.PICK] : v.card && v.page !== "closed" ? ["No signal", COLOR.DARK, COLOR.RED]
    : v.card ? ["No signal", COLOR.DARK, COLOR.RED] : null;
  if (warn) {
    const lo = panelRight ? panelRight + 10 : 20, pad = 12, max = UI.RIGHT - lo - 2 * pad;
    const s0 = T(warn[0]);
    // the goggles build (goggles/m5, n3_ui_ink_fits) takes the small size as well when marks would leave the strip:
    // at UI.TEXT it has 17 units above the baseline and 5 below; a tone over an upper vowel needs more
    const e = font.extent(UI.TEXT, s0);
    const inkFits = -e.top <= WARN_BASE * UI.SCALE && e.bottom <= (UI.WARN_H - WARN_BASE) * UI.SCALE;
    const size = uw(UI.TEXT, s0) <= max && inkFits ? UI.TEXT : UI.SMALL;
    const s = fit(size, s0, max);
    let w = uw(size, s) + 2 * pad;
    w += w & 1;
    const x = Math.floor((lo + UI.RIGHT - w) / 2);
    round(x, UI.WARN_Y, w, UI.WARN_H, warn[2]);
    text(x + pad, UI.WARN_Y + (size === UI.TEXT ? WARN_BASE : 15), size, s, warn[1], warn[0]);
  }

  // the corners (ui_corners): channel with signal bars, goggles voltage
  if (v.status_line && !v.searching) {
    const y = UI.HUD_Y, base = y + 18;
    const mhz = String(v.mhz);
    const chanW = 9 + 19 + 8 + uw(UI.TEXT, v.channel) + 7 + uw(UI.SMALL, mhz) + 10;
    let x = UI.PANEL_X;
    round(x, y, chanW, UI.HUD_H, COLOR.PANEL);
    x += 9;
    for (let i = 0; i < 4; i++) box(x + i * 5, base - 4 - 3 * i, 4, 4 + 3 * i, i >= v.bars ? COLOR.BAR_OFF : v.bars === 1 ? COLOR.PICK : COLOR.FG);
    x += 19 + 8;
    text(x, base, UI.TEXT, v.channel, COLOR.FG, null);
    text(x + uw(UI.TEXT, v.channel) + 7, base, UI.SMALL, mhz, COLOR.MUTED, null);
    const volts = `${Math.floor(v.goggles_mv / 1000)}.${Math.floor(v.goggles_mv / 100) % 10} V`;
    const g = T("Goggles");
    const voltW = 10 + uw(UI.SMALL, g) + 7 + uw(UI.TEXT, volts) + 10;
    const vx = UI.RIGHT - voltW;
    round(vx, y, voltW, UI.HUD_H, COLOR.PANEL);
    text(vx + 10, base, UI.SMALL, g, COLOR.MUTED, "Goggles");
    textRight(UI.RIGHT - 10, base, UI.TEXT, volts, COLOR.FG, null);
  }
  items.areas = areas;
  return items;
}

/**
 * Problems of a laid-out screen: a text that leaves its box, two texts on one line that overlap, a text longer
 * than upstream's item buffer, ink above or below the rows upstream's text box keeps (ui_up, ui_down).
 */
export function checkLayout(items, font, up = UI.UP) {
  const boxes = items.filter((it) => it.kind === "box" && it.r > 0);
  const texts = items.filter((it) => it.kind === "text" && it.s);
  const bytes = (s) => new TextEncoder().encode(s).length;
  const out = texts.map((t) => {
    const width = font.width(t.size, t.s), left = t.px, right = t.px + width;
    const inBox = boxes.find((b) => left >= b.x * UI.SCALE && left < (b.x + b.w) * UI.SCALE &&
      t.base > b.y && t.base <= b.y + b.h);
    const issues = [];
    if (!inBox) issues.push("no-box");
    else if (right > (inBox.x + inBox.w) * UI.SCALE) issues.push("overflow");
    if (bytes(t.s) > UI.ITEM_BYTES) issues.push("bytes");
    const ext = font.extent(t.size, t.s);
    if (-ext.top > up[t.size]) issues.push("up");
    if (ext.bottom > UI.DOWN[t.size]) issues.push("down");
    return { ...t, width, left, right, top: ext.top, bottom: ext.bottom,
      shortened: t.s.endsWith("...") && !String(t.src ?? "").endsWith("..."), issues };
  });
  for (const a of out) for (const b of out) {
    if (a === b || a.base !== b.base || a.left >= b.left) continue;
    if (a.right > b.left) a.issues.push("overlap");
  }
  return out;
}

/** every text a scene shows that came from the translation table, with the room upstream gives it */
export function textsOf(items) {
  return items.filter((it) => it.kind === "text" && it.src);
}
