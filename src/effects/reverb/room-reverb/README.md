# Room Reverb

**Category:** Reverb · **Code:** [`room-reverb.js`](room-reverb.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

The room itself (Studio, Club, Hall, Car). The sound of each room is generated in code: early reflections plus a tail that gets darker as it fades. No downloaded sound files.

## Signal flow

```
in ─ pre-delay ─ convolution (room made in code) ─ high-pass ─ low-pass ─ send ─ out
```

## Controls

From the room preset in `src/core/presets.js`: `ir` (seconds, preDelay, damping, early, earlySpread, width), `send`, `revHighpass`, `revLowpass`.

## Used by

The engine (wet path). `makeImpulse` is also used by Car check for its tiny cabin.

## Known limits

Generated rooms are simple compared with measured rooms or algorithmic hall reverbs.

## Next

Possible: richer generated rooms (modulated tail, frequency-dependent decay).

## Tests

Covered by the engine tests (`tests/engine.test.js`) and the tests of the effects that use it.
