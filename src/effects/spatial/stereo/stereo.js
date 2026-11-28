/*
 * Effect: Stereo (width and mono)
 * Category: Spatial
 *
 *   width(w):  L' = a*L + b*R,  R' = a*R + b*L   with a = (1+w)/2, b = (1-w)/2
 *              w = 0 mono, 1 unchanged, > 1 wider
 *   mono():    folds left and right into one centred channel
 */
(function (ML) {
  'use strict';
  const { gain } = ML.core.dsp;

  function width(ctx, w) {
    const input = gain(ctx, 1);
    const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
    const a = (1 + w) / 2, b = (1 - w) / 2;
    input.connect(split);
    const lL = gain(ctx, a), rL = gain(ctx, b), rR = gain(ctx, a), lR = gain(ctx, b);
    split.connect(lL, 0).connect(merge, 0, 0); split.connect(rL, 1).connect(merge, 0, 0);
    split.connect(rR, 1).connect(merge, 0, 1); split.connect(lR, 0).connect(merge, 0, 1);
    return { input, output: merge };
  }

  function mono(ctx) {
    const n = gain(ctx, 1);
    n.channelCount = 1; n.channelCountMode = 'explicit'; n.channelInterpretation = 'speakers';
    return { input: n, output: n };
  }

  ML.effects.stereo = { width, mono };
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
