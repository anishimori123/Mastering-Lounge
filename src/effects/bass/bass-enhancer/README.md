# Bass Enhancer

**Category:** Bass · **Code:** [`bass-enhancer.js`](bass-enhancer.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

Psychoacoustic bass, the idea behind Waves MaxxBass: your ear "hears" a deep note from its overtones, so small speakers seem to play bass they physically can't. This is the "woofer sound without a woofer".

## Signal flow

```
in ─┬─ high-pass 40 Hz (cheap speakers can't play deeper; it only makes them distort) ─┐
    └─ 40-120 Hz ─ drive ─ |x| (harmonics, no fundamental) ─ keep 100-400 Hz ─ level ─┴─ out
```

## Controls

`harmonicsDb` (default -6 dB).

## Used by

Car Enhancer chain.

## Known limits

One fixed band and amount. The harmonics are not followed by their own dynamics control.

## Next

**Planned upgrade (after the limiter):** a "Sub" amount knob, a choice of speaker size (where the bass starts to fall off), and smoother harmonics.

## Tests

`bass-enhancer.test.js` (run `node tests/run-tests.js bass-enhancer`)
