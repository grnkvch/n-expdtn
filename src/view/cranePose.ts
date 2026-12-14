import op from '../../content/operation.json' with { type: 'json' }

const arm = op.crane
const rad = Math.PI / 180

// Hydraulic motion ramps up and down over the first and last fifth of a
// stroke. In between, the actuator moves at a steady rate.
function stroke(u: number) {
  const ramp = 0.2
  const d = Math.min(u, 1 - u)
  const travel = (d < ramp ? (d * d) / (2 * ramp) : d - ramp / 2) / (1 - ramp)
  return u < 0.5 ? travel : 1 - travel
}

// Keys are [seconds, value] pairs.
function track(keys: number[][], t: number) {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [end, b] = keys[i]
    if (t > end) continue
    const [start, a] = keys[i - 1]
    return a + (b - a) * stroke((t - start) / (end - start))
  }
  return keys[keys.length - 1][1]
}

// The jib is level at both stops, with the shoulder 60° above the deck.
// Only the winch moves during the final approach to each lifting eye.
const headY = arm.y - arm.shoulderLength * Math.sin(60 * rad)
const cable = [
  [2.28, 24],
  [op.capture, op.padY - op.cargoHeight - headY],
  [3.65, 24],
  [5, 52],
  [6.35, 24],
  [op.release, op.slotY - op.cargoHeight - headY],
  [7.55, 24],
]
const supports = [
  [0, 0],
  [0.7, 1],
  [9.25, 1],
  [op.duration, 0],
]

// Forward rotation of two rigid parts. Unloading runs the same clip backwards.
export function cranePose(elapsed: number, unloading: boolean) {
  const t = unloading ? op.duration - elapsed : elapsed
  const shoulder = track(arm.shoulderDegrees, t) * rad
  const boom = track(arm.boomDegrees, t) * rad
  const ex = arm.x + arm.shoulderLength * Math.cos(shoulder)
  const ey = arm.y + arm.shoulderLength * Math.sin(shoulder)
  const tx = ex + arm.boomLength * Math.cos(boom)
  const ty = ey + arm.boomLength * Math.sin(boom)
  return { t, shoulder, boom, ex, ey, tx, ty, hookY: ty + track(cable, t), foot: track(supports, t) }
}
