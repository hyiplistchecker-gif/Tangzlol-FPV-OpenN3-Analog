// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: the only WebUSB calls this site makes. Read only: requestDevice (the browser's own
// chooser), getDevices and the connect/disconnect events. The device is never opened or claimed; nothing is transferred.
import { DJI_VID } from "./compat.js";

/** "ok" | "no_webusb" | "insecure" */
export function support(nav = globalThis.navigator, secure = globalThis.isSecureContext) {
  if (!secure) return "insecure";
  if (!nav?.usb) return "no_webusb";
  return "ok";
}

/** asks the user to choose DJI goggles; maps the browser's errors to message keys */
export async function choose(usb) {
  try {
    return { device: await usb.requestDevice({ filters: [{ vendorId: DJI_VID }] }) };
  } catch (e) {
    const key = e?.name === "NotFoundError" ? "msg.cancelled" : e?.name === "SecurityError" ? "msg.security" : "msg.error";
    return { error: key, detail: `${e?.name ?? "Error"}: ${e?.message ?? e}` };
  }
}

/** the DJI devices this site may see now (allowed before and plugged in) */
export async function paired(usb) {
  return (await usb.getDevices()).filter((d) => d.vendorId === DJI_VID);
}
