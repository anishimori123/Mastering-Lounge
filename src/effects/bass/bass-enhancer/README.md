# Bass Enhancer

**Category:** Bass · **Code:** [`bass-enhancer.js`](bass-enhancer.js), [`bass-enhancer-worklet.js`](bass-enhancer-worklet.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

"Woofer sound without a woofer." Small speakers (phones, laptops, car doors, Bluetooth) can't play deep bass.
But when your ear hears the *overtones* of a deep note (2x, 3x, 4x its frequency), your brain fills in the note
itself. This is called the "missing fundamental", and it's the trick behind psychoacoustic bass plug-ins.
This effect makes those overtones from the song's own bass.

## Signal flow

```
in ─┬─ original (Car room: deep sub < 40 Hz removed) ─ make room: bass under the cutoff down 0..6 dB ─┐
    └─ bass band (30 Hz .. 1.2 x cutoff) ─ harmonic engine ─ keep cutoff .. 4 x cutoff ─ Sub ─────────┴─ out
```

**Cutoff** = where the speakers run out of bass:

| Speakers | Cutoff | For |
|---|---|---|
| TINY | 180 Hz | phone, laptop |
| SMALL | 120 Hz | car door speakers, Bluetooth speakers |
| MEDIUM | 80 Hz | bookshelf speakers, PC speakers (try this first for desktop speakers like Bose) |
| LARGE | 55 Hz | speakers with a woofer or a subwoofer |

## Headroom: no overdrive (v0.11.1)

Before v0.11.1, Sub 30% already made the bass peaks 3-5 dB louder, and the default 50% up to 8 dB louder.
Small speakers and the limiter could not take that, so it sounded overdriven. Now:

1. The overtones are scaled so their peak is never higher than the bass they come from.
2. The **Sub** knob follows a curve: fine steps at the low end (10% = 0.03, 30% = 0.16, 50% = 0.35, 100% = 1.0
   times the bass level).
3. **Make room:** as Sub goes up, the real bass under the cutoff goes down a little (up to 6 dB at 100%).
   Those speakers can't play it anyway; it only makes them strain.

Measured: at Sub 30% the peaks now go *down* slightly (-0.3 to -0.8 dB) instead of up 3-5 dB.

## The harmonic engine (PRO)

Runs on the audio thread (AudioWorklet), written from scratch:

1. **Envelope:** the loudest point of the bass over the last 25 ms (one wave of a 40 Hz note), smoothed.
2. **Normalise:** the bass is divided by its envelope, so the wave always swings between -1 and +1.
3. **Chebyshev polynomials** turn that wave into exact overtones: T2 gives 2x, T3 3x, T4 4x, T5 5x
   (weights 0.6 / 0.45 / 0.25 / 0.12, a falling series like a real bass instrument).
4. **Multiply back by the envelope**, so the overtones follow the original bass: a soft kick stays soft and a
   hard 808 hits hard. The recipe doesn't change with level, so loud notes don't get extra fizz.

If the page doesn't allow AudioWorklets, it falls back to the **BASIC** engine (a full-wave rectifier, |x|),
which makes only the even overtones. The BASS tab shows a **PRO** or **BASIC** badge.

## Measured (from `bass-enhancer.test.js`)

| Test | Old (v0.6) | Now |
|---|---|---|
| 3x overtone (150 Hz) from a 50 Hz note | -105 dB (missing) | **-0.9 dB** |
| Overtone balance, soft vs loud note | n/a | **identical (0.0 dB difference)** |
| Fizz above 1 kHz with two bass notes | n/a | **-85 dB** |
| BASS off | n/a | **bit-identical** to no effect |

## Controls (BASS tab)

- **BASS IN**: on/off (off by default). Moving the Sub slider turns it on.
- **Sub**: how loud the overtones are, 0-100% (double-click resets to 50%).
- **Speakers**: TINY / SMALL / MEDIUM (sets the cutoff above).

Settings: `bassOn`, `bassSub`, `bassSize`. Code: `create(ctx, { cutoff, sub, cutDeep, pro })`, `set({ cutoff, sub, on })`.

## Used by

- The engine: a global insert after your EQ (BASS tab), in every room.
- Car Enhancer chain (Car room): its own copy at 100 Hz, Sub 50%, deep sub removed.

## Known limits

- The overtones are mono (bass is mono anyway).
- With the Car room *and* the BASS tab on, there are two enhancers. That's fine, but turn Sub down if it's too much.

## Next

The Speaker / Car output switch (coming with Auto Match) will pick the speaker size for you.

## Tests

`bass-enhancer.test.js` (run `node tests/run-tests.js bass`)
