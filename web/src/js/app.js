// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the web app page. Connects read-only, shows only what was really read, keeps one
// operation at a time, warns when USB goes away or the page is closed during work, and builds the problem report.
import { config, t } from "./i18n.js";
import { known, unknown } from "./compat.js";
import { identify, describe } from "./device.js";
import { dashboard, SHOWN_ACTIONS } from "./status.js";
import { OpLock } from "./oplock.js";
import { Log, buildReport, browserBrief } from "./report.js";
import { support, choose, paired } from "./usb.js";

const $ = (id) => document.getElementById(id);
const lock = new OpLock();
const log = new Log();
const state = { device: null, ident: null, lost: false, mock: null, latest: null };

const unreadable = () => ({
  firmware: unknown("why.firmware_unknown"), battery: unknown("why.battery_unknown"), charging: unknown("why.battery_unknown"),
  analog: unknown("why.no_backend"), backup: unknown("why.no_backend"), pkg: unknown("why.package_unverified"),
});
let facts = { devices: known(0), model: unknown("why.no_device"), ...unreadable() };

function note(key, kind = "ok") {
  const m = kind === "bad" ? $("alert") : $("message");
  (kind === "bad" ? $("message") : $("alert")).hidden = true;
  m.innerHTML = t(key);   // our own texts only (some hold a link); never device data
  m.className = "msg" + (kind === "warn" ? " warn" : kind === "bad" ? " bad" : "");
  m.hidden = false;
}

function logLine(level, msg) {
  log.add(level, msg);
  $("log").textContent = log.text() || t("log.empty");
}

function fact(label, f, show) {
  const dt = document.createElement("dt");
  dt.textContent = t(label);
  const dd = document.createElement("dd");
  if (f?.ok) dd.textContent = show ? show(f.value) : String(f.value);
  else {
    const u = document.createElement("span");
    u.className = "unknown";
    u.textContent = t("info.unknown");
    dd.append(u);
    if (f?.reason) {
      const w = document.createElement("span");
      w.className = "why";
      w.textContent = t(f.reason);
      dd.append(w);
    }
  }
  return [dt, dd];
}

function render() {
  const connected = !!state.device && !state.lost;
  const d = dashboard(facts, { connected, busy: lock.busy, latest: state.latest });
  state.status = d.status;
  const modelText = (v) => (v === "n3" ? t("val.n3_from_name") : v === "other-goggles" ? t("val.other_goggles") : t("val.other_device"));
  const rows = [
    fact("info.model", facts.model, modelText),
    fact("info.firmware", facts.firmware),
    fact("info.battery", facts.battery, (v) => `${v}%` + (facts.charging?.ok && facts.charging.value ? ` · ${t("val.charging")}` : "")),
    fact("info.connection", known(connected ? t("val.connected") : state.lost ? t("val.lost") : t("val.not_connected"))),
    fact("info.analog", facts.analog, (v) => v.version ?? "-"),
    fact("info.install", facts.analog, (v) => t(v.installed ? (v.healthy ? "status.ready" : "status.needs_check") : "status.not_installed")),
    // the site has no backup backend: the row shows only when a backup state was really read (mock or a future backend)
    ...(facts.backup?.ok ? [fact("info.backup", facts.backup, (v) => (v === "verified" ? t("val.backup_verified") : String(v)))] : []),
    fact("info.compat", d.compat === "unknown" ? unknown("why.firmware_unknown") : known(t(d.compat === "ok" ? "val.compat_ok" : "val.compat_unsupported"))),
  ];
  if (state.ident?.ids) {
    rows.push(fact("info.usb_id", known(state.ident.ids.hex)));
    rows.push(fact("info.usb_name", state.device?.productName ? known(state.device.productName) : unknown(null)));
  }
  $("facts").replaceChildren(...rows.flat());
  const st = $("status");
  st.textContent = t(d.status);
  st.className = "pill " + ({ "status.ready": "ok", "status.unsupported": "bad", "status.update": "warn", "status.needs_check": "warn", "status.unknown": "warn" }[d.status] ?? "");
  $("actions").replaceChildren(...SHOWN_ACTIONS.map((a) => {
    const wrap = document.createElement("div");
    wrap.className = "action";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn" + (a === "check" ? " primary" : "");
    b.textContent = t("act." + a);
    b.dataset.action = a;
    const s = d.actions[a];
    if (!s.enabled) {
      b.setAttribute("aria-disabled", "true");
      const ul = document.createElement("ul");
      ul.className = "why-list";
      ul.id = "why-" + a;
      for (const r of s.reasons) { const li = document.createElement("li"); li.textContent = t(r); ul.append(li); }
      b.setAttribute("aria-describedby", ul.id);
      wrap.append(b, ul);
    } else wrap.append(b);
    return wrap;
  }));
  $("connect").hidden = connected;
  $("disconnect").hidden = !connected;
  $("connect").disabled = lock.busy;
}

