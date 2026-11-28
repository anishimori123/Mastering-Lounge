# Punch

**Category:** Dynamics · **Code:** [`punch.js`](punch.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Parallel ("New York") compression: a squeezed copy is added on top of the untouched original, so drums hit harder without losing the original dynamics.

## Signal flow

```
in ─┬─ 6 ms delay (lines up with the compressor) ─────┬─ out
    └─ Compressor ─ make-up ─ Punch amount ───────────┘
```

## Controls

Settings `punchOn`, `punch` (0-100%), `compThreshold`, `compRatio`, `compAttack` (ms), `compRelease` (ms), `compMakeup` (dB). Ranges are in `COMP_RANGES` in `src/core/settings.js`.

## Used by

The engine (after the User EQ).

## Known limits

Uses the shared Compressor, so it has the same limits.

## Next

Possible: a high-pass on the detector so bass does not pump the whole mix.

## Tests

`punch.test.js` (run `node tests/run-tests.js punch`)
