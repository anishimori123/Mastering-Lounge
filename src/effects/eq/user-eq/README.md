# User EQ

**Category:** EQ · **Code:** [`user-eq.js`](user-eq.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Your 4 EQ faders in the plug-in window: Bass, Warmth, Presence, Air.

## Proportional Q (v0.11.0)

The Warmth and Presence bells work like classic console EQs: a small move is broad and smooth
(Q 0.7, about 1.6 octaves wide at +2 dB), a big move gets more focused (Q 1.8, about 0.8 octaves at +12 dB).
So a little Warmth lifts the whole area gently, and a big cut does not hollow out the sound around it.
The blue curve in the Analyzer shows exactly this.

## Signal flow

```
in ─ LF shelf 100 Hz ─ LMF bell 400 Hz ─ HMF bell 2.5 kHz ─ HF shelf 8 kHz ─ out
```

## Controls

Settings `eqOn`, `eqLF`, `eqLMF`, `eqHMF`, `eqHF` (each -12 to +12 dB). The popup reads `EQ_BANDS` and `EQ_RANGE` from this file to draw the faders.

## Used by

The engine (after the Mix knob, on the whole sound) and the popup.

## Known limits

Fixed frequencies, like a simple console EQ. The shelves have Web Audio's fixed gentle slope.

## Next

Possible: movable frequencies and Q.

## Tests

`user-eq.test.js` (run `node tests/run-tests.js user-eq`): flat = bit-identical, +6 dB measures +6.00 dB, proportional Q, EQ OFF does nothing.
