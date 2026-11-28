# Car Check

**Category:** Monitor · **Code:** [`car-check.js`](car-check.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

A listening check, like switching to the car speakers in a studio. It makes your speakers or headphones sound like car speakers in a closed car. It sits after everything, so it also works while bypassed (car-test the original song).

## Signal flow

```
in ─┬─ (off) ───────────────────────────────────────────────────────────── out
    └─ (on) Width 0.55 ─ speaker/cabin EQ ─ -3 dB ─ Limiter ─┬─ direct ───── out
                                                             └─ tiny cabin ─┘
+ optional road noise
```

## Controls

Settings `carCheck` and `roadNoise`.

## Used by

The engine (the very last stage, on both the effect and the bypass path).

## Known limits

One generic car. A real car is still the final test.

## Next

Possible: a choice of car (small hatchback, SUV, truck).

## Tests

`car-check.test.js` (run `node tests/run-tests.js car-check`)
