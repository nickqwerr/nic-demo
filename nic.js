// NIC in the browser: loads nic_web.wasm and the reader's model (.nicw) and solves a problem's text — all on this
// device, nothing is sent anywhere. Used by the demo page (index.html) and the extension's service worker.
// (09.12, GLOBAL_PLAN track D)
const NIC = {
  async load(wasmUrl, modelUrl) {
    const wasm = await (await fetch(wasmUrl)).arrayBuffer();
    const { instance } = await WebAssembly.instantiate(wasm, {});
    const e = instance.exports;
    const model = new Uint8Array(await (await fetch(modelUrl)).arrayBuffer());
    const p = e.nic_alloc(model.length);
    new Uint8Array(e.memory.buffer, p, model.length).set(model);
    const ok = e.nic_load(p, model.length);
    e.nic_free(p, model.length);
    if (!ok) throw new Error("NIC model: " + NIC.out(e));
    return e;
  },

  out(e) {
    return new TextDecoder().decode(new Uint8Array(e.memory.buffer, e.nic_out_ptr(), e.nic_out_len()).slice());
  },

  // → {answer, shown, steps: [...], ms} or {none: "why", ms}
  solve(e, text) {
    const t0 = performance.now();
    const b = new TextEncoder().encode(text);
    const p = e.nic_alloc(b.length);
    new Uint8Array(e.memory.buffer, p, b.length).set(b);
    e.nic_solve(p, b.length);
    const r = JSON.parse(NIC.out(e));
    e.nic_free(p, b.length);
    r.ms = Math.round(performance.now() - t0);
    return r;
  },
};
self.NIC = NIC;
