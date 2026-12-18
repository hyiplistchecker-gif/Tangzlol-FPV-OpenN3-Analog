// SPDX-License-Identifier: GPL-3.0-or-later
// Device identity, fail-closed checks, dashboard states, one operation at a time, integrity, report.
import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { identify, describe, deviceTag } from "../web/src/js/device.js";
import { preflight, compatibility, known, unknown, SUPPORTED_FIRMWARE, MIN_BATTERY } from "../web/src/js/compat.js";
import { dashboard, BACKENDS, ACTIONS } from "../web/src/js/status.js";
import { OpLock } from "../web/src/js/oplock.js";
import { sha256hex, parseSums, verifyFiles, verifyBackup, backupFolder } from "../web/src/js/integrity.js";
import { Log, scrub, buildReport, browserBrief } from "../web/src/js/report.js";
import { support, choose } from "../web/src/js/usb.js";
import { parseHash } from "../web/src/js/handoff.js";

const dji = (name, pid = 0x20) => ({ vendorId: 0x2ca3, productId: pid, productName: name, serialNumber: "ABC123DEF456GHI" });
const good = () => ({ devices: known(1), model: known("n3"), firmware: known("01.00.0900"), battery: known(80), charging: known(false),
  backup: known("verified"), pkg: known("verified"), analog: known({ installed: true, version: "0.4.2", healthy: true }) });

test("identity: N3 and Goggles 3 share 2CA3:0020, so the ID alone never says N3", () => {
  assert.equal(identify(dji(null)).model.ok, false);
  assert.equal(identify(dji("DJI Goggles")).model.reason, "why.model_same_usb_id");
  assert.equal(identify(dji("DJI Goggles N3")).model.value, "n3");
  assert.equal(identify(dji("DJI Goggles N3")).basis, "usb-name-unverified");
  assert.equal(identify(dji("DJI Goggles 3")).model.value, "other-goggles");
  assert.equal(identify(dji("DJI Goggles 2")).model.value, "other-goggles");
  assert.equal(identify({ vendorId: 0x1234, productId: 1 }).kind, "other");
  assert.equal(identify(dji("x", 0x1f)).kind, "dji-other");
  assert.equal(identify(null).kind, "none");
});

test("descriptors shown never include the serial number", async () => {
  const d = describe(dji("DJI Goggles N3"));
  assert.equal(d.serial, "present (hidden)");
  assert.ok(!JSON.stringify(d).includes("ABC123"));
  const tag = await deviceTag(dji("n3"), webcrypto.subtle);
  assert.match(tag, /^[0-9a-f]{12}$/);
  assert.notEqual(tag, await deviceTag({ ...dji("n3"), serialNumber: "OTHER" }, webcrypto.subtle));
  assert.equal(await deviceTag({ vendorId: 1, productId: 2 }, webcrypto.subtle), null);
});

test("preflight passes only when everything is known and good", () => {
  assert.deepEqual(preflight(good()), { allowed: true, reasons: [] });
  assert.deepEqual(SUPPORTED_FIRMWARE, ["01.00.0900"]);
  assert.equal(MIN_BATTERY, 40);
});

test("preflight fails closed on every unknown or bad fact", () => {
  const cases = [
    [{ firmware: unknown("x") }, "why.firmware_unknown"],
    [{ firmware: known("01.00.1000") }, "why.firmware_unsupported"],
    [{ model: unknown("x") }, "why.model_unknown"],
    [{ model: known("other-goggles") }, "why.wrong_model"],
    [{ battery: known(39) }, "why.battery_low"],
    [{ battery: unknown("x") }, "why.battery_unknown"],
    [{ devices: known(2) }, "why.multiple"],
    [{ devices: known(0) }, "why.no_device"],
    [{ backup: unknown("x") }, "why.backup_missing"],
    [{ backup: known("partial") }, "why.backup_missing"],
    [{ pkg: known("bad") }, "why.package_unverified"],
    [{ model: undefined }, "why.model_unknown"],
  ];
  for (const [over, why] of cases) {
    const r = preflight({ ...good(), ...over });
    assert.equal(r.allowed, false, why);
    assert.ok(r.reasons.includes(why), `${why}: ${r.reasons}`);
  }
  assert.equal(preflight({ ...good(), battery: known(10), charging: known(true) }).allowed, true, "charging is enough");
  assert.equal(preflight({}).allowed, false);
});

