# Multiband Compressor

**Category:** Dynamics · **Code:** [`multiband.js`](multiband.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Splits the sound into low, mid and high bands and compresses each on its own, so the bass can hit without burying the vocal.

## Signal flow

```
in ─┬─ LOW  (< 150 Hz)    ─ compressor ─ low
    └─ > 150 Hz ─┬─ MID  (150 Hz - 4 kHz) ─ compressor ─ mid
                 └─ HIGH (> 4 kHz)        ─ compressor ─ high
```

## Controls

`DEFAULT_BANDS` in the file: split points and each band's threshold, ratio, attack, release, knee, make-up.

## Used by

Car Enhancer chain.

## Known limits

Linkwitz-Riley crossovers (they add back up flat in level, with some phase shift). Uses the shared Compressor.

## Next

Possible: user controls per band.

## Tests

Covered by the engine tests (`tests/engine.test.js`) and the tests of the effects that use it.
