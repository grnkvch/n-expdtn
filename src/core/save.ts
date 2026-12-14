import { block, routes, type Block } from '../world/blocks.ts'
import { lengthOf } from '../world/profile.ts'
import { begin, inMotion, itinerary, limit, motion, type Expedition } from './game.ts'

export function encode(state: Expedition, paused: boolean) {
  return JSON.stringify({ version: 2, state, paused })
}
function validBlock(b: Block) {
  return (
    b &&
    routes.includes(b.profile) &&
    ['source', 'target'].includes(b.kind) &&
    [0, 1].some((i) => block(b.profile, b.kind === 'target', i).name === b.name)
  )
}

// Upgrade the old three short routes once. Keep the real odometer, cargo,
// pending command and crane time, and map travel into the longer journey.
function migrate(s: Expedition) {
  const line = itinerary(s)
  const oldEnd = { pass: 2480, coast: 2180, ridge: 2730 }[s.current.profile]
  const start = s.leg === 1 ? 0 : -900
  if (s.position < start || s.position > oldEnd) throw Error('Invalid legacy position')
  if (s.phase === 'travel') {
    if (s.installed > 0 && !s.loaded) {
      s.ride = s.queued
        ? line.fork + ((line.choice - line.fork) * (s.position - 300)) / (oldEnd - 300)
        : (line.fork * (s.position - start)) / (300 - start)
    } else s.ride = (line.choice * (s.position - start)) / (oldEnd - start)
  } else if (s.phase === 'choice') s.ride = line.choice + s.elapsed
  else if (s.phase === 'fork') s.ride = line.fork + s.elapsed
  else {
    s.ride = line.stop
    if (s.phase === 'result') {
      if (s.loaded) s.elapsed /= 2
      else {
        s.phase = 'plan'
        s.elapsed = 0
      }
    }
  }
  s.position = motion(s).x
}

function valid(s: Expedition, version: number) {
  if (
    !s ||
    !validBlock(s.current) ||
    !['travel', 'choice', 'lift', 'result', 'plan', 'fork', 'brake', 'bypass'].includes(s.phase)
  )
    return false
  if (s.previous !== null && (!validBlock(s.previous.block) || typeof s.previous.complete !== 'boolean'))
    return false
  if (
    ![s.distance, s.elapsed, s.time].every((n) => Number.isFinite(n) && n >= 0) ||
    ![s.leg, s.installed, s.seed].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    s.leg < 1 ||
    s.installed > s.leg ||
    s.seed > 4294967295
  )
    return false
  if (
    typeof s.loaded !== 'boolean' ||
    !['radio', 'radar'].includes(s.gear) ||
    (s.gear === 'radar' && !s.installed) ||
    (s.queued !== null && !routes.includes(s.queued))
  )
    return false
  if (!Array.isArray(s.log) || s.log.length > 8 || s.log.some((t) => typeof t !== 'string' || t.length > 150))
    return false
  if (!Number.isFinite(s.position)) return false
  if (version === 1) migrate(s)
  const line = itinerary(s)
  const end = lengthOf(s.current.profile)
  if (
    !Number.isFinite(s.ride) ||
    s.ride < 0 ||
    s.ride > line.stop ||
    Math.abs(s.position - motion(s).x) > 1e-6 ||
    s.position < line.start ||
    s.position > end ||
    (!inMotion(s) && s.position !== end) ||
    limit(s) < 0
  )
    return false
  if (s.phase === 'plan' && (!s.installed || s.loaded)) return false
  const complete = s.phase === 'result' || s.phase === 'plan'
  return s.loaded === (complete ? s.current.kind === 'source' : s.current.kind === 'target')
}
export function restore(raw: string | null) {
  if (raw) {
    try {
      const data = JSON.parse(raw)
      if (
        [1, 2].includes(data?.version) &&
        typeof data.paused === 'boolean' &&
        valid(data.state, data.version)
      ) {
        return { state: data.state as Expedition, paused: data.paused as boolean }
      }
    } catch {
      /* A partial local write cannot resume a transfer safely. */
    }
  }
  return { state: begin(), paused: false }
}
