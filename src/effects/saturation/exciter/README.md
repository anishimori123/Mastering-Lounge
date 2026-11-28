# Exciter

**Category:** Saturation · **Code:** [`exciter.js`](exciter.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Adds a little new high harmonic content for sparkle and presence. Meant to be mixed in quietly, in parallel.

## Signal flow

```
in ─ high-pass 3 kHz ─ drive ─ soft saturation (tanh) ─ high-pass 3 kHz ─ level ─ out
```

## Controls

`freq` (3000 Hz), `drive` (2), `levelDb` (-18 dB).

## Used by

Car Enhancer chain.

## Known limits

No oversampling, so very loud highs can alias a little.

## Next

Possible: oversampled saturation (AudioWorklet).

## Tests

Covered by the engine tests (`tests/engine.test.js`) and the tests of the effects that use it.
