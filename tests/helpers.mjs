// SPDX-License-Identifier: GPL-3.0-or-later
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
export const json = (rel) => JSON.parse(read(rel));
