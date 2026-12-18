// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: what a USB device tells about itself without being opened (WebUSB USBDevice fields only:
// no transfer, no claim, nothing sent to the goggles).
import { DJI_VID, GOGGLES_PID, known, unknown } from "./compat.js";

/**
 * Model from the USB descriptors. N3 and Goggles 3 share VID/PID 2CA3:0020, so the ID alone never decides:
 * only a product string that names one of them does, and that pattern is not yet checked on real goggles
 * (docs/HARDWARE_UAT.md U-02), so it is reported as "from the USB name, not verified".
 */
export function identify(d) {
  if (!d) return { kind: "none", model: unknown("why.no_device") };
  const ids = { vid: d.vendorId, pid: d.productId, hex: hex4(d.vendorId) + ":" + hex4(d.productId) };
  if (d.vendorId !== DJI_VID) return { kind: "other", ids, model: known("other") };
  if (d.productId !== GOGGLES_PID) return { kind: "dji-other", ids, model: known("other") };
  const name = `${d.manufacturerName ?? ""} ${d.productName ?? ""}`;
  if (/\bN3\b/i.test(name)) return { kind: "goggles", ids, model: known("n3"), basis: "usb-name-unverified" };
  if (/goggles\s*3\b|\bG3\b|integra|goggles\s*2/i.test(name)) return { kind: "goggles", ids, model: known("other-goggles"), basis: "usb-name-unverified" };
  return { kind: "goggles", ids, model: unknown("why.model_same_usb_id") };
}

/** what the dashboard may show from the descriptors; the serial number is never shown or stored whole */
export function describe(d) {
  return {
    vendorId: hex4(d.vendorId),
    productId: hex4(d.productId),
    productName: d.productName ?? null,
    manufacturerName: d.manufacturerName ?? null,
    deviceVersion: d.deviceVersionMajor != null ? `${d.deviceVersionMajor}.${d.deviceVersionMinor}.${d.deviceVersionSubminor}` : null,
    usbVersion: d.usbVersionMajor != null ? `${d.usbVersionMajor}.${d.usbVersionMinor}` : null,
    serial: d.serialNumber ? "present (hidden)" : "none",
    configurations: d.configurations?.length ?? null,
    interfaces: d.configuration?.interfaces?.length ?? null,
  };
}

/** a short tag for one device, to keep its backups apart without storing its serial number: SHA-256, first 12 hex */
export async function deviceTag(d, subtle = globalThis.crypto?.subtle) {
  if (!d?.serialNumber || !subtle) return null;
  const data = new TextEncoder().encode(`openn3-tz:${hex4(d.vendorId)}:${hex4(d.productId)}:${d.serialNumber}`);
  const h = new Uint8Array(await subtle.digest("SHA-256", data));
  return Array.from(h.slice(0, 6), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const hex4 = (n) => (n ?? 0).toString(16).toUpperCase().padStart(4, "0");
