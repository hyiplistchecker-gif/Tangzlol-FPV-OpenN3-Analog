// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: what the goggles must be before anything may change on them. Fail closed:
// a value that could not be read is never taken as good.
// Source of the values: OpenN3Display v0.4.2 device/compatibility.json and docs/SAFETY.md (docs/UPSTREAM_BASELINE.md).

export const DJI_VID = 0x2ca3;
/** N3 and Goggles 3 both enumerate as 2CA3:0020 (upstream usb_state.py; tinkerglass contract/device.json pid 32). */
export const GOGGLES_PID = 0x0020;
export const N3_TARGET = "e3t_zv300";
export const SUPPORTED_FIRMWARE = Object.freeze(["01.00.0900"]);
export const MIN_BATTERY = 40; // percent, or charging (upstream SAFETY.md rule 5)

/** a value read from the goggles, or why it could not be read */
export const known = (value) => ({ ok: true, value });
export const unknown = (reason) => ({ ok: false, reason });

/**
 * Checks before a change on the goggles. facts: { model, firmware, battery, charging, devices, backup, pkg }
 * (each known() or unknown()). Returns { allowed, reasons[] } with reasons as i18n keys.
 */
export function preflight(facts) {
  const reasons = [];
  const need = (cond, key) => { if (!cond) reasons.push(key); };
  need(facts.devices?.ok && facts.devices.value === 1, facts.devices?.ok && facts.devices.value > 1 ? "why.multiple" : "why.no_device");
  need(facts.model?.ok && facts.model.value === "n3", facts.model?.ok ? "why.wrong_model" : "why.model_unknown");
  need(facts.firmware?.ok && SUPPORTED_FIRMWARE.includes(facts.firmware.value),
    facts.firmware?.ok ? "why.firmware_unsupported" : "why.firmware_unknown");
  const charging = facts.charging?.ok && facts.charging.value === true;
  need(charging || (facts.battery?.ok && facts.battery.value >= MIN_BATTERY),
    facts.battery?.ok ? "why.battery_low" : "why.battery_unknown");
  need(facts.backup?.ok && facts.backup.value === "verified", "why.backup_missing");
  need(facts.pkg?.ok && facts.pkg.value === "verified", "why.package_unverified");
  return { allowed: reasons.length === 0, reasons };
}

/** the compatibility line of the dashboard: "ok" | "unsupported" | "unknown" */
export function compatibility(facts) {
  if (facts.model?.ok && facts.model.value !== "n3") return "unsupported";
  if (facts.firmware?.ok && !SUPPORTED_FIRMWARE.includes(facts.firmware.value)) return "unsupported";
  if (facts.model?.ok && facts.firmware?.ok) return "ok";
  return "unknown";
}
