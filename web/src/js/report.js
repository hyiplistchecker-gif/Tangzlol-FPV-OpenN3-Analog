// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the problem report the user may download. Made in the browser and saved by the user;
// nothing is sent anywhere. Technical lines stay in English (docs/THAI_LOCALIZATION.md).
// Left out on purpose: the serial number, user name, paths, IP address, location and the full user agent.

/** a log kept in memory only, English, with time since the page opened */
export class Log {
  constructor(max = 500) { this.lines = []; this.max = max; this.t0 = Date.now(); }
  add(level, msg) {
    const line = { t: ((Date.now() - this.t0) / 1000).toFixed(1), level, msg: scrub(String(msg)) };
    this.lines.push(line);
    if (this.lines.length > this.max) this.lines.shift();
    return line;
  }
  text() { return this.lines.map((l) => `[${l.t.padStart(7)}s] ${l.level.toUpperCase().padEnd(5)} ${l.msg}`).join("\n"); }
}

/** removes what could identify a person from a log line: long hex/serial-like runs, Windows/Unix user paths, e-mail */
export function scrub(s) {
  return s
    .replace(/[A-Za-z]:\\Users\\[^\\\s]+/g, "C:\\Users\\<user>")
    .replace(/\/(home|Users)\/[^/\s]+/g, "/$1/<user>")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>")
    .replace(/\b(?=[0-9A-Za-z]*\d)[0-9A-Za-z]{12,}\b/g, "<id>");
}

/** the browser in broad terms only: name and major version */
export function browserBrief(ua = "") {
  const m = /(Edg)\/(\d+)/.exec(ua) ?? /(Chrome|Firefox|Version)\/(\d+)/.exec(ua);
  const name = !m ? "unknown" : m[1] === "Edg" ? "Edge" : m[1] === "Version" ? "Safari" : m[1];
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "other";
  return `${name} ${m ? m[2] : ""} on ${os}`.trim();
}

export function buildReport({ app, browser, webusb, device, facts, status, log, lang }) {
  const show = (v) => (v && typeof v === "object" ? Object.entries(v).map(([k, x]) => `${k}=${x}`).join(", ") : String(v));
  const fact = (f) => (f?.ok ? show(f.value) : `unknown (${f?.reason ?? "not read"})`);
  const lines = [
    "OpenN3 Mod Tangzlol_FPV - problem report",
    `app: ${app.version} (${app.commit})`,
    `made: ${new Date().toISOString()}`,
    `browser: ${browser}`,
    `webusb: ${webusb}`,
    `language: ${lang}`,
    "",
    "== device (USB descriptors only; serial number left out) ==",
    device ? Object.entries(device).map(([k, v]) => `${k}: ${v}`).join("\n") : "no device",
    "",
    "== what could be read ==",
    ...["model", "firmware", "battery", "charging", "analog", "backup"].map((k) => `${k}: ${fact(facts?.[k])}`),
    `status: ${status ?? "none"}`,
    "",
    "== log ==",
    log?.text() ?? "",
    "",
    "Nothing in this file was sent anywhere. Check it before you share it.",
  ];
  return lines.join("\n");
}
