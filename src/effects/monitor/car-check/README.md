# Car Check

**Category:** Monitor · **Code:** [`car-check.js`](car-check.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

A listening check, like switching to the car speakers in a studio. It makes your speakers or headphones sound like car speakers in a closed car. It sits after everything, so it also works while bypassed (car-test the original song).

## Signal flow

```
in ─┬─ (off) ───────────────────────────────────────────────────────────── out
    └─ (on) Width 0.55 ─ speaker/cabin EQ ─ driver's seat ─ -3 dB ─ Pro Limiter ─┬─ direct ───── out
                                                                               └─ tiny cabin ─┘
+ optional road noise (engine rumble + tyre roar)
```

## More like a real car (v0.14.0)

- **Driver's seat:** you sit about 43 cm closer to the left door speaker, so the right one reaches you
  1.25 ms later and 2 dB quieter. This is the main reason songs sound uneven and a bit "phasey" in a car,
  and why the vocal can move off-centre. Now you hear that too. (Measured: 1.25 ms, -2.0 dB.)
- **Pro Limiter** (true peak) as its safety limiter, instead of the basic one.
- **Road noise** in two parts: a low engine/body rumble plus a quieter tyre roar around 1 kHz,
  which is the part that actually covers up vocals and details on the highway.

## Controls

Settings `carCheck` and `roadNoise`.

## Used by

The engine (the very last stage, on both the effect and the bypass path).

## Known limits

One generic left-hand-drive car (driver on the left). A real car is still the final test.

## Next

Possible: a choice of car (small hatchback, SUV, truck).

## Tests

`car-check.test.js` (run `node tests/run-tests.js car-check`)
