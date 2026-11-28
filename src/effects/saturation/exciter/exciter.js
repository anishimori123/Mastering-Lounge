/*
 * Effect: Exciter (presence and sparkle)
 * Category: Saturation
 *
 *   in ─ high-pass 3 kHz ─ drive ─ soft saturation (tanh) ─ high-pass 3 kHz ─ level ─ out
 *
 * Adds a little new high harmonic content. Meant to be mixed in parallel, quietly.
 */
(function (ML) {
  'use strict';
  const { gain, lr4, shaper, dbToGain } = ML.core.dsp;

  /** @param opts {freq (3000), drive (2), levelDb (-18)} */
  function create(ctx, opts) {
    opts = opts || {};
    const freq = opts.freq || 3000;
    const input = gain(ctx, 1);
    const drive = gain(ctx, opts.drive || 2);
    lr4(ctx, 'highpass', freq, input).connect(drive);
    const sat = shaper(ctx, (x) => Math.tanh(3 * x));
    drive.connect(sat);
    const level = gain(ctx, dbToGain(opts.levelDb !== undefined ? opts.levelDb : -18));
    lr4(ctx, 'highpass', freq, sat).connect(level);
    return { input, output: level };
  }

  ML.effects.exciter = { create };
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
