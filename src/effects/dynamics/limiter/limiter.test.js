/*
 * Tests for effects/dynamics/limiter
 */
MLTest.add('Limiter', async (t) => {
  const { SR, render, stats, goertzel } = MLTest;
  const ML = window.MasteringLounge;
  const dB = (v) => 20 * Math.log10(v);

  // Careful true-peak meter for the tests: 16x up-sampling with a long windowed sinc.
  function truePeak(buf, from) {
    const OS = 16, HALF = 32;
    let peak = 0;
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const d = buf.getChannelData(ch);
      for (let n = Math.max(HALF, Math.floor((from || 0) * SR)); n < d.length - HALF; n++) {
        for (let p = 0; p < OS; p++) {
          const frac = p / OS;
          let y = 0;
          for (let k = -HALF + 1; k <= HALF; k++) {
            const x = k - frac;
            const s = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
            const w = 0.5 + 0.5 * Math.cos(Math.PI * x / HALF);
            y += d[n + k] * s * w;
          }
          if (Math.abs(y) > peak) peak = Math.abs(y);
        }
      }
    }
    return peak;
  }

  // Run a buffer through a limiter on its own.
  async function through(pro, fill, seconds) {
    const ctx = new OfflineAudioContext(2, Math.floor(SR * seconds), SR);
    const buf = ctx.createBuffer(2, ctx.length, SR);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = fill(i, ch); }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const lim = ML.effects.limiter.create(ctx, { pro });
    await lim.ready;
    src.connect(lim.input); lim.output.connect(ctx.destination); src.start();
    const out = await ctx.startRendering();
    return { out, input: buf, lim };
  }

  // 1) Hidden peaks between samples: a 12 kHz tone whose samples are at -3 dB but whose real wave hits 0 dB.
  {
    const fill = (i) => Math.sin(2 * Math.PI * 0.25 * i + Math.PI / 4);
    const basic = await through(false, fill, 0.5);
    const pro = await through(true, fill, 0.5);
    const tb = dB(truePeak(basic.out, 0.1)), tp = dB(truePeak(pro.out, 0.1));
    t.check('Pro catches peaks between samples (true peak <= -1 dBTP)', pro.lim.mode === 'pro' && tp <= -0.95,
      `pro ${tp.toFixed(2)} dBTP, old basic limiter ${tb.toFixed(2)} dBTP`);
  }

  // 2) Below the ceiling it changes nothing: output = input, only delayed by the look-ahead.
  {
    let s = 3;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; };
    const noise = new Float32Array(SR); for (let i = 0; i < noise.length; i++) noise[i] = 0.1 * rnd(); // -20 dBFS peaks
    const { out, input, lim } = await through(true, (i) => noise[i], 1);
    const L = Math.round(lim.latency * SR);
    let maxDiff = 0;
    const a = input.getChannelData(0), b = out.getChannelData(0);
    for (let i = L; i < b.length; i++) maxDiff = Math.max(maxDiff, Math.abs(b[i] - a[i - L]));
    t.check('Pro is bit-transparent below the ceiling', maxDiff === 0,
      `max difference ${maxDiff.toExponential(2)}, delay ${L} samples (${(lim.latency * 1000).toFixed(2)} ms)`);
  }

  // 3) Distortion: a 1 kHz tone pushed 3 dB into the limiter. The 3rd harmonic shows how clean the limiting is.
  {
    const fill = (i) => 1.25 * Math.sin(2 * Math.PI * 1000 * i / SR);
    const thd = async (pro) => {
      const { out } = await through(pro, fill, 1);
      const d = out.getChannelData(0);
      return dB(goertzel(d, 3000, SR / 2) / goertzel(d, 1000, SR / 2));
    };
    const b = await thd(false), p = await thd(true);
    t.check('Pro limits a loud tone cleanly (3rd harmonic under -60 dB)', p < -60, `pro ${p.toFixed(1)} dB, old basic limiter ${b.toFixed(1)} dB`);
  }

  // 3b) Bass is the hard case: a fast limiter wobbles inside each slow bass wave and adds distortion.
  {
    const fill = (i) => 1.4 * Math.sin(2 * Math.PI * 60 * i / SR);
    const thd = async (pro) => {
      const { out } = await through(pro, fill, 2);
      const d = out.getChannelData(0);
      return dB(goertzel(d, 180, SR) / goertzel(d, 60, SR));
    };
    const b = await thd(false), p = await thd(true);
    t.check('Pro limits loud bass cleanly (3rd harmonic under -50 dB)', p < -50, `pro ${p.toFixed(1)} dB, old basic limiter ${b.toFixed(1)} dB`);
  }

  // 4) In the whole engine: a +12 dB loud signal stays under -1 dBTP.
  {
    const { rendered, eng } = await render({ enabled: true, preset: 'club', mix: 100, match: false, respect: false }, { gain: 4 }, 2);
    const s = stats(rendered, 0), tp = dB(truePeak(rendered, 0.2));
    t.check('Engine uses the Pro Limiter', eng.getMeters().limiterMode === 'pro', `mode ${eng.getMeters().limiterMode}`);
    t.check('No overs on a very loud signal (true peak <= -1 dBTP)', tp <= -0.95 && s.peak <= 1,
      `true peak ${tp.toFixed(2)} dBTP, sample peak ${dB(s.peak).toFixed(2)} dBFS, GR ${eng.getMeters().limiterGr} dB`);
  }
  // 5) The Limiter GR meter reads the Pro Limiter's own reduction: a tone 5 dB over the ceiling shows about -5 dB.
  {
    const { lim } = await through(true, (i) => Math.pow(10, 4 / 20) * Math.sin(2 * Math.PI * 1000 * i / SR), 1);
    await new Promise((r) => setTimeout(r, 100)); // messages from the audio thread arrive a moment later
    const gr = lim.reduction;
    t.check('Limiter GR meter shows the Pro Limiter working', lim.mode === 'pro' && gr < -4 && gr > -6.5, `mode ${lim.mode}, GR meter ${Number(gr).toFixed(2)} dB`);
  }
  {
    const { rendered } = await render({ enabled: true, preset: 'car', mix: 100, match: false, respect: false, carCheck: true, eqLF: 12 }, { gain: 4 }, 2);
    const s = stats(rendered, 0);
    t.check('No clipping with Car room + Car check + bass boost', s.peak <= 1.0, `output peak ${s.peak.toFixed(3)}`);
  }
});
