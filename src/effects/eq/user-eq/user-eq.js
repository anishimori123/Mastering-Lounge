/*
 * Effect: User EQ (the 4 faders in the plug-in window)
 * Category: EQ
 *
 *   in ─ LF shelf 100 Hz ─ LMF bell 400 Hz ─ HMF bell 2.5 kHz ─ HF shelf 8 kHz ─ out
 *
 * Fixed frequencies (like Pro Tools EQ III's simple mode); the user sets gain, +/-12 dB.
 */
(function (ML) {
  'use strict';
  const { biquad, setParam, clamp } = ML.core.dsp;

  const EQ_BANDS = [
    { key: 'eqLF', label: 'LF', type: 'lowshelf', freq: 100, q: 0.7, name: 'Bass' },
    { key: 'eqLMF', label: 'LMF', type: 'peaking', freq: 400, q: 1.0, name: 'Warmth' },
    { key: 'eqHMF', label: 'HMF', type: 'peaking', freq: 2500, q: 1.0, name: 'Presence' },
    { key: 'eqHF', label: 'HF', type: 'highshelf', freq: 8000, q: 0.7, name: 'Air' }
  ];
  const EQ_RANGE = 12; // dB, up or down

  function create(ctx) {
    const filters = EQ_BANDS.map((b) => biquad(ctx, b.type, b.freq, b.q, 0));
    for (let i = 1; i < filters.length; i++) filters[i - 1].connect(filters[i]);
    return {
      input: filters[0],
      output: filters[filters.length - 1],
      /** @param s settings: eqOn, eqLF, eqLMF, eqHMF, eqHF */
      set(s, instant) {
        EQ_BANDS.forEach((b, i) => {
          const db = s.eqOn ? clamp(Number(s[b.key]) || 0, -EQ_RANGE, EQ_RANGE) : 0;
          setParam(ctx, filters[i].gain, db, instant, 0.03);
        });
      },
      filters
    };
  }

  ML.effects.userEq = { create, EQ_BANDS, EQ_RANGE };
  Object.assign(ML, { EQ_BANDS, EQ_RANGE });
})((typeof window !== 'undefined' ? window : globalThis).MasteringLounge);
