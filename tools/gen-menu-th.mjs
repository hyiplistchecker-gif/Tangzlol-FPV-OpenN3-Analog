// SPDX-License-Identifier: GPL-3.0-or-later
// Writes goggles/thai/n3_menu_th.h from goggles/thai/menu_th.tsv: the table the goggles build (M5) looks texts up in.
// node tools/gen-menu-th.mjs          write the header
// node tools/gen-menu-th.mjs --check  exit 1 when the header is not what the table gives (tests use menuThHeader())
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const TSV = path.join(root, "goggles/thai/menu_th.tsv");
export const HEADER = path.join(root, "goggles/thai/n3_menu_th.h");

const cstr = (s) => {
  if (/[\x00-\x1f\x7f]/.test(s)) throw new Error(`control character in ${JSON.stringify(s)}`);
  return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
};

export function menuThHeader(tsv = fs.readFileSync(TSV, "utf8")) {
  const rows = [];
  const seen = new Set();
  for (const line of tsv.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const [en, th, where = ""] = line.split("\t");
    if (!en || !th) throw new Error(`menu_th.tsv: line without English and Thai: ${JSON.stringify(line)}`);
    if (seen.has(en)) throw new Error(`menu_th.tsv: ${en} twice`);
    // n3_ui_tr fills the Thai's %s/%u from the English, in order, two at most
    const holes = (s) => (s.match(/%./g) ?? []).join("");
    if (holes(en) !== holes(th) || !/^(%[su]){0,2}$/.test(holes(en)))
      throw new Error(`menu_th.tsv: ${en}: placeholders ${holes(en)} vs ${holes(th)} (only %s and %u, at most two, same order)`);
    if (Buffer.byteLength(th) > 95) throw new Error(`menu_th.tsv: ${th} is longer than upstream's 95-byte text`);
    seen.add(en);
    rows.push(`    { ${cstr(en)}, ${cstr(th)}, ${cstr(where)} },`);
  }
  return `/* SPDX-License-Identifier: GPL-3.0-or-later */
/* OpenN3 Mod Tangzlol_FPV: English -> Thai for the texts n3_analog_disp draws (OpenN3Display v0.4.2).
 * Made by tools/gen-menu-th.mjs from goggles/thai/menu_th.tsv. Do not edit. %s and %u are matched by
 * n3_ui_tr() in goggles/m5/n3_ui_thai.h against the text upstream formatted. where: the third column (tests). */
#ifndef N3_MENU_TH_H
#define N3_MENU_TH_H
static const struct { const char *en, *th, *where; } n3_menu_th[] = {
${rows.join("\n")}
};
#define N3_MENU_TH_COUNT (sizeof n3_menu_th / sizeof n3_menu_th[0])
#endif
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const want = menuThHeader();
  if (process.argv.includes("--check")) {
    const have = fs.existsSync(HEADER) ? fs.readFileSync(HEADER, "utf8") : "";
    if (have !== want) { console.error("goggles/thai/n3_menu_th.h is out of date: run node tools/gen-menu-th.mjs"); process.exit(1); }
  } else {
    fs.writeFileSync(HEADER, want);
    console.log(`wrote ${path.relative(root, HEADER)}`);
  }
}
