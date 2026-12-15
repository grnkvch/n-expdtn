import op from '../../content/operation.json' with { type: 'json' }

const arm = op.crane
const rad = Math.PI / 180

// The hydraulics ease over the first and last fifth of a stroke. For a
// swinging load the ramps meet halfway, without a constant-speed segment.
function stroke(u: number, ramp: number) {
  const d = Math.min(u, 1 - u)
  const travel = (d < ramp ? (d * d) / (2 * ramp) : d - ramp / 2) / (1 - ramp)
  return u < 0.5 ? travel : 1 - travel
}

// Keys are [seconds, value] pairs.
function track(keys: number[][], t: number, ramp = 0.2) {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [end, b] = keys[i]
    if (t > end) continue
    const [start, a] = keys[i - 1]
    return a + (b - a) * stroke((t - start) / (end - start), ramp)
  }
  return keys[keys.length - 1][1]
}

// The jib is level at both stops, with the shoulder 60° above the deck.
// Only the winch moves during the final approach to each lifting eye.
const headY = arm.y - arm.shoulderLength * Math.sin(60 * rad)
const padLine = op.padY - op.cargoHeight - headY
const deckLine = op.slotY - op.cargoHeight - headY
// Pay out past the bar, then reverse the winch to seat the hook. The case
// stays on its support throughout this stroke. Reverse the path to unhook.
const insertion = 5.5
const seatTime = 0.26
const parkLock = op.duration - 0.32
const cable = [
  [0.32, 24],
  [0.58, 24 + insertion],
  [0.92, 24],
  [2.14, 24],
  [op.capture - seatTime, padLine + insertion],
  [op.capture, padLine],
  [op.capture + 0.18, padLine],
  // Keep reeling in as the jib starts to turn above the lower pad.
  [3.95, 30],
  [5, 52],
  [6.35, 24],
  [op.release - 0.18, deckLine],
  [op.release, deckLine],
  [op.release + seatTime, deckLine + insertion],
  [7.6, 24],
  [9.08, 24],
  [parkLock - seatTime, 24 + insertion],
  [parkLock, 24],
]
const keeper = [
  [0.32, 1], [0.47, 0],
  [op.capture - 0.15, 0], [op.capture, 1],
  [op.release, 1], [op.release + 0.15, 0],
  [parkLock - 0.15, 0], [parkLock, 1],
]
// The open hook tips under the bar, then settles before the gate shuts.
const crookDegrees = [
  [0.42, 0], [0.67, -34], [0.98, 0],
  [op.capture - 0.6, 0], [op.capture - 0.33, -34], [op.capture - 0.1, 0],
  [op.release + 0.1, 0], [op.release + 0.33, -34], [op.release + 0.6, 0],
  [9.02, 0], [9.33, -34], [parkLock - 0.1, 0],
]
const slack = [
  [0.32, 0], [0.58, 1], [0.7, 0],
  [op.capture - 0.33, 0], [op.capture - seatTime, 1], [op.capture, 0],
  [op.release, 0], [op.release + seatTime, 1], [op.release + 0.33, 0],
  [9.3, 0], [parkLock - seatTime, 1], [parkLock, 0],
]
const contact = [
  [op.capture + 0.18, 1], [3.8, 0], [6.15, 0], [op.release - 0.18, 1],
]
const supports = [
  [0, 0],
  [0.7, 1],
  [9.25, 1],
  [op.duration, 0],
]

// The rigid arms and winch retrace their path on unloading. The hook still
// locks before lifting and the load trails the new direction of travel.
export function cranePose(elapsed: number, unloading: boolean) {
  const t = unloading ? op.duration - elapsed : elapsed
  const shoulder = track(arm.shoulderDegrees, t) * rad
  const boom = track(arm.boomDegrees, t) * rad
  const ex = arm.x + arm.shoulderLength * Math.cos(shoulder)
  const ey = arm.y + arm.shoulderLength * Math.sin(shoulder)
  const tx = ex + arm.boomLength * Math.cos(boom)
  const ty = ey + arm.boomLength * Math.sin(boom)
  const cableLength = track(cable, t)
  const direction = unloading ? -1 : 1
  const sway = direction * track(arm.swayDegrees, elapsed, 0.5) * rad
  const hookX = tx - cableLength * Math.sin(sway)
  const hookY = ty + cableLength * Math.cos(sway)
  // The case turns a little later than the rope, about the lifting eye.
  const tilt = direction * track(arm.swayDegrees, elapsed - 0.08, 0.5) * rad * 0.56
  const cargo = t < op.capture
    ? { x: op.padX, y: op.padY - op.cargoHeight, tilt: 0 }
    : t > op.release
      ? { x: op.slotX, y: op.slotY - op.cargoHeight, tilt: 0 }
      : { x: hookX, y: hookY, tilt }
  return {
    t, shoulder, boom, ex, ey, tx, ty, hookX, hookY, cableLength, sway, cargo,
    foot: track(supports, t),
    lock: track(keeper, elapsed),
    crook: track(crookDegrees, elapsed, 0.5) * rad,
    slack: track(slack, elapsed),
    contact: track(contact, t),
  }
}
