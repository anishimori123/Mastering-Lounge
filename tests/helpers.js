/*
 * Test helpers (run inside the test browser page, next to the extension's audio files).
 *
 * Every *.test.js file adds itself with:
 *   MLTest.add('Effect name', async (t) => { t.check('what', pass, 'detail'); });
 */
(function () {
  'use strict';
  const SR = 48000;
  const suites = [];

  // Repeatable noise, optionally "squashed" to sound like a loud modern master.
  function makeSignal(ctx, seconds, opts) {
    const len = Math.floor(SR * seconds);
    const buf = ctx.createBuffer(2, len, SR);
    let s = 7;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; };
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        lp += 0.2 * (rnd() - lp); // darker noise, a bit more music-like
        let x = lp * opts.gain;
        if (opts.burst) x *= (Math.floor(i / (SR * 0.25)) % 2 === 0) ? 1 : 0.15; // dynamic
        if (opts.squash) x = Math.tanh(x * 4) * 0.89;                           // dense
        d[i] = x;
      }
    }
    return buf;
  }

  function stats(buf, from) {
    let sum = 0, peak = 0, n = 0;
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = Math.floor(from * SR); i < d.length; i++) {
        sum += d[i] * d[i]; n++;
        if (Math.abs(d[i]) > peak) peak = Math.abs(d[i]);
      }
    }
    return { rmsDb: 10 * Math.log10(sum / n), peak };
  }

  // Strength of one frequency in a signal (from sample `from` on).
  function goertzel(d, f, from) {
    const w = 2 * Math.PI * f / SR; let re = 0, im = 0;
    for (let i = from || 0; i < d.length; i++) { re += d[i] * Math.cos(w * i); im += d[i] * Math.sin(w * i); }
    return Math.sqrt(re * re + im * im);
  }

  // Render a signal through the whole engine, calling tick() every 50 ms of audio time.
  async function render(settings, sigOpts, seconds) {
    const ctx = new OfflineAudioContext(2, Math.floor(SR * seconds), SR);
    const src = ctx.createBufferSource();
    src.buffer = makeSignal(ctx, seconds, sigOpts);
    const input = ctx.createGain();
    src.connect(input);
    const eng = new window.MasteringLounge.LoungeEngine(ctx, input, ctx.destination);
    await eng.ready; // the Pro Limiter loads its audio-thread code first
    eng.setSettings(settings);
    const step = 0.05;
    for (let t = step; t < seconds - step; t += step) {
      ctx.suspend(t).then(() => { eng.tick(step); ctx.resume(); });
    }
    src.start();
    const rendered = await ctx.startRendering();
    return { rendered, input: src.buffer, eng };
  }

  async function runAll() {
    const out = [];
    for (const s of suites) {
      const t = { check: (name, pass, detail) => out.push({ suite: s.name, name, pass: !!pass, detail }) };
      try { await s.fn(t); } catch (err) { out.push({ suite: s.name, name: 'crashed', pass: false, detail: String(err && err.stack || err) }); }
    }
    return out;
  }

  window.MLTest = { SR, makeSignal, stats, goertzel, render, add: (name, fn) => suites.push({ name, fn }), runAll };
})();
