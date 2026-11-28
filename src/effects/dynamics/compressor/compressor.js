/*
 * Effect: Compressor (shared by the room "glue", Punch and the Car room's bands)
 * Category: Dynamics
 *
 *   in ─ Chrome DynamicsCompressor ─ undo hidden make-up gain ─ make-up ─ out
 *
 * Chrome's compressor secretly adds make-up gain and looks ahead 6 ms.
 * We take the make-up back out, so the compressor only turns things down,
 * and anything running next to it must wait COMPRESSOR_LOOKAHEAD to stay lined up.
 */
(function (ML) {
  'use strict';
  const { gain, dbToGain, autoMakeupDb, setParam } = ML.core.dsp;

  /**
   * @param opts {threshold, ratio, attack (s), release (s), knee, makeupDb}
   */
  function create(ctx, opts) {
    opts = opts || {};
    const node = ctx.createDynamicsCompressor();
    const trim = gain(ctx, 1);
    const makeup = gain(ctx, 1);
    node.connect(trim).connect(makeup);
    if (opts.knee !== undefined) node.knee.value = opts.knee;

    const api = {
      input: node,
      output: makeup,
      node,
      get reduction() { return node.reduction; },
      /** Any of: threshold, ratio, attack, release (seconds), knee, makeupDb. */
      set(p, instant, timeConstant) {
        const s = (param, v) => setParam(ctx, param, v, instant, timeConstant);
        if (p.threshold !== undefined) s(node.threshold, p.threshold);
        if (p.ratio !== undefined) s(node.ratio, p.ratio);
        if (p.attack !== undefined) s(node.attack, p.attack);
        if (p.release !== undefined) s(node.release, p.release);
        if (p.knee !== undefined) s(node.knee, p.knee);
        const thr = p.threshold !== undefined ? p.threshold : node.threshold.value;
        const ratio = p.ratio !== undefined ? p.ratio : node.ratio.value;
        s(trim.gain, dbToGain(-autoMakeupDb(thr, ratio)));
        if (p.makeupDb !== undefined) s(makeup.gain, dbToGain(p.makeupDb));
      }
    };
    if (opts.threshold !== undefined) api.set(opts, true);
    return api;
  }

  ML.effects.compressor = { create };
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
