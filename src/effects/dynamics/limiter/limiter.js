/*
 * Effect: Limiter (the safety net at the very end)
 * Category: Dynamics
 *
 *   in ─ fast compressor (ratio 20:1) ─ undo hidden make-up ─ [safety clipper] ─ out
 *
 * Ceiling: -1 dBFS. The clipper is clean below -1.9 dBFS and rounds off to 0.891 (-1.0 dBFS).
 * No oversampling on the clipper on purpose: its filters could overshoot past the ceiling.
 *
 * Known limit: Chrome's compressor is not a true look-ahead, oversampled limiter.
 * That is the planned upgrade (AudioWorklet).
 */
(function (ML) {
  'use strict';
  const { gain, dbToGain, autoMakeupDb } = ML.core.dsp;

  const THRESHOLD = -2.5;

  function makeClipCurve() {
    const n = 4096, curve = new Float32Array(n);
    const knee = 0.8, room = 0.091; // ceiling = 0.891 (-1.0 dBFS)
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      const ax = Math.abs(x);
      const y = ax <= knee ? ax : knee + room * Math.tanh((ax - knee) / room);
      curve[i] = Math.sign(x) * y;
    }
    return curve;
  }

  /** @param opts {clip: true|false (default true)} */
  function create(ctx, opts) {
    opts = opts || {};
    const node = ctx.createDynamicsCompressor();
    node.threshold.value = THRESHOLD;
    node.knee.value = 0;
    node.ratio.value = 20;
    node.attack.value = 0.001;
    node.release.value = 0.12;
    const trim = gain(ctx, dbToGain(-autoMakeupDb(THRESHOLD, 20)));
    node.connect(trim);
    let output = trim;
    if (opts.clip !== false) {
      const clipper = ctx.createWaveShaper();
      clipper.curve = makeClipCurve();
      clipper.oversample = 'none';
      trim.connect(clipper);
      output = clipper;
    }
    return { input: node, output, node, get reduction() { return node.reduction; } };
  }

  ML.effects.limiter = { create, makeClipCurve, THRESHOLD };
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
