/*
 * Tests for effects/spatial/stereo
 */
MLTest.add('Stereo', async (t) => {
  const { SR, goertzel } = MLTest;
  const ML = window.MasteringLounge;
  const dB = (v) => 20 * Math.log10(v + 1e-30);

  // Stereo test signal: different tones left and right (lots of "side").
  async function through(make, fill) {
    const ctx = new OfflineAudioContext(2, SR / 2, SR);
    const b = ctx.createBuffer(2, SR / 2, SR);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = fill(i, ch); }
    const src = ctx.createBufferSource(); src.buffer = b;
    const fx = make(ctx);
    src.connect(fx.input); fx.output.connect(ctx.destination); src.start();
    const r = await ctx.startRendering();
    return { L: r.getChannelData(0), R: r.getChannelData(1), inL: b.getChannelData(0), inR: b.getChannelData(1) };
  }
  // Left: 100 Hz + 5 kHz. Right: the same tones, upside down (pure side) plus a centre 1 kHz.
  const fill = (i, ch) => {
    const s = 0.2 * Math.sin(2 * Math.PI * 100 * i / SR) + 0.2 * Math.sin(2 * Math.PI * 5000 * i / SR);
    return (ch === 0 ? s : -s) + 0.2 * Math.sin(2 * Math.PI * 1000 * i / SR);
  };
  const sideAt = (o, f) => { const S = o.L.map((v, i) => (v - o.R[i]) / 2); return goertzel(S, f, SR / 4); };
  const sideIn = (o, f) => { const S = o.inL.map((v, i) => (v - o.inR[i]) / 2); return goertzel(S, f, SR / 4); };

  // 1) Frequency-aware: widens the highs, leaves the bass alone.
  {
    const o = await through((ctx) => ML.effects.stereo.width(ctx, 1.25, { from: 500 }), fill);
    const lo = dB(sideAt(o, 100) / sideIn(o, 100)), hi = dB(sideAt(o, 5000) / sideIn(o, 5000));
    t.check('Wider in the highs, bass stays put', Math.abs(lo) < 0.3 && Math.abs(hi - dB(1.25)) < 0.3,
      `side level change: 100 Hz ${lo.toFixed(2)} dB, 5 kHz ${hi.toFixed(2)} dB (aim ${dB(1.25).toFixed(2)})`);
  }

  // 2) Mono-safe: the mono sum (L+R) is exactly what came in.
  {
    const o = await through((ctx) => ML.effects.stereo.width(ctx, 1.25, { from: 500 }), fill);
    let maxDiff = 0;
    for (let i = 0; i < o.L.length; i++) maxDiff = Math.max(maxDiff, Math.abs((o.L[i] + o.R[i]) - (o.inL[i] + o.inR[i])));
    t.check('Mono sum unchanged (nothing disappears in mono)', maxDiff < 1e-6, `largest difference ${maxDiff.toExponential(1)}`);
  }

  // 3) Width 0 = mono; width 1 = unchanged.
  {
    const m = await through((ctx) => ML.effects.stereo.width(ctx, 0), fill);
    let d0 = 0; for (let i = 0; i < m.L.length; i++) d0 = Math.max(d0, Math.abs(m.L[i] - m.R[i]));
    const u = await through((ctx) => ML.effects.stereo.width(ctx, 1), fill);
    let d1 = 0; for (let i = 0; i < u.L.length; i++) d1 = Math.max(d1, Math.abs(u.L[i] - u.inL[i]), Math.abs(u.R[i] - u.inR[i]));
    t.check('Width 0 is mono, width 1 is untouched', d0 < 1e-6 && d1 < 1e-6, `mono L-R ${d0.toExponential(1)}, unchanged diff ${d1.toExponential(1)}`);
  }
});
