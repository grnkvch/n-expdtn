import profiles from '../../content/profiles.json' with { type: 'json' }
import { lengthOf, type Profile } from '../world/profile.ts'

export const windowSeconds = 8
export const cruise = 96
export const approach = 1344
const firstApproach = 384
const launchSeconds = 6
const brakeSeconds = 8
// The mean speed over either smoothstep ramp is half the cruise speed.
const launchDistance = (cruise * launchSeconds) / 2
const brakeDistance = (cruise * brakeSeconds) / 2
export type Entry = 'first' | 'rolling' | 'start'

// Authored [tail position, speed, optional brake flag] cues. Integrating a smoothstep between
// successive speeds gives the exact same position at any frame rate.
function compile(profile: Profile, entry: Entry) {
  const end = lengthOf(profile)
  const start = entry === 'first' ? -firstApproach : -approach
  const cues = [{ x: start, v: entry === 'rolling' ? cruise : 0, time: 0, braking: false }]
  function add(x: number, v: number, braking = false) {
    const prev = cues.at(-1)!
    const seconds = (2 * (x - prev.x)) / (prev.v + v)
    cues.push({ x, v, time: prev.time + seconds, braking })
  }
  if (entry !== 'rolling') add(start + launchDistance, cruise)
  add(0, cruise)
  for (const [x, v, brake] of profiles[profile].pace) add(x, v, brake === 1)
  add(end - brakeDistance - cruise * windowSeconds, cruise)
  const choice = cues.at(-1)!.time
  const brake = choice + windowSeconds
  add(end - brakeDistance, cruise)
  add(end, 0, true)
  const stop = cues.at(-1)!.time
  const pass = brake + brakeDistance / cruise
  return { start, choice, fork: Math.floor(choice / 2), brake, pass, stop, end, cues }
}

const cache = new Map<string, ReturnType<typeof compile>>()
export function timeline(profile: Profile, entry: Entry) {
  const key = profile + entry
  if (!cache.has(key)) cache.set(key, compile(profile, entry))
  return cache.get(key)!
}

export function sample(line: ReturnType<typeof timeline>, time: number, bypass = false) {
  if (bypass && time >= line.brake) {
    return { x: line.end - brakeDistance + cruise * (time - line.brake), speed: cruise, pitch: 0, braking: 0 }
  }
  for (let i = 1; i < line.cues.length; i++) {
    const a = line.cues[i - 1],
      b = line.cues[i]
    if (time > b.time) continue
    const dt = b.time - a.time,
      u = (time - a.time) / dt
    const diff = b.v - a.v
    const x = a.x + dt * (a.v * u + diff * u * u * u * (1 - u / 2))
    const speed = a.v + diff * u * u * (3 - 2 * u)
    // Losing speed uphill does not use the brakes. Only marked descents
    // and the last approach illuminate the lamps.
    const braking = b.braking ? Math.min(1, (time - a.time) * 4, (b.time - time) * 2) : 0
    // A small nose dip for braking and a lift under power. Pure animation.
    return { x, speed, braking, pitch: (-diff / cruise) * 4 * u * (1 - u) }
  }
  return { x: line.end, speed: 0, pitch: 0, braking: 0 }
}
