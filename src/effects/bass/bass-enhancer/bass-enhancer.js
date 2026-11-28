/*
 * Effect: Bass Enhancer (psychoacoustic bass, the idea behind Waves MaxxBass)
 * Category: Bass
 *
 *   in ─┬─ high-pass 40 Hz (cheap speakers can't play deeper; it only makes them distort) ─┐
 *       └─ 40-120 Hz ─ drive ─ |x| (harmonics, no fundamental) ─ keep 100-400 Hz ─ level ──┴─ out
 *
 * Your ear "hears" a deep note from its harmonics, so small speakers seem to play bass
 * they physically can't. The full-wave rectifier |x| turns 50 Hz into 100, 200, 300 Hz...
 * with no 50 Hz left in it, so it is not just a bass boost.
 */
(function (ML) {
  'use strict';
  const { gain, lr4, shaper, dbToGain } = ML.core.dsp;

  /** @param opts {harmonicsDb (default -6)} */
  function create(ctx, opts) {
    opts = opts || {};
    const input = gain(ctx, 1);
    const out = gain(ctx, 1);
    const deep = lr4(ctx, 'highpass', 40, input);
    const bassBand = lr4(ctx, 'lowpass', 120, lr4(ctx, 'highpass', 40, input));
    const drive = gain(ctx, 2);
    const harmonics = shaper(ctx, (x) => Math.abs(x));
    bassBand.connect(drive).connect(harmonics);
    const harmBand = lr4(ctx, 'lowpass', 400, lr4(ctx, 'highpass', 100, harmonics));
    const harmGain = gain(ctx, dbToGain(opts.harmonicsDb !== undefined ? opts.harmonicsDb : -6));
    harmBand.connect(harmGain);
    deep.connect(out);
    harmGain.connect(out);
    return { input, output: out, harmGain };
  }

  ML.effects.bassEnhancer = { create };
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
