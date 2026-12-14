import op from '../../content/operation.json' with { type: 'json' }
import type { Expedition } from '../core/game.ts'

export const hatchX = -44
const foot = hatchX - 20
const work = -202
const chart = -141
const meeting = -186
const climb = 1.8
const liftEnd = op.prepare + op.duration

export function ramp(t: number, start: number, end: number) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)))
  return u * u * (3 - 2 * u)
}

// Stop coordinates are relative to the centre of the hab. One step index
// drives both the boots and the walk cycle, including on the four treads.
function person(t: number, navigator: boolean, post: boolean, boarding: boolean) {
  const start = navigator ? 2.7 : 0.8
  const stairs = navigator ? 1.85 : 3.8
  const land = start + climb
  const target = navigator ? chart : work
  const arrive = navigator ? 6.25 : 5.55
  const waiting = navigator ? chart : post ? meeting : work
  const leave = navigator ? 0.46 : post ? 1.2 : 0.85
  const outside = boarding ? t < stairs + climb + 0.42 : t >= start - 0.4
  const step = boarding ? 4 * (1 - (t - stairs) / climb) : (4 * (t - start)) / climb
  const tread = Math.min(4, Math.max(0, step))
  const walking = boarding ? (t - leave) / (stairs - leave) : (t - land) / (arrive - land)
  const u = Math.min(1, Math.max(0, walking))
  const strides = navigator ? 4 : 6
  const stride = u * strides
  const gather = post && !navigator ? ramp(t, liftEnd - 1.6, liftEnd - 0.55) : 0
  const x = boarding ? waiting + (foot - waiting) * u : foot + (target - foot) * u + (meeting - work) * gather
  const inDoor = boarding ? ramp(t, stairs + climb, stairs + climb + 0.42) : 1 - ramp(t, start - 0.4, start)
  const turning = gather > 0 && gather < 1
  const moving = turning || (walking > 0 && walking < 1)
  const discuss = post ? (boarding ? 1 - ramp(t, 0, 0.46) : ramp(t, liftEnd - 1.3, liftEnd - 0.2)) : 0
  const facing = boarding
    ? (navigator && t < leave) || (!navigator && !post && t < 0.75)
      ? -1
      : 1
    : !navigator && post && t > liftEnd - 1.65
      ? 1
      : -1
  return {
    outside,
    facing,
    inDoor,
    tread,
    stride: turning ? gather : stride,
    stridesLeft: turning ? 1 - gather : strides - stride,
    discuss,
    x: x + 5 * (4 - tread),
    y: 5 - 11 * (4 - tread),
    moving,
    climbing: step > 0 && step < 4,
    // The operator stays clear of the outrigger, checks the latch and signals.
    check: !navigator && !boarding ? ramp(t, 5.48, 5.78) - ramp(t, 5.82, 6.12) : 0,
    signal: !navigator && !boarding ? ramp(t, 6.08, 6.52) - ramp(t, 6.97, 7.44) : 0,
    control: !navigator && !boarding ? ramp(t, 7.2, 7.8) - ramp(t, 14.4, 15) : 0,
    verify: !navigator && !post ? (boarding ? 1 - ramp(t, 0, 0.7) : ramp(t, 15.2, 16.3)) : 0,
    map: navigator ? (boarding ? 1 - ramp(t, 0, 0.45) : ramp(t, liftEnd - 1.25, liftEnd - 0.35)) : 0,
  }
}
export type Walker = ReturnType<typeof person>

export function crewPose(s: Expedition) {
  const boarding = s.phase === 'result'
  const post = s.current.kind === 'target'
  const stopped = s.phase === 'lift' || s.phase === 'plan' || boarding
  const t = !stopped ? 0 : s.phase === 'plan' ? liftEnd + s.elapsed : s.elapsed
  // Close the heated cabin during the transfer. Reopen for the first person returning.
  const clear = post ? 4.1 : 2.2
  const door = boarding
    ? ramp(t, 0.1, 1.3) - ramp(t, 5.85, op.boarding)
    : ramp(t, 0, 0.81) - ramp(t, clear, clear + 0.88)
  const steps = boarding ? 1 - ramp(t, 5.6, op.boarding) : ramp(t, 0, 1.04)
  return {
    t,
    door,
    steps,
    boarding,
    stopped,
    post,
    engineer: person(t, false, post, boarding),
    navigator: post ? person(t, true, post, boarding) : null,
  }
}
export type CrewPose = ReturnType<typeof crewPose>
