// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the "Thai on the goggles" page. Paints goggles-screens.js layouts on a 1920x1080 canvas
// with the goggles' own glyphs (goggles-atlas.json) and lists the text check of the scene.
import { config, t } from "./i18n.js";
import { GogglesFont } from "./goggles-font.js";
import { layout, checkLayout, parseMenuTable, UI } from "./goggles-screens.js";

const canvas = document.getElementById("goggles");
const ctx = canvas.getContext("2d");
const status = document.getElementById("atlas-status");
const screenSel = document.getElementById("screen");
const tbody = document.querySelector("#fit tbody");

function background() {
  // a drawing in place of the camera picture: sky, horizon, ground
  const g = ctx.createLinearGradient(0, 0, 0, 1080);
  g.addColorStop(0, "#3d6f9e"); g.addColorStop(0.55, "#9cc3de"); g.addColorStop(0.56, "#5f7f45"); g.addColorStop(1, "#2f4423");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1920, 1080);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  for (let i = 0; i < 6; i++) ctx.fillRect(200 + i * 300, 640 + (i % 2) * 40, 160, 12);
}

function paintText(font, it, up) {
  const width = Math.max(1, font.width(it.size, it.s)) + 60;
  const top = it.base * UI.SCALE - up[it.size], h = up[it.size] + UI.DOWN[it.size];
  const buf = new Uint8Array(width * h);
  font.draw(buf, width, h, it.size, 30, up[it.size], it.s);   // clipped to the text box, as on the goggles
  const img = ctx.createImageData(width, h);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(it.color.slice(i, i + 2), 16));
  for (let i = 0; i < buf.length; i++) { img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = buf[i]; }
  const off = new OffscreenCanvas(width, h);
  off.getContext("2d").putImageData(img, 0, 0);
  ctx.drawImage(off, it.px - 30, top);
}

function paint(font, tr, lang) {
  background();
  const items = layout(screenSel.value, font, tr);
  const up = lang === "th" ? UI.TH_UP : UI.UP;
  for (const it of items) {
    if (it.kind === "box") {
      ctx.fillStyle = it.color;
      ctx.beginPath();
      ctx.roundRect(it.x * UI.SCALE, it.y * UI.SCALE, it.w * UI.SCALE, it.h * UI.SCALE, it.r * UI.SCALE);
      ctx.fill();
    } else if (it.s) paintText(font, it, up);
  }
  const rows = checkLayout(items, font, up).filter((r) => r.src);
  const en = new Map(checkLayout(layout(screenSel.value, font), font).map((r) => [r.src + "@" + r.base, r]));
  tbody.replaceChildren(...rows.map((r) => {
    const tr2 = document.createElement("tr");
    const bad = r.issues.length > 0 || r.shortened;
    const e = en.get(r.src + "@" + r.base);
    for (const [txt, cls] of [[e?.s ?? r.src, ""], [r.s, ""], [`${r.width} px (EN ${e?.width ?? "-"} px)`, ""],
      [bad ? `${t("goggles.fit_over")} ${r.issues.join(", ")}` : t("goggles.fit_ok"), bad ? "over" : "ok"]]) {
      const td = document.createElement("td");
      td.textContent = txt;
      if (cls) td.className = cls;
      tr2.append(td);
    }
    return tr2;
  }));
}

async function main() {
  try {
    const [atlas, table] = await Promise.all([
      fetch(config.static + "goggles-atlas.json").then((r) => r.json()),
      fetch(config.static + "menu_th.tsv").then((r) => r.text()),
    ]);
    const font = new GogglesFont(atlas);
    const map = parseMenuTable(table);
    const th = (s) => map.get(s)?.th ?? s;
    const draw = () => {
      const lang = document.querySelector("input[name=glang]:checked").value;
      paint(font, lang === "th" ? th : (s) => s, lang);
    };
    screenSel.addEventListener("change", draw);
    for (const r of document.querySelectorAll("input[name=glang]")) r.addEventListener("change", draw);
    draw();
    status.hidden = true;
  } catch (e) {
    status.textContent = t("msg.error");
    console.error(e);
  }
}
main();
