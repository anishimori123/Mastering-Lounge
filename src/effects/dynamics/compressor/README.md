# Compressor

**Category:** Dynamics · **Code:** [`compressor.js`](compressor.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

The basic compressor every other dynamics effect is built from (the room "glue", Punch, the 3 bands of the Multiband).

## Signal flow

```
in ─ Chrome DynamicsCompressor ─ undo Chrome's hidden make-up gain ─ make-up ─ out
```

## Controls

`threshold` (dB), `ratio`, `attack` and `release` (seconds), `knee` (dB), `makeupDb`.

## Used by

The engine (room glue), Punch, Multiband.

## Known limits

Chrome's built-in compressor: fixed 6 ms look-ahead, no sidechain, no choice of detector. Anything running next to it must wait `COMPRESSOR_LOOKAHEAD` (6 ms) so the sounds line up.

## Next

Possible: our own AudioWorklet compressor (sidechain filter, RMS/peak detector, smoother "analog" knee).

## Tests

`compressor.test.js` (run `node tests/run-tests.js compressor`)
