# Exciter

**Category:** Saturation · **Code:** [`exciter.js`](exciter.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Adds a little new high harmonic content for sparkle and presence. Meant to be mixed in quietly, in parallel.

## Signal flow

```
in ─ high-pass 3 kHz ─ drive ─ warm saturation (4x oversampled) ─ high-pass 3 kHz ─ level ─ out
```

## Pro saturation (v0.12.0)

- **4x oversampling:** the saturation runs at 4 times the sample rate. Without it, overtones above the top of
  hearing "fold back" into the music as harsh, out-of-tune whistles (aliasing). Measured on a loud 7 kHz tone:
  folded-back whistles went from **-18 dB** to **-100 dB** under the note.
- **Warm, "tube style" curve** (a tanh curve that is a little uneven): it makes a soft 2x overtone as well as
  the 3x, so the sparkle sounds sweeter and less buzzy. Measured: 2x -21 dB, 3x -20 dB (before: 2x none).
- Quiet sounds get the same gain as before, so the Car room keeps its balance.

## Controls

`freq` (3000 Hz), `drive` (2), `levelDb` (-18 dB).

## Used by

Car Enhancer chain.

## Known limits

No user controls yet; used inside the Car room only.

## Next

Possible: an EXCITER control in the plug-in window for every room.

## Tests

`exciter.test.js` (run `node tests/run-tests.js exciter`): no aliasing, even and odd overtones, lows untouched.
