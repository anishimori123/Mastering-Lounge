# Changelog: Car Check

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.14.0 | 2026-11-28 | ~20 min | **Driver's seat** (right speaker 1.25 ms later, 2 dB quieter), **Pro Limiter** instead of the basic one, road noise with rumble plus tyre roar. 2 new tests. | More like sitting in a real car: the uneven, off-centre sound is what makes some mixes fall apart there. |
| 0.5.0 | 2026-11-28 | (part of the restructure) | Moved out of the old single `src/engine.js` into its own folder, with its own test file. Same sound as before (checked sample by sample). | One folder per effect, so each one can be upgraded on its own without breaking the others. |
| 0.3.0 | 2026-11-28 | ~40 min (whole release) | First version, with optional road noise. | Test a song like producers who drive around the block to check a mix. |
