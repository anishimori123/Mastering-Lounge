# Car Enhancer

**Category:** Chain · **Code:** [`car-enhancer.js`](car-enhancer.js) · **History:** [CHANGELOG.md](CHANGELOG.md)

The Car room's "wow". It has no sound processing of its own: it only connects other effects in a special order.

## Signal flow

```
in ─ Bass Enhancer ─ Multiband ─┬─ low ─ Mono ──────────────────┐
                                   └─ mid + high ─┬─ Width 1.25 ───┤ out
                                                  └─ Exciter ──────┘
```

## Controls

None yet (fixed recipe). Turned on by `enhancer: true` in the Car preset.

## Used by

The engine, Car room only. Adds 6 ms of delay, so the engine delays the dry sound by the same amount.

## Known limits

Fixed recipe.

## Next

Will get the new Bass Enhancer controls (Sub amount) when that upgrade lands.

## Tests

Covered by the engine tests (`tests/engine.test.js`) and the tests of the effects that use it.
