# Effects

One folder per effect, grouped by category, the way plug-in makers (and EffeTune) organise their code.
Each folder has the code, its own test, a README (what it does, controls, limits, what's next)
and a CHANGELOG (its own history).

| Category | Effect | What it does |
|---|---|---|
| Mastering | [auto-match](mastering/auto-match/) | Listens to the song, then gently fixes tone, dynamics and level |
| EQ | [tone-eq](eq/tone-eq/) | The room's colour |
| EQ | [user-eq](eq/user-eq/) | Your 4 faders: Bass, Warmth, Presence, Air |
| Dynamics | [compressor](dynamics/compressor/) | Pro compressor (smooth knee, bass-safe sidechain) the others are built from |
| Dynamics | [punch](dynamics/punch/) | Parallel ("New York") compression |
| Dynamics | [limiter](dynamics/limiter/) | Pro true-peak limiter at the end (-1 dBTP), basic one as fallback |
| Dynamics | [multiband](dynamics/multiband/) | 3-band compressor (Car room) |
| Reverb | [room-reverb](reverb/room-reverb/) | Studio, Club, Hall and Car rooms (4-band tail: lows ring longer than highs) |
| Bass | [bass-enhancer](bass/bass-enhancer/) | "Woofer sound without a woofer": pro overtone engine, BASS tab |
| Spatial | [stereo](spatial/stereo/) | Stereo width and mono |
| Saturation | [exciter](saturation/exciter/) | Sparkle and presence |
| Chain | [car-enhancer](chains/car-enhancer/) | The Car room's "wow" (bass enhancer + multiband + stereo + exciter) |
| Monitor | [car-check](monitor/car-check/) | Hear it like car speakers in a closed car |

`src/engine.js` is the patch bay that connects them. `src/core/` holds the shared helpers.

## How to change an effect (the rules)

1. **One effect per change.** Only touch that effect's folder (plus the engine if the wiring changes).
2. **Keep its shape.** Every effect file adds itself as `MasteringLounge.effects.<name>` and returns
   `{ input, output, ... }`, so the engine and other effects can plug it in like a cable.
3. **Test it.** Update or add checks in its `<name>.test.js`. Run `node tests/run-tests.js <name>`
   for just that effect, then `node tests/run-tests.js` for everything.
4. **Log it twice.** Add a row to the effect's own `CHANGELOG.md`, and a row to the master
   [CHANGELOG.md](../../CHANGELOG.md) that names the effect and links to its changelog.
5. **New file?** Add it to the `content_scripts` list in `manifest.json` (core files first, `engine.js` and
   `content.js` last). The tests and the "connect open tabs" helper read that same list.

We use [EffeTune](https://github.com/Frieve-A/effetune) (MIT) as a sound-quality and code-organisation reference.
We write our own code in that style; we don't copy it. See [docs/REFERENCES.md](../../docs/REFERENCES.md).
