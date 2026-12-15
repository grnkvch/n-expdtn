import operation from '../../content/operation.json' with { type: 'json' }
import { block, routes, type Block } from '../world/blocks.ts'
import { lengthOf } from '../world/profile.ts'
import { begin, inMotion, itinerary, limit, motion, type Expedition } from './game.ts'
import { sample } from './motion.ts'
import { smoothTravel } from './curves.ts'

export function encode(state: Expedition, paused: boolean) {
  return JSON.stringify({ version: 4, state, paused })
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
function migrateV1(s: Expedition) {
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

// A 6 s launch reaches the old 8 s mark in 7 s. Rolling entries never changed.
// Only the first few metres need an inverse lookup to preserve the saved position.
function migrateV2(s: Expedition) {
  const line = itinerary(s)
  if (line.cues[0].v !== 0 || !Number.isFinite(s.ride) || s.ride <= 0) return
  if (s.ride >= 8) {
    s.ride -= 1
    return
  }
  s.ride = rideAtPosition(s, 0, 7)
}

function rideAtPosition(s: Expedition, low: number, high: number) {
  const line = itinerary(s)
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2
    if (sample(line, mid).x < s.position) low = mid
    else high = mid
  }
  return (low + high) / 2
}

// v2–v4 also exist with an eight-second Smoothstep stop. Cruise, bypass
// and the decision timer did not change. Only remap a matching old stop,
// keeping the saved position, odometer and operation clock exactly as is.
function migrateStop(s: Expedition) {
  const line = itinerary(s)
  const oldBrake = line.pass - 4
  if (!inMotion(s)) {
    if (s.ride === line.pass + 4) s.ride = line.stop
    return
  }
  if (s.phase !== 'brake' || s.ride <= oldBrake || s.ride > line.pass + 4) return
  if (s.ride <= line.stop && Math.abs(sample(line, s.ride).x - s.position) < 1e-9) return
  const oldX = line.end - 384 + smoothTravel(96, 0, 8, s.ride - oldBrake).distance
  if (Math.abs(oldX - s.position) <= 1e-6) s.ride = rideAtPosition(s, oldBrake, line.stop)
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
  if (version === 1) migrateV1(s)
  if (version === 2) migrateV2(s)
  if (version >= 2 && Number.isFinite(s.ride)) migrateStop(s)
  // Older saves count from the first crane frame, with 1.5 s left to depart after loading.
  if (version < 4) {
    if (s.phase === 'lift') s.elapsed += operation.prepare
    if (s.phase === 'result') {
      if (!s.loaded) return false
      s.elapsed += operation.boarding - 1.5
    }
  }
  const line = itinerary(s)
  const end = lengthOf(s.current.profile)
  if (
    !Number.isFinite(s.ride) ||
    s.ride < 0 ||
    s.ride > line.stop ||
    Math.abs(s.position - motion(s).x) > 1e-6 ||
    s.position < line.start ||
    s.position > end ||
    (!inMotion(s) && (s.position !== end || s.ride !== line.stop)) ||
    limit(s) < 0
  )
    return false
  if (s.phase === 'plan' && (!s.installed || s.loaded || s.queued !== null)) return false
  if (s.phase === 'result' && !s.loaded && (!s.installed || !s.queued)) return false
  const complete = s.phase === 'result' || s.phase === 'plan'
  return s.loaded === (complete ? s.current.kind === 'source' : s.current.kind === 'target')
}
export function restore(raw: string | null) {
  if (raw) {
    try {
      const data = JSON.parse(raw)
      if (
        [1, 2, 3, 4].includes(data?.version) &&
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
