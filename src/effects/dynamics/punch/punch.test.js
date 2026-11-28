/*
 * Tests for effects/dynamics/punch
 */
MLTest.add('Punch', async (t) => {
  const { render, stats } = MLTest;

  // Below its threshold, the compressed copy equals the original, so the sum is +6 dB.
  // This proves Chrome's hidden make-up gain is taken back out correctly.
  for (const [thr, ratio] of [[-24, 4], [-12, 8], [-36, 2]]) {
    const { rendered, input } = await render({ enabled: true, mix: 0, match: false, respect: false, punchOn: true, punch: 100,
      compThreshold: thr, compRatio: ratio, compMakeup: 0 }, { gain: 0.004 }, 2);
    const a = stats(input, 0.5), b = stats(rendered, 0.5);
    const diff = b.rmsDb - a.rmsDb;
    t.check(`Make-up correction (thr ${thr}, ${ratio}:1)`, Math.abs(diff - 6.02) < 0.5, `parallel sum ${diff.toFixed(2)} dB (expect +6.02)`);
  }

  // On a loud signal it really compresses (gain reduction shows up).
  {
    const { eng } = await render({ enabled: true, mix: 0, match: true, respect: false, punchOn: true, punch: 60 }, { gain: 0.5 }, 2);
    const gr = eng.getMeters().punchGr;
    t.check('Reduces gain on loud audio', gr < -3, `gain reduction ${gr} dB`);
  }
});
