# Limiter

**Category:** Dynamics · **Code:** [`limiter.js`](limiter.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

The safety net at the very end: stops the sound from going over the ceiling (distortion).

## Signal flow

```
in ─ fast compressor (20:1) ─ undo hidden make-up ─ [safety clipper] ─ out
```

## Controls

None for the user. Threshold -2.5 dB, ceiling -1 dBFS. `create(ctx, { clip: false })` leaves out the clipper (Car check uses that).

## Used by

The engine (last insert) and Car check (its own copy).

## Known limits

Chrome's compressor is not a true look-ahead, oversampled limiter, so very fast peaks are caught by the clipper instead, and peaks between samples (true peaks) are not measured.

## Next

**Next upgrade (v0.6):** a real mastering limiter written as an AudioWorklet: look-ahead, 4x oversampling, true-peak ceiling at -1 dBTP.

## Tests

`limiter.test.js` (run `node tests/run-tests.js limiter`)
