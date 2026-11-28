# Stereo

**Category:** Spatial · **Code:** [`stereo.js`](stereo.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Stereo width (narrower or wider) and mono.

## Signal flow

```
width(w):  L' = a*L + b*R,  R' = a*R + b*L   with a = (1+w)/2, b = (1-w)/2
           w = 0 mono, 1 unchanged, > 1 wider
width(w, { from: Hz }):  frequency-aware width (v0.13.0), in mid/side:
           M = (L+R)/2 ──────────────────────────────┐ L' = M + S'
           S = (L-R)/2 ─ high shelf at `from`, w x ──┘ R' = M - S'
mono():    folds left and right into one centred channel
```

## Controls

`width(ctx, w)`, `width(ctx, w, { from })` and `mono(ctx)`.

## Frequency-aware width (v0.13.0)

Like pro imager plug-ins, it only widens the sound above `from` (the Car room uses 500 Hz).
Bass and low mids stay solid in the centre, where their punch is; vocals' air and cymbals get wider.
The mono sum (L + R) stays exactly the same, so nothing disappears on a phone, in a club or in a car
that plays in mono. Measured: 5 kHz side +1.94 dB (aim 1.94), 100 Hz side 0.00 dB.

## Used by

Car Enhancer (mono bass, wider mids/highs) and Car check (narrower, like car speakers).

## Known limits

No automatic safety for songs that are already very wide; the Car room only uses a gentle 1.25x.

## Next

Possible: a WIDTH control in the plug-in window.

## Tests

`stereo.test.js` (run `node tests/run-tests.js stereo`): highs wider and bass unchanged, mono sum unchanged, width 0 = mono, width 1 = untouched.
