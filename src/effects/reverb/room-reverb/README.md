# Room Reverb

**Category:** Reverb · **Code:** [`room-reverb.js`](room-reverb.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

The room itself (Studio, Club, Hall, Car). The sound of each room is generated in code. No downloaded sound files.

## How a room is made (v0.10.0)

1. **Early reflections:** separate echoes off nearby walls, a different pattern on each side. Later echoes are quieter and a little duller.
2. **Tail in 4 bands:** low (under 250 Hz), mid (250 Hz-2.5 kHz), high (2.5-8 kHz) and air (over 8 kHz).
   Each band dies away at its own speed, like a real room: lows ring the full reverb time, mids 85% of it,
   and highs and air die faster the more `damping` the room has (air and soft furniture soak them up).
   The bands are split with steep filters (about 24 dB per octave) and add back up exactly.
3. **Build-up:** the tail grows in over a few milliseconds instead of starting as a sudden wall of noise.
4. **Clean ending:** a soft fade over the last 15% only, so the decay sounds natural and never clicks.
5. **Same room every time:** the random noise comes from a fixed seed.

## Signal flow

```
in ─ pre-delay ─ convolution (room made in code) ─ high-pass ─ low-pass ─ send ─ out
```

## Controls

From the room preset in `src/core/presets.js`: `ir` (seconds, preDelay, damping, early, earlySpread, width), `send`, `revHighpass`, `revLowpass`.

## Used by

The engine (wet path). `makeImpulse` is also used by Car check for its tiny cabin.

## Known limits

Generated rooms are still simpler than rooms measured with real microphones. The tail does not move over time (no modulation).

## Measured (from `room-reverb.test.js`, Hall preset, 3.2 s)

| Band | Reverb time (RT60) |
|---|---|
| 150 Hz | 2.57 s |
| 1 kHz | 2.46 s |
| 6 kHz | 1.62 s |

Before v0.10.0 every band rang almost the same length (2.4 / 2.3 / 2.1 s), which sounds more like a metal tank than a hall.

## Next

Possible: a slowly moving (modulated) tail, and a user "room size" control.

## Tests

`room-reverb.test.js` (run `node tests/run-tests.js room-reverb`): reverb time per band, lows longer than highs, build-up, same room every time, Hall rings longer than Studio. Also covered by the engine tests.
