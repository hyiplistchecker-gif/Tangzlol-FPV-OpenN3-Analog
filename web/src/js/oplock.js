// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: one operation at a time. A second press while one runs is refused, not queued.
export class OpLock {
  constructor() { this.current = null; this.listeners = new Set(); }
  get busy() { return this.current !== null; }
  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  #emit() { for (const fn of this.listeners) fn(this.current); }
  /** runs fn(signal) unless another operation runs; returns { ran:false } when refused */
  async run(name, fn) {
    if (this.current) return { ran: false, refused: name, running: this.current.name };
    const ctl = new AbortController();
    this.current = { name, ctl, started: Date.now() };
    this.#emit();
    try {
      return { ran: true, value: await fn(ctl.signal) };
    } catch (error) {
      return { ran: true, error };
    } finally {
      this.current = null;
      this.#emit();
    }
  }
  /** stop the running operation (USB unplugged, page closing) */
  abort(reason) { this.current?.ctl.abort(reason); }
}