test("compatibility: unsupported model or firmware wins, unknown otherwise", () => {
  assert.equal(compatibility(good()), "ok");
  assert.equal(compatibility({ ...good(), firmware: unknown("x") }), "unknown");
  assert.equal(compatibility({ ...good(), firmware: known("01.00.1000") }), "unsupported");
  assert.equal(compatibility({ model: known("other-goggles") }), "unsupported");
});

test("no write back end exists in this release: every change button is off with a reason", () => {
  assert.deepEqual(Object.values(BACKENDS), [false, false, false, false, false]);
  const d = dashboard(good(), { connected: true, latest: "0.4.2" });
  for (const a of ["install", "update", "repair", "uninstall", "backup"]) {
    assert.equal(d.actions[a].enabled, false, a);
    assert.ok(d.actions[a].reasons.includes("why.no_backend"), a);
  }
  assert.equal(d.actions.check.enabled, true);
  assert.equal(d.actions.report.enabled, true);
  assert.deepEqual(Object.keys(d.actions).sort(), [...ACTIONS].sort());
});

test("dashboard states", () => {
  const st = (over, opt = {}) => dashboard({ ...good(), ...over }, { connected: true, latest: "0.4.2", ...opt }).status;
  assert.equal(st({}, { connected: false }), "status.not_connected");
  assert.equal(st({}), "status.ready");
  assert.equal(st({ analog: known({ installed: false, version: null, healthy: false }) }), "status.not_installed");
  assert.equal(st({ analog: known({ installed: true, version: "0.4.1", healthy: true }) }), "status.update");
  assert.equal(st({ analog: known({ installed: true, version: "0.4.2", healthy: false }) }), "status.needs_check");
  assert.equal(st({ firmware: known("01.00.1000") }), "status.unsupported");
  assert.equal(st({ model: known("other-goggles") }), "status.unsupported");
  assert.equal(st({ analog: unknown("x") }), "status.unknown");
  // what a real connection gives in this release
  assert.equal(st({ firmware: unknown("a"), battery: unknown("b"), analog: unknown("c"), model: unknown("d") }), "status.unknown");
});

test("while busy nothing else may start, the report included", () => {
  const d = dashboard(good(), { connected: true, busy: true });
  for (const a of ACTIONS) assert.equal(d.actions[a].enabled, false, a);
});

test("one operation at a time: a second press is refused, not queued", async () => {
  const lock = new OpLock();
  let release;
  const first = lock.run("check", () => new Promise((r) => (release = r)));
  const second = await lock.run("check", async () => "ran twice");
  assert.deepEqual({ ran: second.ran, running: second.running }, { ran: false, running: "check" });
  assert.equal(lock.busy, true);
  release("done");
  assert.equal((await first).value, "done");
  assert.equal(lock.busy, false);
  const again = await lock.run("x", async () => 1);
  assert.equal(again.value, 1);
});

test("abort reaches the running operation (USB unplugged)", async () => {
  const lock = new OpLock();
  const p = lock.run("check", (signal) => new Promise((_, rej) => signal.addEventListener("abort", () => rej(new Error(signal.reason)))));
  lock.abort("usb disconnected");
  const r = await p;
  assert.equal(r.error.message, "usb disconnected");
  assert.equal(lock.busy, false);
});

test("an error frees the lock", async () => {
  const lock = new OpLock();
  const r = await lock.run("x", async () => { throw new Error("boom"); });
  assert.equal(r.error.message, "boom");
  assert.equal(lock.busy, false);
});

