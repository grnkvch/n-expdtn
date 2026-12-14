import { itinerary, remaining, type Expedition } from '../core/game.ts'

// One fixed scale across all legs. The longest leg fits in the right half.
// The tick strip repeats every 64 m (1/16 of its width).
const unitsPerMetre = 16
const span = 1024 * unitsPerMetre
const percent = (distance: number) => (100 * distance) / span

export function routePosition(s: Expedition) {
  const ahead = remaining(s)
  const travelled = s.position - itinerary(s).start
  return {
    past: -percent(travelled),
    next: percent(ahead),
    ticks: -percent(s.distance % (span / 16)),
    // Distant hills move at half speed and repeat twice across the strip.
    range: -percent((s.distance / 2) % (span / 2)),
    metres: Math.ceil(ahead / unitsPerMetre),
    // Retire the older landmark before the next becomes the previous one.
    pastOpacity: Math.min(1, ahead / (64 * unitsPerMetre)),
  }
}
