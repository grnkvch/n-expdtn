import operation from '../../content/operation.json' with { type: 'json' }
import { lengthOf, type Profile } from '../world/profile.ts'
import { alternatives, block, nextSeed, region, type Block } from '../world/blocks.ts'

import { approach, sample, stopAt, timeline, windowSeconds, type Entry } from './motion.ts'
export { approach, windowSeconds } from './motion.ts'
export type Gear = 'radio' | 'radar'
export type Phase = 'travel' | 'choice' | 'brake' | 'bypass' | 'lift' | 'result' | 'plan' | 'fork'
export type Expedition = {
  time: number
  distance: number
  position: number
  ride: number
  current: Block
  previous: { block: Block; complete: boolean } | null
  seed: number
  leg: number
  loaded: boolean
  installed: number
  phase: Phase
  elapsed: number
  gear: Gear
  queued: Profile | null
  log: string[]
}
export function begin(seed = Math.floor(Math.random() * 4294967296)): Expedition {
  return {
    time: 0,
    distance: 0,
    position: timeline('pass', 'first').start,
    ride: 0,
    current: block('pass', false, 0),
    previous: null,
    seed,
    leg: 1,
    loaded: false,
    installed: 0,
    phase: 'travel',
    elapsed: 0,
    gear: 'radio',
    queued: null,
    log: ['Выезд к складу «Вега»'],
  }
}
export function itinerary(s: Expedition) {
  const entry: Entry = s.leg === 1 ? 'first' : s.previous?.complete ? 'start' : 'rolling'
  return timeline(s.current.profile, entry)
}
export function motion(s: Expedition) {
  const line = itinerary(s)
  // The trip clock stops with the wheels. The body and lamps finish on the
  // operation clock, only once, without restarting during planning or boarding.
  if (s.phase === 'lift') return stopAt(line.end, s.elapsed)
  if (s.phase === 'plan' || s.phase === 'result') {
    return { x: line.end, speed: 0, pitch: 0, braking: 0, vibration: 1 }
  }
  return sample(line, s.ride, s.phase === 'bypass')
}
export function remaining(s: Expedition) {
  return lengthOf(s.current.profile) - s.position
}
function record(s: Expedition, text: string) {
  s.log = [text, ...s.log.slice(0, 7)]
}
export const inMotion = (s: Expedition) =>
  s.phase === 'travel' ||
  s.phase === 'fork' ||
  s.phase === 'choice' ||
  s.phase === 'brake' ||
  s.phase === 'bypass'
export const deciding = (s: Expedition) => s.phase === 'choice' || s.phase === 'fork' || s.phase === 'plan'
export const decisionId = (s: Expedition) => s.leg + '-' + s.phase
export const directions = (s: Expedition) => alternatives(s.current.profile, nextSeed(s.seed))
export const nextBlock = (s: Expedition, profile: Profile, loaded: boolean) =>
  block(profile, loaded, nextSeed(s.seed) >>> 8)

function enter(s: Expedition, phase: Phase) {
  s.phase = phase
  s.elapsed = 0
}
function depart(s: Expedition) {
  const profile = s.queued ?? directions(s)[0]
  s.previous = { block: s.current, complete: s.phase !== 'bypass' }
  s.current = nextBlock(s, profile, s.loaded)
  s.queued = null
  s.seed = nextSeed(s.seed)
  s.leg++
  s.position = -approach
  s.ride = 0
  enter(s, 'travel')
}

export function equip(s: Expedition, id: string, gear: Gear) {
  if (s.phase !== 'plan' || s.installed < 1 || id !== decisionId(s)) return
  s.gear = gear
}

// A delayed click belongs to one specific decision, including its phase.
export function choose(s: Expedition, id: string, option: 0 | 1) {
  if (id !== decisionId(s) || !deciding(s)) return
  if (s.phase === 'choice') {
    enter(s, option === 0 ? 'brake' : 'bypass')
  } else {
    s.queued = directions(s)[option]
    record(s, 'Выбран маршрут · ' + region(s.queued))
    if (s.phase === 'fork') enter(s, 'travel')
    else enter(s, 'result')
  }
}

// Once a relay has been activated, the crew can plan beyond the next pickup
// while driving. Both branches have time to resolve before arrival.
function forkAhead(s: Expedition) {
  return s.installed > 0 && !s.loaded && s.queued === null
}
export function limit(s: Expedition) {
  const line = itinerary(s)
  switch (s.phase) {
    case 'travel':
      return (forkAhead(s) ? line.fork : line.choice) - s.ride
    case 'brake':
      return line.stop - s.ride
    case 'bypass':
      return line.pass - s.ride
    case 'lift':
      return operation.prepare + operation.duration - s.elapsed
    case 'result':
      return operation.boarding - s.elapsed
    default:
      return windowSeconds - s.elapsed
  }
}
function transition(s: Expedition) {
  switch (s.phase) {
    case 'travel':
      enter(s, forkAhead(s) ? 'fork' : 'choice')
      break
    case 'brake':
      enter(s, 'lift')
      break
    case 'bypass':
      record(s, s.current.name + ' · проехали мимо')
      depart(s)
      break
    case 'lift':
      if (s.loaded) s.installed++
      s.loaded = !s.loaded
      record(s, s.current.name + (s.loaded ? ' · маяк на платформе' : ' · маяк включён'))
      enter(s, s.loaded ? 'result' : 'plan')
      break
    case 'result':
      depart(s)
      break
    default:
      choose(s, decisionId(s), 0)
  }
}

// Accumulated frame deltas can miss an exact deadline by a fraction of a
// nanosecond. Keep the HUD and the first frame of the next phase in sync.
const atBoundary = (t: number, boundary: number) => Math.abs(t - boundary) < 1e-9 ? boundary : t

// Walk boundaries, not frames. A suspended open page can pass many deadlines.
export function advance(s: Expedition, seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return
  s.time += seconds
  while (seconds > 0) {
    const duration = Math.max(0, limit(s))
    seconds = atBoundary(seconds, duration)
    const step = Math.min(seconds, duration)
    seconds -= step
    s.elapsed += step
    if (inMotion(s)) {
      s.ride += step
      // An early choice enters 'brake' before the train starts slowing.
      if (s.phase === 'choice' || s.phase === 'brake') s.ride = atBoundary(s.ride, itinerary(s).brake)
      const next = motion(s).x
      s.distance += next - s.position
      s.position = next
    }
    if (step < duration) break
    transition(s)
  }
}