const STEPS = ["progress.webusb", "progress.paired", "progress.identity", "progress.compare"];
function progress(step, failed = false) {
  $("progress").hidden = false;
  $("progress-steps").replaceChildren(...STEPS.map((k, i) => {
    const li = document.createElement("li");
    li.textContent = t(k);
    li.dataset.state = i < step ? "done" : i === step ? (failed ? "fail" : "run") : "todo";
    return li;
  }));
  const pct = Math.round((Math.min(step, STEPS.length) / STEPS.length) * 100);
  $("bar-fill").style.width = pct + "%";
  $("progress").querySelector(".bar").setAttribute("aria-valuenow", String(pct));
  $("progress-label").textContent = failed ? t("progress.failed") : step >= STEPS.length ? t("progress.done") : t(STEPS[step]);
}

/** reads everything this version can read; never reports a value it did not read */
async function inspect(device, signal) {
  progress(0);
  const sup = state.mock ? "ok" : support();
  logLine("info", `webusb support: ${sup}`);
  if (sup !== "ok") { progress(0, true); note(sup === "insecure" ? "msg.insecure" : "msg.no_webusb", "bad"); return; }
  progress(1);
  const list = state.mock ? [device] : await paired(navigator.usb);
  if (signal.aborted) throw new Error("aborted: " + signal.reason);
  const count = state.mock ? state.mock.facts.devices.value : list.length;
  if (!state.mock && !list.includes(device)) {   // gone before its disconnect event: fail closed
    state.lost = true;
    logLine("warn", "the chosen device is no longer in the allowed list");
    throw new Error("lost: device not plugged in");
  }
  logLine("info", `allowed DJI devices plugged in: ${count}`);
  progress(2);
  state.ident = identify(device);
  logLine("info", `usb descriptors: ${JSON.stringify(describe(device))}`);
  logLine("info", `model: ${state.ident.model.ok ? state.ident.model.value : "unknown (" + state.ident.model.reason + ")"}${state.ident.basis ? " [" + state.ident.basis + "]" : ""}`);
  progress(3);
  facts = state.mock ? { ...state.mock.facts } : { devices: known(count), model: state.ident.model, ...unreadable() };
  if (!state.mock && state.ident.kind !== "goggles") facts.model = known("other");
  logLine("info", `firmware/battery/analog: ${state.mock ? "mock values" : "not readable without the goggles' root channel (not built)"}`);
  progress(4);
  if (count > 1) note("msg.multiple", "bad");
  else if (state.ident.kind !== "goggles") note("msg.wrong_device", "bad");
  else if (facts.model.ok && facts.model.value === "other-goggles") note("msg.other_goggles", "warn");
  else note("msg.connected");
}

async function connect() {
  const r = await lock.run("connect", async (signal) => {
    if (!state.mock) {
      const sup = support();
      if (sup !== "ok") { note(sup === "insecure" ? "msg.insecure" : "msg.no_webusb", "bad"); logLine("warn", `webusb: ${sup}`); return; }
      const c = await choose(navigator.usb);
      if (c.error) { note(c.error, c.error === "msg.cancelled" ? "warn" : "bad"); logLine("warn", c.detail); return; }
      state.device = c.device;
    } else state.device = state.mock.usb;
    state.lost = false;
    render();
    await inspect(state.device, signal);
  });
  if (!r.ran) { note("msg.refused", "warn"); logLine("warn", `refused ${r.refused}: ${r.running} running`); }
  if (r.error) failed(r.error);
  render();
}

