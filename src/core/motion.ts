import profiles from '../../content/profiles.json' with { type: 'json' }
import { lengthOf, type Profile } from '../world/profile.ts'
import { cruise, finalStop, lightFade } from './braking.ts'
import { smoothTravel } from './curves.ts'

export { cruise }
export const windowSeconds = 8
export const approach = 1344
const firstApproach = 384
const launchSeconds = 6
const launchDistance = (cruise * launchSeconds) / 2
// All authored routes regain cruise speed 12 cruising seconds before the site.
const runIn = 12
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
  add(end - cruise * runIn, cruise)
  const approachTime = cues.at(-1)!.time
  const pass = approachTime + runIn
  const brake = pass - finalStop.distance / cruise
  const choice = brake - windowSeconds
  const stop = brake + finalStop.duration
  return { start, choice, fork: Math.floor(approachTime / 2), brake, pass, stop, end, cues }
}

const cache = new Map<string, ReturnType<typeof compile>>()
export function timeline(profile: Profile, entry: Entry) {
  const key = profile + entry
  if (!cache.has(key)) cache.set(key, compile(profile, entry))
  return cache.get(key)!
}

export function stopAt(end: number, relativeTime: number) {
  const { remaining, speed, nod, braking, vibration } = finalStop.at(relativeTime)
  return { x: end - remaining, speed, pitch: nod, braking, vibration }
}

export function sample(line: ReturnType<typeof timeline>, time: number, bypass = false) {
  for (let i = 1; i < line.cues.length; i++) {
    const a = line.cues[i - 1],
      b = line.cues[i]
    if (time > b.time) continue
    const dt = b.time - a.time,
      u = (time - a.time) / dt
    const diff = b.v - a.v
    const { distance, speed } = smoothTravel(a.v, b.v, dt, time - a.time)
    // Losing speed uphill does not use the brakes. Only marked descents do.
    const braking = b.braking ? Math.min(1, Math.min(time - a.time, b.time - time) / lightFade) : 0
    const pitch = (-diff / cruise) * 4 * u * (1 - u)
    return { x: a.x + distance, speed, braking, pitch, vibration: 1 }
  }
  if (bypass) {
    return { x: line.end + cruise * (time - line.pass), speed: cruise, pitch: 0, braking: 0, vibration: 1 }
  }
  return stopAt(line.end, time - line.stop)
}
