import op from '../../content/operation.json' with { type: 'json' }
import type { Expedition } from '../core/game.ts'
import { ramp } from '../core/curves.ts'
export { ramp }

export const hatchX = -44
const foot = hatchX - 20
const work = -202
const chart = -141
const meeting = -186
const liftEnd = op.prepare + op.duration

// The first person opens the door, the last pulls it shut. At the depot
// the engineer keeps hold of the handle all the way across the threshold.
function threshold(t: number, navigator: boolean, post: boolean, boarding: boolean) {
  const opens = !post || navigator === boarding
  const closes = !post || navigator !== boarding
  // Start reaching only after arriving on the landing. The two-person
  // sequence leaves room for the first walker to clear the steps.
  const returnAt = navigator ? 3.15 : post ? 5.52 : 5
  const ready = boarding ? returnAt : navigator ? 2.39 : 0.06
  const reach = 0.18
  const swing = 0.52
  const hold = ready + reach
  const cross = hold + (opens ? swing : 0)
  const through = cross + 0.25
  const clear = through + (closes ? swing + reach : 0)
  const grip = ramp(t, ready, hold) - ramp(t, clear - reach, clear)
  const push = opens ? ramp(t, hold, cross) : 0
  const pull = closes ? ramp(t, through, through + swing) : 0
  const passage = ramp(t, cross, through)
  const depth = boarding ? passage : 1 - passage
  const recess = boarding
    ? ramp(t, closes ? clear - 0.06 : clear, closes ? op.boarding : clear + 0.22)
    : 1 - ramp(t, opens ? 0 : ready - 0.3, opens ? 0.18 : ready)
  return { ready, clear, grip, doorTravel: push - pull, depth, recess }
}

// Stop coordinates are relative to the centre of the hab. One step index
// drives both the boots and the walk cycle, including on the four treads.
function person(t: number, navigator: boolean, post: boolean, boarding: boolean) {
  const { ready, clear, ...door } = threshold(t, navigator, post, boarding)
  const climb = post ? 1.4 : 1.55
  const stairs = boarding ? ready - climb : clear
  const land = stairs + climb
  const target = navigator ? chart : work
  const arrive = navigator ? 6.25 : 5.55
  const waiting = navigator ? chart : post ? meeting : work
  const leave = navigator ? 0.46 : post ? 1.2 : 0.85
  const step = (4 * (boarding ? land - t : t - stairs)) / climb
  const tread = Math.min(4, Math.max(0, step))
  const walking = boarding ? (t - leave) / (stairs - leave) : (t - land) / (arrive - land)
  const u = Math.min(1, Math.max(0, walking))
  const strides = navigator ? 4 : 6
  const stride = u * strides
  const gather = post && !navigator ? ramp(t, liftEnd - 1.6, liftEnd - 0.55) : 0
  const x = boarding ? waiting + (foot - waiting) * u : foot + (target - foot) * u + (meeting - work) * gather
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
    ...door,
    outside: door.recess < 1,
    facing: tread < 4 ? 1 : facing,
    tread,
    balance: ramp(tread, 0, 0.4) * (1 - ramp(tread, 3.6, 4)),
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
  const engineer = person(t, false, post, boarding)
  const navigator = post ? person(t, true, post, boarding) : null
  const door = engineer.doorTravel + (navigator?.doorTravel ?? 0)
  return {
    t,
    door,
    doorAngle: door * Math.PI * 0.6,
    handle: ramp(Math.max(engineer.grip, navigator?.grip ?? 0), 0.75, 1),
    boarding,
    stopped,
    post,
    engineer,
    navigator,
  }
}
export type CrewPose = ReturnType<typeof crewPose>
