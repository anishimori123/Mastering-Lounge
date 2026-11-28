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
});
