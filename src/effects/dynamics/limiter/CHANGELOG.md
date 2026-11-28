# Changelog: Limiter

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.14.0 | 2026-11-28 | ~2 min | Car check now uses its own Pro Limiter too. | One limiter quality everywhere. |
| 0.11.1 | 2026-11-28 | ~10 min | Limiter GR meter: jumps to the deepest reduction and falls back over about 0.3 s, so short catches are not missed. New test: the GR meter shows the Pro Limiter working (-5.3 dB on a tone 5 dB over). README hidden-peak value corrected to -1.10 dBTP. | Asked: the GR meter barely moves. It was wired correctly; on most YouTube songs the limiter only catches a little, so short catches were easy to miss. |
| 0.9.0 | 2026-11-28 | ~20 min (built with Claude) | Sharper true-peak detector: 8x up-sampling with a 256-tap filter (was 4x / 48 taps, which faded the top end from about 12 kHz and under-read bright peaks). Look-ahead 1.5 ms to 3 ms (smoother attack). Aims 0.3 dB under the ceiling. Delay now 3.3 ms. | A +12 dB stress test (denser mix from the new compressors) reached -0.77 dBTP; now -1.13 dBTP. Bass distortion also dropped from -58.7 to -66.3 dB. |
| 0.6.0 | 2026-11-28 | ~1 h (built with Claude) | **New Pro Limiter** (AudioWorklet, `limiter-worklet.js`): 4x true-peak detection, 1.5 ms look-ahead, smooth attack, 20 ms hold, program-dependent release (60 ms to 0.5 s), stereo-linked, ceiling -1 dBTP, bit-transparent below the ceiling, 1.6 ms delay. Starts on the basic limiter and crossfades to Pro once loaded; stays on basic if a page blocks it. The window shows PRO / BASIC. New tests: hidden peaks between samples (-1.08 dBTP vs 0.00 before), loud bass distortion (-58.7 dB vs -44.6 dB), transparency, engine uses Pro. | First "pro" upgrade: the old limiter could not see peaks between samples, which distort in MP3/AAC, cheap converters and car stereos, and it added more distortion on loud bass. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.4.0 | 2026-11-28 | ~35 min (whole release) | Ceiling lowered to -1 dBFS. | A little headroom for MP3/AAC and cheap converters. |
| 0.1.0 | 2026-11-28 | ~1 h (whole release) | First version: fast compressor plus a soft clipper. | Never let the effect make the sound distort. |
