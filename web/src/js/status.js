// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the Analog dashboard's state and which buttons may work, from what is really known.
import { compatibility, preflight } from "./compat.js";

/** Which changes have a back end in this release. None does: every write needs the goggles' root channel,
 *  which this project does not build (docs/FEASIBILITY.md F-3). A test keeps this list empty until a
 *  reviewed back end exists. */
export const BACKENDS = Object.freeze({ install: false, update: false, repair: false, uninstall: false, backup: false });

export const ACTIONS = ["install", "update", "repair", "uninstall", "backup", "check", "report"];
// Buttons the page shows: a write action appears only once it has a real backend. Until then the site is an
// install guide, not an installer, so it shows no Install/Update/Repair/Uninstall/Backup button at all.
export const SHOWN_ACTIONS = ACTIONS.filter((a) => !(a in BACKENDS) || BACKENDS[a]);

/**
 * facts: see compat.js; plus analog: known({ installed, version, healthy }) | unknown, latest: version string.
 * Returns { status, actions: { name: { enabled, reasons[] } } } with i18n keys.
 */
export function dashboard(facts, { latest = null, connected = false, busy = false } = {}) {
  let status;
  const compat = compatibility(facts);
  if (!connected) status = "status.not_connected";
  else if (compat === "unsupported") status = "status.unsupported";
  else if (!facts.analog?.ok) status = "status.unknown";
  else if (!facts.analog.value.installed) status = "status.not_installed";
  else if (!facts.analog.value.healthy) status = "status.needs_check";
  else if (latest && facts.analog.value.version !== latest) status = "status.update";
  else status = "status.ready";

  const pre = preflight(facts);
  const actions = {};
  const fits = {
    install: status === "status.not_installed",
    update: status === "status.update",
    repair: status === "status.needs_check" || status === "status.update" || status === "status.ready",
    uninstall: status === "status.ready" || status === "status.update" || status === "status.needs_check",
    backup: connected,
  };
  for (const a of ["install", "update", "repair", "uninstall", "backup"]) {
    const reasons = [];
    if (!BACKENDS[a]) reasons.push("why.no_backend");
    if (busy) reasons.push("why.busy");
    if (!fits[a]) reasons.push(`why.not_now.${a}`);
    // a backup changes nothing on the goggles, so it needs no backup and no package before it
    const need = a === "backup" ? pre.reasons.filter((r) => r !== "why.backup_missing" && r !== "why.package_unverified") : pre.reasons;
    reasons.push(...need);
    actions[a] = { enabled: reasons.length === 0, reasons: [...new Set(reasons)] };
  }
  actions.check = { enabled: !busy && connected, reasons: busy ? ["why.busy"] : connected ? [] : ["why.no_device"] };
  actions.report = { enabled: !busy, reasons: busy ? ["why.busy"] : [] };
  return { status, compat, actions };
}
