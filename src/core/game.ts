import operation from '../../content/operation.json' with { type: 'json' }
import { lengthOf, type Profile } from '../world/profile.ts'
import { alternatives, block, nextSeed, region, type Block } from '../world/blocks.ts'

export const speed = 128
export const windowSeconds = 8
export const approach = 900
const forkAt = 300
export type Gear = 'radio' | 'radar'
export type Phase = 'travel' | 'choice' | 'lift' | 'result' | 'plan' | 'fork'
export type Expedition = {
  time: number
  distance: number
  position: number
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
    position: 0,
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
export function remaining(s: Expedition) {
  return lengthOf(s.current.profile) - s.position
}
export function progress(s: Expedition) {
  return 1 - remaining(s) / (lengthOf(s.current.profile) + (s.leg === 1 ? 0 : approach))
}
function record(s: Expedition, text: string) {
  s.log = [text, ...s.log.slice(0, 7)]
}
export const inMotion = (s: Expedition) => s.phase === 'travel' || s.phase === 'fork'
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
  s.previous = { block: s.current, complete: s.phase !== 'choice' }
  s.current = nextBlock(s, profile, s.loaded)
  s.queued = null
  s.seed = nextSeed(s.seed)
  s.leg++
  s.position = -approach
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
    if (option === 0) enter(s, 'lift')
    else {
      record(s, s.current.name + ' · проехали мимо')
      depart(s)
    }
  } else {
    s.queued = directions(s)[option]
    record(s, 'Выбран маршрут · ' + region(s.queued))
    if (s.phase === 'fork') enter(s, 'travel')
    else depart(s)
  }
}

// Once a relay has been activated, the crew can plan beyond the next pickup
// while driving. Both branches have time to resolve before arrival.
function forkAhead(s: Expedition) {
  return s.installed > 0 && !s.loaded && s.queued === null
}
export function limit(s: Expedition) {
  switch (s.phase) {
    case 'travel':
      return (forkAhead(s) ? forkAt - s.position : remaining(s)) / speed
    case 'lift':
      return operation.duration - s.elapsed
    case 'result':
      return 3 - s.elapsed
    default:
      return windowSeconds - s.elapsed
  }
}
function transition(s: Expedition) {
  switch (s.phase) {
    case 'travel': {
      const fork = forkAhead(s)
      s.position = fork ? forkAt : lengthOf(s.current.profile)
      enter(s, fork ? 'fork' : 'choice')
      break
    }
    case 'lift':
      if (s.loaded) s.installed++
      s.loaded = !s.loaded
      record(s, s.current.name + (s.loaded ? ' · маяк на платформе' : ' · маяк включён'))
      enter(s, 'result')
      break
    case 'result':
      if (s.loaded) depart(s)
      else enter(s, 'plan')
      break
    default:
      choose(s, decisionId(s), 0)
  }
}

// Walk boundaries, not frames. A suspended open page can pass many deadlines.
export function advance(s: Expedition, seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return
  s.time += seconds
  while (seconds > 0) {
    const duration = Math.max(0, limit(s))
    const step = Math.min(seconds, duration)
    seconds -= step
    s.elapsed += step
    if (inMotion(s)) {
      s.distance += step * speed
      s.position += step * speed
    }
    if (step < duration) break
    transition(s)
  }
}