// a check that stopped: the USB-unplug message stays if that was the cause
function failed(err) {
  logLine("error", String(err?.stack ?? err));
  if (state.lost) { note("msg.disconnected", "bad"); $("progress").hidden = true; }
  else { note("msg.error", "bad"); progress(STEPS.length - 1, true); }
}

async function check() {
  if (!state.device) return;
  const r = await lock.run("check", (signal) => inspect(state.device, signal));
  if (!r.ran) note("msg.refused", "warn");
  if (r.error) failed(r.error);
  render();
}

function disconnect() {
  state.device = null; state.ident = null; state.lost = false;
  facts = { devices: known(0), model: unknown("why.no_device"), ...unreadable() };
  $("message").hidden = true; $("alert").hidden = true; $("progress").hidden = true;
  logLine("info", "disconnected by the user (nothing to close: the device was never opened)");
  render();
}

function report() {
  const text = buildReport({
    app: { version: config.version, commit: config.commit }, browser: browserBrief(navigator.userAgent),
    webusb: state.mock ? "mock" : support(), device: state.device ? describe(state.device) : null, facts,
    status: state.status, log, lang: config.lang,
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  a.download = `openn3-tangzlol-report-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  note("msg.report_saved");
  logLine("info", "report saved locally");
}

$("connect").addEventListener("click", connect);
$("disconnect").addEventListener("click", disconnect);
$("actions").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-action]");
  if (!b || b.getAttribute("aria-disabled") === "true") return;   // off: nothing happens, the reasons are shown
  if (b.dataset.action === "check") check();
  else if (b.dataset.action === "report") report();
});
lock.onChange(render);

// USB gone while connected: say so, stop the running check
navigator.usb?.addEventListener("disconnect", (e) => {
  if (state.device && e.device === state.device) {
    state.lost = true;
    lock.abort("usb disconnected");
    note("msg.disconnected", "bad");
    $("progress").hidden = true;
    logLine("warn", "usb disconnect event for the connected device");
    render();
  }
});
navigator.usb?.addEventListener("connect", (e) => logLine("info", `usb connect event ${e.device?.vendorId?.toString(16)}:${e.device?.productId?.toString(16)}`));
window.addEventListener("beforeunload", (e) => { if (lock.busy) { e.preventDefault(); e.returnValue = t("msg.leave_warning"); } });

async function mockSetup() {
  const { SCENARIOS, LATEST } = await import("./mock.js");
  const slot = $("mock-slot");
  const box = document.createElement("div");
  box.className = "card mock";
  box.setAttribute("role", "note");
  const p = document.createElement("p");
  p.textContent = t("mock.banner");
  const label = document.createElement("label");
  label.textContent = t("mock.pick");
  const sel = document.createElement("select");
  sel.id = "mock-select";
  for (const k of ["", ...Object.keys(SCENARIOS)]) { const o = document.createElement("option"); o.value = k; o.textContent = k || "— real WebUSB —"; sel.append(o); }
  label.append(sel);
  box.append(p, label);
  slot.append(box);
  const pick = (k) => { state.mock = k ? SCENARIOS[k] : null; state.latest = k ? LATEST : null; disconnect(); logLine("info", `mock scenario: ${k || "off"}`); };
  sel.addEventListener("change", () => pick(sel.value));
  const q = new URLSearchParams(location.search).get("mock");
  if (q && SCENARIOS[q]) { sel.value = q; pick(q); }
}

if (config.dev) mockSetup();
logLine("info", `page ready, version ${config.version}, webusb ${support()}`);
if (support() !== "ok" && !config.dev) note(support() === "insecure" ? "msg.insecure" : "msg.no_webusb", "warn");
render();
