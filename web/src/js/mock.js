// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: made-up goggles to test the screens. Only in the Local Preview build
// (tools/build.mjs --dev); the production build leaves this file out and a test checks that.
import { known, unknown } from "./compat.js";

const usb = (name) => ({ vendorId: 0x2ca3, productId: 0x0020, productName: name, manufacturerName: "DJI",
  serialNumber: "MOCKSERIAL0001", deviceVersionMajor: 1, deviceVersionMinor: 0, deviceVersionSubminor: 0,
  usbVersionMajor: 2, usbVersionMinor: 0 });

const n3 = (over = {}) => ({
  usb: usb("DJI Goggles N3 (mock)"),
  facts: {
    devices: known(1), model: known("n3"), firmware: known("01.00.0900"), battery: known(76), charging: known(false),
    analog: known({ installed: true, version: "0.4.2", healthy: true }), backup: known("verified"), pkg: known("verified"),
    ...over,
  },
});

export const SCENARIOS = {
  "n3-ready": n3(),
  "n3-not-installed": n3({ analog: known({ installed: false, version: null, healthy: false }) }),
  "n3-update": n3({ analog: known({ installed: true, version: "0.4.1", healthy: true }) }),
  "n3-needs-check": n3({ analog: known({ installed: true, version: "0.4.2", healthy: false }) }),
  "n3-firmware-1000": n3({ firmware: known("01.00.1000") }),
  "n3-battery-low": n3({ battery: known(22) }),
  "n3-unreadable": n3({ firmware: unknown("why.firmware_unknown"), battery: unknown("why.battery_unknown"), analog: unknown("why.no_backend") }),
  "goggles-3": { usb: usb("DJI Goggles 3 (mock)"), facts: { devices: known(1), model: known("other-goggles") } },
  "two-goggles": n3({ devices: known(2) }),
};
export const LATEST = "0.4.2";
