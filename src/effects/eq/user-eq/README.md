# User EQ

**Category:** EQ · **Code:** [`user-eq.js`](user-eq.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Your 4 EQ faders in the plug-in window: Bass, Warmth, Presence, Air.

## Signal flow

```
in ─ LF shelf 100 Hz ─ LMF bell 400 Hz ─ HMF bell 2.5 kHz ─ HF shelf 8 kHz ─ out
```

## Controls

Settings `eqOn`, `eqLF`, `eqLMF`, `eqHMF`, `eqHF` (each -12 to +12 dB). The popup reads `EQ_BANDS` and `EQ_RANGE` from this file to draw the faders.

## Used by

The engine (after the Mix knob, on the whole sound) and the popup.

## Known limits

Fixed frequencies, like a simple console EQ.

## Next

Possible: movable frequencies and Q.

## Tests

Covered by the engine tests (`tests/engine.test.js`) and the tests of the effects that use it.
