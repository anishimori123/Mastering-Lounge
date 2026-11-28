# Limiter

**Category:** Dynamics · **Code:** [`limiter.js`](limiter.js), [`limiter-worklet.js`](limiter-worklet.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

The safety net at the very end: it stops the sound from going over the ceiling, which would distort.
There are two limiters here:

- **PRO** (used by the engine): our own true-peak, look-ahead mastering limiter. Ceiling **-1 dBTP**.
- **BASIC** (the fallback, and the one Car check uses): Chrome's built-in compressor plus a soft clipper. Ceiling -1 dBFS.

The plug-in window shows which one is running, as a badge next to **Limiter GR**: gold **PRO**, or grey **BASIC**.

## How the Pro Limiter works

```
in ─┬─ 4x up-sampled peak detector ─ gain needed ─ lowest gain in the next 1.5 ms ─ hold 20 ms ─ release ─ smooth ─┐
    └─ delay 1.6 ms (look-ahead) ─────────────────────────────────────────────────────────────────────── × gain ──┴─ out
```

1. **True-peak detection.** The signal is up-sampled 4x (a 48-tap filter, like the ITU-R BS.1770 true-peak meter),
   so it also finds the peaks *between* samples. Those turn into distortion in MP3/AAC files, cheap converters and car stereos.
   A normal sample-peak limiter can't see them.
2. **Look-ahead (1.5 ms).** The audio is delayed a little, so the gain is already down when the peak arrives. No overshoot.
3. **Smooth attack.** The gain goes down along a short ramp, not in a jump, so there are no clicks.
4. **Hold, then program-dependent release.** The gain stays still for 20 ms, so it doesn't wobble inside slow bass waves
   (which sounds like distortion). Then it comes back up in about 60 ms after a single peak, and up to 0.5 s when the
   music has been pushed hard for a while, so it pumps less.
5. **Stereo-linked.** Both channels get the same gain, so the stereo image stays still.
6. **Transparent below the ceiling.** When nothing is over, the gain is exactly 1.0: the sound is untouched, only delayed.

It runs on the audio thread as an **AudioWorklet**. `create(ctx, { pro: true })` starts on BASIC and switches to PRO with a
50 ms crossfade once `limiter-worklet.js` has loaded. If a page or browser does not allow it, it stays on BASIC
and the sound keeps working.

## Measured (from `limiter.test.js`)

| Test | Old basic limiter | Pro Limiter |
|---|---|---|
| Hidden peak between samples (12 kHz tone, samples at -3 dB, real wave at 0 dB) | 0.00 dBTP (over) | **-1.08 dBTP** |
| Loud bass (60 Hz, 3 dB over): 3rd harmonic distortion | -44.6 dB | **-58.7 dB** |
| Loud 1 kHz tone (2 dB over): 3rd harmonic distortion | -84.5 dB | **-162 dB** (none) |
| Quiet audio (under the ceiling) | changed slightly | **bit-identical** |
| Delay | 6 ms | **1.6 ms** |

## Controls

None for the user. Ceiling -1 dBTP (`CEILING_DB`). `create(ctx, { pro: true })` for the Pro Limiter;
`create(ctx)` or `create(ctx, { clip: false })` for the basic one, with or without its clipper.

## Used by

The engine (last insert, Pro). Car check (its own basic copy, without the clipper).

## Known limits

- Detection is 4x up-sampled, so a true peak can still slip about 0.05 dB past the target. It aims 0.1 dB lower to make up for it.
- Car check still uses the basic limiter. It's a listening check, not your final output.

## Next

Possible later: a user ceiling control, and the Pro Limiter in Car check too.

## Tests

`limiter.test.js` (run `node tests/run-tests.js limiter`)
