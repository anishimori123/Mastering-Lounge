# Tone EQ

**Category:** EQ · **Code:** [`tone-eq.js`](tone-eq.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

The room's colour. Each room (Studio, Club, Hall, Car) tilts the sound a little with this EQ before the room is added.

## Signal flow

```
in ─ high-pass ─ low shelf ─ mid bell ─ mid bell 2 ─ high shelf ─ out
```

## Controls

Set by the room preset's `eq` in `src/core/presets.js`: `lowFreq/lowGain`, `midFreq/midGain/midQ`, `highFreq/highGain`, and optional `hpFreq` (high-pass) and `mid2Freq/mid2Gain/mid2Q` (a second bell).

## Used by

The engine (wet path, first insert).

## Known limits

Plain Web Audio biquad filters (they bend the phase a little, like most analog-style EQs). Fine for gentle colour.

## Next

Possible: a linear-phase option for mastering-style moves.

## Tests

Covered by the engine tests (`tests/engine.test.js`) and the tests of the effects that use it.
