# Stereo

**Category:** Spatial · **Code:** [`stereo.js`](stereo.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Stereo width (narrower or wider) and mono.

## Signal flow

```
width(w):  L' = a*L + b*R,  R' = a*R + b*L   with a = (1+w)/2, b = (1-w)/2
           w = 0 mono, 1 unchanged, > 1 wider
mono():    folds left and right into one centred channel
```

## Controls

`width(ctx, w)` and `mono(ctx)`.

## Used by

Car Enhancer (mono bass, wider mids/highs) and Car check (narrower, like car speakers).

## Known limits

Simple mid/side matrix.

## Next

Possible: frequency-dependent width.

## Tests

Covered by the engine tests (`tests/engine.test.js`) and the tests of the effects that use it.
