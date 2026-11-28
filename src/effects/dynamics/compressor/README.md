# Compressor

**Category:** Dynamics · **Code:** [`compressor.js`](compressor.js), [`compressor-worklet.js`](compressor-worklet.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

The compressor every dynamics effect is built from: the room "glue", Punch, the Car room's 3 bands and Auto Match.

## Signal flow

```
in ─┬─ 6 ms look-ahead delay ─────────────────────────────────────────────── × gain ─ make-up ─ out
    └─ sidechain high-pass ─ detector (PEAK or RMS) ─ gain computer (soft knee) ─ hold + attack ─┘
```

## The PRO compressor (our own, AudioWorklet)

- **Gain computer in dB with a smooth (quadratic) knee**: it eases into compression, with no hard corner.
- **Sidechain high-pass**: deep bass doesn't make the whole mix pump. Glue uses 90 Hz, Punch 60 Hz, Auto Match 60 Hz.
- **Detector**: PEAK (fast, for Punch and the Car bands) or RMS (smooth, for the bus glue and Auto Match).
- **Two-stage ("decoupled") smoothing**: hold the deepest reduction (release time), then glide to it (attack time).
  The gain stays steady inside each wave, so the ratio you set is the ratio you get.
- **Auto release** (glue, Auto Match): after long, heavy compression it comes back more slowly (less pumping).
- **No hidden make-up gain**: it only turns things down. Make-up is a separate, honest gain.
- **6 ms look-ahead**, the same delay as Chrome's own compressor, so it's a drop-in replacement and
  every dry path that waits `COMPRESSOR_LOOKAHEAD` still lines up exactly.

**BASIC** fallback: Chrome's DynamicsCompressor with its hidden make-up gain taken back out. It's used until PRO has
loaded, or for good if a page blocks AudioWorklets.

## Measured (from `compressor.test.js`)

| Test | Result |
|---|---|
| Ratio: -10 dBFS tone, 4:1 at -20 dB (expect -17.5) | **-17.49 dBFS** (old peak-follow design: -16.8) |
| Soft knee 12 dB, right at the threshold (theory -1.13 dB) | **-1.12 dB** |
| Loud 50 Hz bass + 1 kHz tone: how much the tone is pushed down | **-0.7 dB** with the 150 Hz sidechain filter, -10.9 dB without |
| Short spikes: PEAK vs RMS | peak -15.7 dB, RMS -6.9 dB (RMS is smoother, as it should be) |
| Delay | exactly 6 ms (288 samples at 48 kHz), the same as the dry paths |
| Below the threshold | exactly unity gain |

## Controls

`create(ctx, { threshold, ratio, attack, release, knee, makeupDb, detector: 'peak' | 'rms', scHpf, autoRelease, pro })`,
then `set({ threshold, ratio, attack, release, knee, makeupDb }, instant, timeConstant)`.
`reduction` = current gain reduction in dB; `mode` = 'pro', 'basic' or 'loading'.

## Used by

Room glue (RMS, 90 Hz sidechain, auto release), Punch (PEAK, 60 Hz sidechain), Multiband (PEAK), Auto Match (RMS, 60 Hz, auto release).

## Known limits

- Feed-forward only: no "vintage" character modelling, which is on purpose for a clean mastering tool.

## Tests

`compressor.test.js` (run `node tests/run-tests.js compressor`)
