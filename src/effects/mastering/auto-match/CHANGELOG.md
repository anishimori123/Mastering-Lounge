# Changelog: Auto Match

Changes to this effect only, newest first. Version = the Mastering Lounge release it shipped in
(see the master [CHANGELOG.md](../../../../CHANGELOG.md)).

| Version | Date | Time spent | What changed | Why |
|---|---|---|---|---|
| 0.9.0 | 2026-11-28 | (part of the compressor release) | Its compressor uses the pro compressor (RMS, 60 Hz sidechain, auto release). | Gentler, bass-safe leveling. |
| 0.8.0 | 2026-11-28 | ~45 min (built with Claude) | First version: listens 4 s, compares octave-band balance with a target curve, detects cut-off top ends, measures PLR and loudness; gentle 4-band EQ (±4 dB max, 1.5 dB dead band, 60% strength), up to 2:1 compression for very uneven songs, up to +6 dB lift for quiet songs. SPEAKER / CAR output targets. AUTO MATCH button, AUTO tab, LISTEN AGAIN; listens again on every new video. | Asked for: analyse each song and adjust it automatically, with a button, and a Speaker / Car output switch. |
