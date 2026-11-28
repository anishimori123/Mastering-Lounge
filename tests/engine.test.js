/*
 * Tests for the whole engine (the patch bay): bypass, mix, Loudness Match, Respect the Master.
 */
MLTest.add('Engine', async (t) => {
  const { SR, render, stats } = MLTest;

  // Bypass is bit-for-bit the original.
  {
    const { rendered, input } = await render({ enabled: false, mix: 80 }, { gain: 0.5 }, 1);
    let maxDiff = 0;
    for (let i = Math.floor(0.3 * SR); i < rendered.length; i++) maxDiff = Math.max(maxDiff, Math.abs(rendered.getChannelData(0)[i] - input.getChannelData(0)[i]));
    t.check('Bypass = original sound', maxDiff < 1e-6, `max difference ${maxDiff.toExponential(2)}`);
  }

  // Mix 0% keeps level (only the safety chain is in the way).
  {
    const { rendered, input } = await render({ enabled: true, mix: 0, match: false, respect: false, punchOn: false }, { gain: 0.3 }, 2);
    const a = stats(input, 0.5), b = stats(rendered, 0.5);
    t.check('Mix 0% keeps the same level', Math.abs(a.rmsDb - b.rmsDb) < 0.3, `in ${a.rmsDb.toFixed(2)} dB, out ${b.rmsDb.toFixed(2)} dB`);
  }

  // Loudness match: effect on, same loudness as the original.
  for (const preset of ['studio', 'club', 'hall', 'car']) {
    const { rendered, input, eng } = await render({ enabled: true, preset, mix: 100, match: true, respect: false }, { gain: 0.25, burst: true }, 10);
    const a = stats(input, 6), b = stats(rendered, 6);
    t.check(`Loudness match (${preset}, 100% wet)`, Math.abs(a.rmsDb - b.rmsDb) < 1.0, `in ${a.rmsDb.toFixed(2)} dB, out ${b.rmsDb.toFixed(2)} dB, match gain ${eng.matchDb.toFixed(2)} dB`);
  }

  // Respect the Master: loud, dense track gets backed off; quiet dynamic track does not.
  {
    const loud = await render({ enabled: true, mix: 60, respect: true }, { gain: 1.0, squash: true }, 8);
    const quiet = await render({ enabled: true, mix: 60, respect: true }, { gain: 0.15, burst: true }, 8);
    const ml = loud.eng.getMeters(), mq = quiet.eng.getMeters();
    t.check('Respect the Master backs off on a loud, dense track', ml.backoff >= 40, `loudness ${ml.lufsIn} LUFS, PLR ${ml.plr} dB, back-off ${ml.backoff}%`);
    t.check('...and leaves a quiet, dynamic track alone', mq.backoff <= 10, `loudness ${mq.lufsIn} LUFS, PLR ${mq.plr} dB, back-off ${mq.backoff}%`);
  }
});
