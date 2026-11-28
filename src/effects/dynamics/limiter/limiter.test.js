/*
 * Tests for effects/dynamics/limiter
 */
MLTest.add('Limiter', async (t) => {
  const { render, stats } = MLTest;

  // A +6 dBFS signal never goes over 0 dBFS.
  {
    const { rendered } = await render({ enabled: true, preset: 'club', mix: 100, match: false, respect: false }, { gain: 4 }, 2);
    const s = stats(rendered, 0);
    t.check('No clipping on a very loud signal', s.peak <= 1.0, `output peak ${s.peak.toFixed(3)} (${(20 * Math.log10(s.peak)).toFixed(2)} dBFS)`);
  }
  {
    const { rendered } = await render({ enabled: true, preset: 'car', mix: 100, match: false, respect: false, carCheck: true, eqLF: 12 }, { gain: 4 }, 2);
    const s = stats(rendered, 0);
    t.check('No clipping with Car room + Car check + bass boost', s.peak <= 1.0, `output peak ${s.peak.toFixed(3)}`);
  }
});
