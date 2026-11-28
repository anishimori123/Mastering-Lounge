# Changelog: Compressor

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.9.0 | 2026-11-28 | ~40 min (built with Claude) | **Pro compressor** (AudioWorklet, `compressor-worklet.js`): dB gain computer with a quadratic soft knee, sidechain high-pass, PEAK or RMS detector, two-stage (decoupled) smoothing for an accurate ratio, optional auto release, no hidden make-up, the same 6 ms look-ahead as before. Chrome's compressor stays as the fallback. New options `detector`, `scHpf`, `autoRelease`; `ready(ctx)`. | Step 4 of the "Waves level" plan. Chrome's compressor has a hidden make-up gain, a rough knee and no sidechain filter, so bass made the glue pump. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.4.0 | 2026-11-28 | ~35 min (whole release) | Chrome's hidden make-up gain is now taken back out. | Without it the Car room was 11 dB louder, which made Loudness Match unfair. |
| 0.1.0 | 2026-11-28 | ~1 h (whole release) | Glue compressor for each room. | Gentle glue, like a bus compressor. |
