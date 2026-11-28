/*
 * Tests for effects/eq/user-eq
 */
MLTest.add('User EQ', async (t) => {
  const { SR, goertzel } = MLTest;
  const ML = window.MasteringLounge;
  const UE = ML.effects.userEq;
  const dB = (v) => 20 * Math.log10(v);

  // Play a tone through the EQ with these settings; returns the output level change in dB.
  async function toneGain(settings, freq) {
    const ctx = new OfflineAudioContext(1, SR, SR);
    const b = ctx.createBuffer(1, SR, SR), d = b.getChannelData(0);
    for (let i = 0; i < SR; i++) d[i] = 0.1 * Math.sin(2 * Math.PI * freq * i / SR);
    const src = ctx.createBufferSource(); src.buffer = b;
    const eq = UE.create(ctx); eq.set(settings, true);
    src.connect(eq.input); eq.output.connect(ctx.destination); src.start();
    const out = (await ctx.startRendering()).getChannelData(0);
    return dB(goertzel(out, freq, SR / 2) / goertzel(d, freq, SR / 2));
  }
  const flat = { eqOn: true, eqLF: 0, eqLMF: 0, eqHMF: 0, eqHF: 0 };

  // 1) All faders at 0: the sound passes through untouched (bit for bit).
  {
    const ctx = new OfflineAudioContext(1, 4800, SR);
    const b = ctx.createBuffer(1, 4800, SR), d = b.getChannelData(0);
    let s = 3; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = (s / 4294967296 - 0.5); }
    const src = ctx.createBufferSource(); src.buffer = b;
    const eq = UE.create(ctx); eq.set(flat, true);
    src.connect(eq.input); eq.output.connect(ctx.destination); src.start();
    const out = (await ctx.startRendering()).getChannelData(0);
    let maxDiff = 0; for (let i = 0; i < d.length; i++) maxDiff = Math.max(maxDiff, Math.abs(out[i] - d[i]));
    t.check('Flat EQ leaves the sound untouched', maxDiff === 0, `largest difference ${maxDiff}`);
  }

  // 2) A fader at +6 dB gives +6 dB at its own frequency.
  {
    const g = await toneGain(Object.assign({}, flat, { eqLMF: 6 }), 400);
    t.check('Warmth +6 dB measures +6 dB at 400 Hz', Math.abs(g - 6) < 0.2, `${g.toFixed(2)} dB`);
  }

  // 3) Proportional Q: a big move is more focused than a small one.
  //    Width = octaves where the bell is above half its own gain (in dB).
  function widthOct(db) {
    const ctx = new OfflineAudioContext(1, 1, SR);
    const band = UE.EQ_BANDS[1], f = ctx.createBiquadFilter();
    f.type = band.type; f.frequency.value = band.freq; f.gain.value = db; f.Q.value = UE.bellQ(band, db);
    const N = 400, fr = new Float32Array(N), mag = new Float32Array(N), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) fr[i] = band.freq * Math.pow(2, -4 + 8 * i / (N - 1));
    f.getFrequencyResponse(fr, mag, ph);
    let n = 0; for (let i = 0; i < N; i++) if (dB(mag[i]) > db / 2) n++;
    return 8 * n / (N - 1);
  }
  {
    const small = widthOct(2), big = widthOct(12);
    t.check('Proportional Q: big boosts are narrower than small ones', big < small * 0.6,
      `width at half gain: +2 dB ${small.toFixed(2)} octaves, +12 dB ${big.toFixed(2)} octaves`);
  }

  // 4) EQ OFF ignores the faders.
  {
    const g = await toneGain({ eqOn: false, eqLF: 12, eqLMF: 12, eqHMF: 12, eqHF: 12 }, 1000);
    t.check('EQ OFF: faders do nothing', Math.abs(g) < 0.01, `${g.toFixed(3)} dB`);
  }
});
