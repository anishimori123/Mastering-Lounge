/*
 * Tests for the LIGHT engine (phones): bypass, a safe level, the Car room's bass, and that it
 * really is much lighter than the full engine.
 */
MLTest.add('Light engine (phones)', async (t) => {
  const { SR, makeSignal, stats, goertzel } = MLTest;
  const ML = window.MasteringLounge;

  async function renderWith(Engine, settings, sigOpts, seconds) {
    const ctx = new OfflineAudioContext(2, Math.floor(SR * seconds), SR);
    const src = ctx.createBufferSource();
    src.buffer = makeSignal(ctx, seconds, sigOpts);
    const input = ctx.createGain();
    src.connect(input);
    const eng = new Engine(ctx, input, ctx.destination);
    if (eng.ready) await eng.ready;
    eng.setSettings(Object.assign({}, ML.DEFAULT_SETTINGS, settings));
    const step = 0.05;
    for (let x = step; x < seconds - step; x += step) ctx.suspend(x).then(() => { eng.tick(step); ctx.resume(); });
    src.start();
    const t0 = performance.now();
    const rendered = await ctx.startRendering();
    return { rendered, input: src.buffer, eng, ms: performance.now() - t0 };
  }

  t.check('isPhone spots a Pixel', ML.isPhone('Mozilla/5.0 (Android 16; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0') && !ML.isPhone('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'Android yes, Windows no');

  {
    const { rendered, input } = await renderWith(ML.LightEngine, { enabled: false }, { gain: 0.5 }, 1);
    let maxDiff = 0;
    for (let i = Math.floor(0.3 * SR); i < rendered.length; i++) maxDiff = Math.max(maxDiff, Math.abs(rendered.getChannelData(0)[i] - input.getChannelData(0)[i]));
    t.check('Bypass = original sound', maxDiff < 1e-6, `max difference ${maxDiff.toExponential(2)}`);
  }

  {
    const { rendered, eng } = await renderWith(ML.LightEngine, { preset: 'car', mix: 100, punchOn: true, punch: 80, bassOn: true, bassSub: 100 }, { gain: 1.0, squash: true }, 3);
    const s = stats(rendered, 0.5);
    const m = eng.getMeters();
    t.check('Loud song, everything turned up: never clips', s.peak <= 1.0, `peak ${s.peak.toFixed(3)} (limiter ${m.limiterGr} dB)`);
    t.check('Meters work', m.signal && m.inPeakDb !== null && m.outPeakDb !== null, `in ${m.inPeakDb} dB, out ${m.outPeakDb} dB`);
  }

  {
    // Car room should add bass around 65 Hz compared with the original.
    const off = await renderWith(ML.LightEngine, { enabled: false }, { gain: 0.2 }, 2);
    const car = await renderWith(ML.LightEngine, { preset: 'car', mix: 50, punchOn: false }, { gain: 0.2 }, 2);
    const from = Math.floor(0.5 * SR);
    const ratio = (b) => goertzel(b.getChannelData(0), 65, from) / goertzel(b.getChannelData(0), 1000, from);
    const lift = 20 * Math.log10(ratio(car.rendered) / ratio(off.rendered));
    t.check('Car room lifts the bass (65 Hz vs 1 kHz)', lift > 2.5, `+${lift.toFixed(1)} dB`);
  }

  {
    const full = await renderWith(ML.LoungeEngine, { preset: 'car', mix: 60, bassOn: true }, { gain: 0.3, burst: true }, 10);
    const light = await renderWith(ML.LightEngine, { preset: 'car', mix: 60, bassOn: true }, { gain: 0.3, burst: true }, 10);
    t.check('Much lighter than the full engine', light.ms * 3 < full.ms, `10 s of Car room: full ${Math.round(full.ms)} ms, light ${Math.round(light.ms)} ms (${(full.ms / light.ms).toFixed(1)}x less work)`);
  }
});
