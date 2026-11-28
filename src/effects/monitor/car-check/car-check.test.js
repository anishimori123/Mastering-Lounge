/*
 * Tests for effects/monitor/car-check
 */
MLTest.add('Car Check', async (t) => {
  const { SR, render, stats } = MLTest;

  // Changes the sound (even when bypassed), keeps it safe, and adds road noise only when asked.
  const base = { enabled: false, mix: 50, match: false, respect: false };
  const off = await render(Object.assign({}, base, { carCheck: false }), { gain: 0.3 }, 2);
  const car = await render(Object.assign({}, base, { carCheck: true }), { gain: 0.3 }, 2);
  const noise = await render(Object.assign({}, base, { carCheck: true, roadNoise: true }), { gain: 0.0 }, 2);
  let diff = 0;
  const a = off.rendered.getChannelData(0), b = car.rendered.getChannelData(0);
  for (let i = SR; i < a.length; i++) diff = Math.max(diff, Math.abs(a[i] - b[i]));
  const sc = stats(car.rendered, 0.5), so = stats(off.rendered, 0.5), sn = stats(noise.rendered, 0.5);
  t.check('Changes the sound (also in Bypass)', diff > 0.01, `max difference ${diff.toFixed(3)}, level ${so.rmsDb.toFixed(1)} -> ${sc.rmsDb.toFixed(1)} dB`);
  t.check('Stays in a sensible level range', Math.abs(sc.rmsDb - so.rmsDb) < 6 && sc.peak < 1, `peak ${sc.peak.toFixed(3)}`);
  t.check('Road noise is audible but quiet', sn.rmsDb > -60 && sn.rmsDb < -30, `noise level ${sn.rmsDb.toFixed(1)} dBFS`);
  // Driver's seat: a click in both speakers reaches you from the right 1.25 ms later and 2 dB quieter.
  {
    const ML = window.MasteringLounge;
    const ctx = new OfflineAudioContext(2, SR / 4, SR);
    const b = ctx.createBuffer(2, SR / 4, SR);
    b.getChannelData(0)[1000] = 0.3; b.getChannelData(1)[1000] = 0.3;
    const src = ctx.createBufferSource(); src.buffer = b;
    const cc = ML.effects.carCheck.create(ctx, ctx.destination);
    await cc.ready;
    cc.set({ carCheck: true }, true);
    src.connect(cc.input); src.start();
    const r = await ctx.startRendering();
    const at = (d) => { let k = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i; return k; };
    const L = r.getChannelData(0), R = r.getChannelData(1);
    const lag = (at(R) - at(L)) / SR * 1000;
    // Direct sound only (the first 1 ms after each arrival, before the cabin reflections)
    const e = (d, k0) => { let s = 0; for (let i = k0 - 10; i < k0 + 48; i++) s += d[i] * d[i]; return s; };
    const diff = 10 * Math.log10(e(R, at(R)) / e(L, at(L)));
    t.check("Driver's seat: right speaker later and quieter", Math.abs(lag - 1.25) < 0.05 && diff < -1 && diff > -3,
      `right is ${lag.toFixed(2)} ms later and ${diff.toFixed(1)} dB quieter`);
    t.check('Car check uses the Pro Limiter', cc.limiter.mode === 'pro', `mode ${cc.limiter.mode}`);
  }
});