const enc = (s) => new TextEncoder().encode(s);
test("SHA-256 known value", async () => {
  assert.equal(await sha256hex(enc("abc")), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("package check: missing, changed, extra and empty all fail", async () => {
  const a = enc("file a"), b = enc("file b");
  const sums = parseSums(`${await sha256hex(a)}  a.bin\n${await sha256hex(b)} *b.bin\n`);
  assert.equal((await verifyFiles(sums, { "a.bin": a, "b.bin": b })).ok, true);
  const r1 = await verifyFiles(sums, { "a.bin": a });
  assert.deepEqual(r1.problems, [{ key: "integrity.missing", file: "b.bin" }]);
  const r2 = await verifyFiles(sums, { "a.bin": a, "b.bin": enc("file B") });
  assert.deepEqual(r2.problems, [{ key: "integrity.mismatch", file: "b.bin" }]);
  const r3 = await verifyFiles(sums, { "a.bin": a, "b.bin": b, "c.bin": a });
  assert.deepEqual(r3.problems, [{ key: "integrity.extra", file: "c.bin" }]);
  assert.equal((await verifyFiles(new Map(), {})).ok, false);
  assert.throws(() => parseSums("nothex  a.bin"));
  assert.throws(() => parseSums(`${"a".repeat(64)}  x\n${"b".repeat(64)}  x`));
});

test("backup check: other device, incomplete, missing file all fail; folders per device", async () => {
  const img = enc("vendor image");
  const m = { format: 1, device: "0123456789ab", complete: true, files: { "vendor.img": await sha256hex(img) } };
  assert.equal((await verifyBackup(m, { "vendor.img": img }, "0123456789ab")).ok, true);
  assert.deepEqual((await verifyBackup(m, { "vendor.img": img }, "ffffffffffff")).problems.map((p) => p.key), ["integrity.other_device"]);
  assert.deepEqual((await verifyBackup({ ...m, complete: false }, { "vendor.img": img }, "0123456789ab")).problems.map((p) => p.key), ["integrity.incomplete"]);
  assert.deepEqual((await verifyBackup(m, {}, "0123456789ab")).problems.map((p) => p.key), ["integrity.missing"]);
  assert.equal((await verifyBackup(null, {}, "0123456789ab")).ok, false);
  assert.equal((await verifyBackup(m, { "vendor.img": img }, null)).ok, false);
  assert.notEqual(backupFolder("0123456789ab"), backupFolder("ffffffffffff"));
  assert.throws(() => backupFolder(undefined));
  assert.throws(() => backupFolder("../../etc"));
});

test("report: nothing personal, technical lines English", () => {
  assert.equal(scrub("C:\\Users\\thani\\x"), "C:\\Users\\<user>\\x");
  assert.equal(scrub("/home/pilot/a"), "/home/<user>/a");
  assert.equal(scrub("mail me@example.com"), "mail <email>");
  assert.equal(scrub("serial 1A2B3C4D5E6F7G"), "serial <id>");
  assert.equal(scrub("usb 2CA3:0020"), "usb 2CA3:0020");
  const log = new Log();
  log.add("info", "device ABCDEF1234567890 at C:\\Users\\someone");
  const text = buildReport({ app: { version: "v", commit: "c" }, browser: browserBrief("Mozilla/5.0 (Windows NT 10.0) Chrome/131.0.0.0 Safari/537.36"),
    webusb: "ok", device: describe(dji("DJI Goggles N3")), facts: { firmware: unknown("why.firmware_unknown"), analog: known({ installed: true, version: "0.4.1", healthy: true }) }, status: "status.update", log, lang: "th" });
  assert.doesNotMatch(text, /ABCDEF1234567890|someone|ABC123DEF456GHI/);
  assert.match(text, /browser: Chrome 131 on Windows/);
  assert.match(text, /firmware: unknown \(why.firmware_unknown\)/);
  assert.match(text, /analog: installed=true, version=0.4.1, healthy=true/);
  assert.match(text, /status: status.update/);
  assert.match(text, /Nothing in this file was sent anywhere/);
  assert.equal(browserBrief("Mozilla/5.0 (Windows NT 10.0) Chrome/131 Edg/131.0"), "Edge 131 on Windows");
  const small = new Log(3);
  for (let i = 0; i < 10; i++) small.add("info", String(i));
  assert.equal(small.lines.length, 3);
});

test("WebUSB support: insecure page, browser without WebUSB", () => {
  assert.equal(support({ usb: {} }, false), "insecure");
  assert.equal(support({}, true), "no_webusb");
  assert.equal(support({ usb: {} }, true), "ok");
});

test("chooser: cancel, refusal and the filter used", async () => {
  let filters;
  const ok = await choose({ requestDevice: async (o) => { filters = o.filters; return dji("x"); } });
  assert.deepEqual(filters, [{ vendorId: 0x2ca3 }]);
  assert.ok(ok.device);
  const err = (name) => ({ requestDevice: async () => { const e = new Error("m"); e.name = name; throw e; } });
  assert.equal((await choose(err("NotFoundError"))).error, "msg.cancelled");
  assert.equal((await choose(err("SecurityError"))).error, "msg.security");
  assert.equal((await choose(err("Other"))).error, "msg.error");
});

test("the site never opens, claims or transfers to a USB device", async () => {
  const fs = await import("node:fs");
  const src = fs.readdirSync(new URL("../web/src/js/", import.meta.url)).map((f) => fs.readFileSync(new URL(`../web/src/js/${f}`, import.meta.url), "utf8")).join("\n");
  assert.doesNotMatch(src, /\.open\(\)|claimInterface|transferIn|transferOut|controlTransfer|selectConfiguration|isochronous/);
  assert.doesNotMatch(src, /fetch\(\s*["']https?:/, "no request to another site");
});

// Install hand-off: the SHA-256 the user pastes must never be silently "repaired" into a false match.
const H = "a".repeat(64), HU = "A".repeat(64);
test("parseHash accepts a clean 64-hex digest, any case, with separators", () => {
  assert.deepEqual(parseHash(H), { state: "ok", hash: H });
  assert.deepEqual(parseHash(HU), { state: "ok", hash: H });
  assert.deepEqual(parseHash("  " + H + "  "), { state: "ok", hash: H });
  const grouped = H.replace(/(.{8})/g, "$1 ").trim(); // spaces between groups
  assert.deepEqual(parseHash(grouped), { state: "ok", hash: H });
  assert.equal(parseHash(H.replace(/(.{4})/g, "$1:").replace(/:$/, "")).state, "ok");
});
test("parseHash strips a sha256: / SHA-256: label without eating its digits", () => {
  assert.deepEqual(parseHash("sha256:" + H), { state: "ok", hash: H });
  assert.deepEqual(parseHash("SHA-256: " + H), { state: "ok", hash: H });
  assert.deepEqual(parseHash("SHA256 = " + H), { state: "ok", hash: H });
});
test("parseHash reads a SHA256SUMS line and keeps only the digest", () => {
  assert.deepEqual(parseHash(H + "  OpenN3Display-Portable-Windows-x64.zip"), { state: "ok", hash: H });
  assert.deepEqual(parseHash(H + " *OpenN3Display-Portable-Windows-x64.zip"), { state: "ok", hash: H });
});
test("parseHash rejects non-hex, wrong length, and never auto-fixes a corrupted digest", () => {
  assert.equal(parseHash("a".repeat(32) + "z" + "a".repeat(32)).state, "invalid"); // would have falsely matched before
  assert.equal(parseHash(H + "ab").state, "invalid"); // too long
  assert.equal(parseHash("g".repeat(64)).state, "invalid"); // non-hex
  assert.equal(parseHash("deadbeef").state, "incomplete"); // still typing
  assert.equal(parseHash("").state, "empty");
  assert.equal(parseHash("   ").state, "empty");
});
test("parseHash takes GitHub's own digest format (v0.4.2 Releases)", () => {
  const gh = "964ef7521ff83216d880e38389e7ba78a7e367f2692ae9c2dea5ab83ea9312f5";
  assert.deepEqual(parseHash("sha256:" + gh), { state: "ok", hash: gh });
});
test("parseHash rejects several lines and hex-only remainders instead of picking the first digest", () => {
  assert.equal(parseHash(H + " " + H).state, "invalid"); // a SHA-512 split in two, or two digests
  assert.equal(parseHash(H + "\n" + H).state, "invalid");
  assert.equal(parseHash(H + "  a.zip\n" + H + "  b.zip").state, "invalid"); // a whole SHA256SUMS file
  assert.equal(parseHash(H + " a").state, "invalid"); // 65 hex with a space
});
test("parseHash: separators alone are invalid, a half-typed label waits", () => {
  for (const s of ["---", ":::", " - : "]) assert.equal(parseHash(s).state, "invalid", JSON.stringify(s));
  for (const s of ["s", "sh", "sha", "sha-", "sha2", "SHA-25", "sha256", "sha256:", "SHA-256: "]) assert.equal(parseHash(s).state, "incomplete", s);
});
test("parseHash: two digests joined by punctuation are not a SHA256SUMS line", () => {
  for (const sep of [" - ", " , ", " ; ", " : "]) assert.equal(parseHash(H + sep + H).state, "invalid", JSON.stringify(sep));
  assert.deepEqual(parseHash(H + "  OpenN3Display-Portable-Windows-x64.zip"), { state: "ok", hash: H }); // still accepted
});
