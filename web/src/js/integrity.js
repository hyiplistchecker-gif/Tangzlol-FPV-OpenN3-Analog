// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: SHA-256 checks of a package and of a backup, before anything would use them.
// Same idea as upstream's SHA256SUMS.txt and backup manifest.json (OpenN3Display docs/SAFETY.md): every file listed,
// every hash equal, nothing extra, nothing missing. Pure: the files are given as { name: Uint8Array }.

export async function sha256hex(bytes, subtle = globalThis.crypto.subtle) {
  const h = new Uint8Array(await subtle.digest("SHA-256", bytes));
  return Array.from(h, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** "hash  name" lines as in SHA256SUMS.txt → Map(name → hash); throws on a malformed line */
export function parseSums(text) {
  const out = new Map();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = /^([0-9a-f]{64}) [ *](.+)$/.exec(line);
    if (!m) throw new Error(`bad SHA256SUMS line: ${line.slice(0, 80)}`);
    if (out.has(m[2])) throw new Error(`listed twice: ${m[2]}`);
    out.set(m[2], m[1]);
  }
  return out;
}

/** { ok, problems[] } with problems as { key, file } (i18n keys under integrity.*) */
export async function verifyFiles(sums, files) {
  const problems = [];
  if (sums.size === 0) problems.push({ key: "integrity.empty" });
  for (const [name, want] of sums) {
    if (!Object.hasOwn(files, name)) { problems.push({ key: "integrity.missing", file: name }); continue; }
    const got = await sha256hex(files[name]);
    if (got !== want) problems.push({ key: "integrity.mismatch", file: name });
  }
  for (const name of Object.keys(files)) if (!sums.has(name)) problems.push({ key: "integrity.extra", file: name });
  return { ok: problems.length === 0, problems };
}

/**
 * A backup is usable only if its manifest names the device it came from (the tag from device.js, never the
 * serial number), says it is complete, and every file it lists is there with its hash.
 * manifest: { format: 1, device: tag, complete: true, files: { name: sha256 } }
 */
export async function verifyBackup(manifest, files, deviceTag) {
  const problems = [];
  if (!manifest || manifest.format !== 1) problems.push({ key: "integrity.bad_manifest" });
  else {
    if (!deviceTag || manifest.device !== deviceTag) problems.push({ key: "integrity.other_device" });
    if (manifest.complete !== true) problems.push({ key: "integrity.incomplete" });
    const r = await verifyFiles(new Map(Object.entries(manifest.files ?? {})), files);
    problems.push(...r.problems);
  }
  return { ok: problems.length === 0, problems };
}

/** where a device's backups are kept: one folder per device tag, so two goggles never share one */
export const backupFolder = (deviceTag) => {
  if (!/^[0-9a-f]{12}$/.test(deviceTag ?? "")) throw new Error("no device tag");
  return `openn3-tangzlol-backups/${deviceTag}/`;
};
