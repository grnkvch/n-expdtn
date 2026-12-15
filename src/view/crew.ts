import { box, oval, path, type Ctx } from './paint'
import { ramp, type CrewPose, type Walker } from './crewPose'
import { crewArms, type Arm } from './crewArms'

const ink = '#1c2537'
const coats = {
  engineer: ['#f5af27', '#ffe483', '#a35c23'],
  navigator: ['#4585b7', '#98d5e0', '#284469'],
}

function stroke(c: Ctx, points: number[][], color: string, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(points[0][0], points[0][1])
  for (const [x, y] of points.slice(1)) c.lineTo(x, y)
  c.stroke()
}

function leg(c: Ctx, actor: Walker, near: boolean, hip: number, shift: number) {
  const phase = (actor.stride + (near ? 1 : 0) + 0.5) % 2
  const forward = phase < 1 ? 0.5 - phase : -0.5 * Math.cos((phase - 1) * Math.PI)
  const lift = phase < 1 ? 0 : Math.sin((phase - 1) * Math.PI)
  const blend = actor.moving ? Math.min(1, actor.stride * 2, actor.stridesLeft * 2) : 0
  const sign = near ? -1 : 1
  // Alternate fixed landings. The ascent uses the same keys in reverse.
  const t = actor.tread
  const step = near
    ? ramp(t, 0, 0.8) + 2 * ramp(t, 1.62, 2.38) + ramp(t, 3.2, 4)
    : 2 * ramp(t, 0.62, 1.38) + 2 * ramp(t, 2.62, 3.38)
  const d = step - t
  const x = actor.climbing ? -5 * d + sign * (4 - 2 * actor.balance) : blend * forward * 22 + (1 - blend) * sign * 4
  const crossing = near ? Math.sin(actor.depth * Math.PI) : 0
  const y = actor.climbing ? d * 11 - 3 - 3 * Math.abs(Math.sin(step * Math.PI)) : -3 - lift * 6 * blend - 4 * crossing
  const kneeX = x * 0.63 + shift * 0.37 + 0.6 + lift * 5 * blend + actor.check * 4 + 3 * (actor.balance + crossing)
  const points = [
    [shift + sign * 2, hip],
    [kneeX, (hip + y) * 0.53],
    [x, y],
  ]
  stroke(c, points, ink, 8.2)
  stroke(c, points, near ? '#495264' : '#343c50', 5)
  box(c, x - 3.5, y - 3, 7, 5, ink, 1)
  box(c, x - 3.5, y, 10, 3, ink, 1)
  box(c, x - 2, y - 2, 5, 1.3, '#93919a')
}

function head(c: Ctx, blue: boolean) {
  // The watch cap and open fur hood also appear in the log portraits.
  oval(c, 0, 0, 8.4, 8.4, blue ? '#60453e' : '#f4bd63', ink, 1.8)
  path(c, 'M-4 -5H6V-1L8 1H6V5H2L-3 3Z', '#edaa75', ink, 1)
  if (blue) {
    box(c, -8, -9, 15, 7, '#33618b', 3, ink, 1.4)
    oval(c, -3, -10, 3, 3, '#edf0da', ink, 1)
    box(c, -9, -5, 17, 3, '#a2dee2', 1, ink, 1)
    box(c, -6, -2, 5, 7, '#344265', 2)
    box(c, 4, -1, 2, 2, ink)
    path(c, 'M-6 2L-3 3L-6 13L-10 12Z', '#57352d', ink)
  } else {
    path(c, 'M-11 5V-5L-7 -11H1L7 -7L9 1L5 9H-6Z', '#c4822e', ink, 1.6)
    path(c, 'M-8 -7H-5V-11H1V-9H5V-6H8V-1H6V4H4V8H-2V6H-6V3H-9V-2H-8Z', '#f7dfaa', ink, 1)
    path(c, 'M-3 -6H3L5 -3V-1L8 1H5V4L2 6H-2L-4 3V-2Z', '#efa875', '#946247', 0.8)
    path(c, 'M-4 -2V-6H2L4 -4H-1V-1Z', '#66433c')
    box(c, 2, -2, 2, 2, ink)
    box(c, 2, 3, 3, 1, '#8a4c3a')
    box(c, -7, -6, 2, 4, '#fff0cc')
    box(c, -5, 3, 2, 3, '#c5a475')
  }
  path(c, 'M-6 4L2 5L6 3L5 8H-6Z', ink)
}

function sleeve(c: Ctx, arm: Arm, coat: string, light?: string, bars = 0) {
  stroke(c, [arm.shoulder, arm.elbow, arm.hand], ink, 8.2)
  stroke(c, [arm.shoulder, arm.elbow, arm.hand], coat, 5)
  // The insignia follows the upper sleeve; the cuff follows the forearm.
  c.save()
  c.translate(...arm.shoulder)
  c.rotate(arm.upper)
  if (light) box(c, 1, -2.4, 8, 1.5, light)
  if (bars) {
    box(c, 2, -3.2, 5.5, 6.4, ink)
    for (let i = 0; i < bars; i++) box(c, 2.5 + i * 1.7, -2.6, 1, 5.2, '#fff2cb')
  }
  c.restore()
  c.save()
  c.translate(...arm.hand)
  c.rotate(arm.lower)
  box(c, -4, -3, 3, 6, '#414354')
  box(c, -1.5, -3, 5, 6, ink, 1)
  c.restore()
}

// The walking and climbing cycles are authored in local coordinates.
// Arms blend into the ground signal, pendant, latch check and map gestures.
function walker(c: Ctx, a: Walker, crew: CrewPose, time: number, blue: boolean) {
  if (!a.outside) return
  const [coat, light, trim] = coats[blue ? 'navigator' : 'engineer']
  const q = crew.t
  const discuss = a.discuss
  const arms = crewArms(a, crew, blue)
  const { point, tea, swing } = arms
  const climbing = a.climbing
  const bob = a.moving ? Math.abs(swing) * 1.6 : climbing ? Math.sin(a.tread * 2 * Math.PI) * 0.8 : 0
  const hip = -22 + bob + 3 * a.check
  const breath = 0.35 * Math.sin(time * 2.7 + Number(blue)) * (1 - a.grip)
  const lean = arms.lean + a.check * 0.48 + a.verify * 0.24 + a.balance * 0.22 + (a.moving ? 0.09 : 0)
  c.save()
  c.translate(a.x, a.y)
  if (a.recess > 0 || behindLeaf(a, crew)) {
    c.beginPath()
    c.rect(-15, -62, 30, 62)
    c.clip()
    c.translate(30 * a.recess, 0)
  }
  if (a.tread === 4) {
    oval(c, -6, 0, 21, 3.8, '#4e67925c')
    oval(c, -1, 0, 12, 2, '#23304765')
  }
  c.scale(a.facing, 1)
  c.lineJoin = c.lineCap = 'round'
  leg(c, a, false, hip, arms.shift)
  leg(c, a, true, hip, arms.shift)
  c.translate(arms.shift, hip + breath)
  c.rotate(lean)
  const fold = a.control + discuss
  sleeve(c, arms.far, trim)
  if (!blue) {
    box(c, -12, -15, 6, 16, '#754327', 1, ink, 1.4)
    box(c, -11, -13, 4, 2, '#e5a749')
  }
  path(c, 'M-9 3L-8 -13L-5 -19L4 -20L8 -14L10 3Z', coat, ink, 1.6)
  path(c, 'M-8 -14L-4 -17L-3 1H-8Z', trim)
  box(c, 5, -15, 1.5, 16, trim)
  box(c, -9, -4, 18, 2.5, '#ece8c9')
  box(c, -8, 0, 17, 2, trim)
  path(c, 'M-10 -16L-13 -21L-9 -26L0 -23L6 -18L5 -14Z', trim, ink, 1.4)
  c.save()
  c.translate(0.7, -23.5 + breath)
  c.rotate(
    0.22 * fold +
      0.16 * point -
      0.16 * tea -
      0.19 * a.signal +
      discuss * 0.12 * Math.sin(q * 3.1 + (blue ? 1 : 0)),
  )
  head(c, blue)
  c.restore()
  path(c, 'M-8 -19L7 -17L6 -13L-7 -15Z', blue ? '#e06b38' : '#4a4652', ink, 0.8)
  if (a.control > 0.2) {
    box(c, 10, -13, 10, 7, '#4b5360', 1, ink, 1.6)
    box(c, 12, -13, 5, 2, '#b3e3da')
    box(c, 17, -13, 2, 2, '#ee6d35')
  }
  if (a.map > 0) {
    c.save()
    c.translate(9, -16)
    c.scale(a.map * 1.14, a.map * 1.24)
    path(c, 'M0 -5L8 -3L16 -6L24 -4V7L16 5L8 8L0 6Z', '#ffe4aa', ink, 1.4)
    path(c, 'M8 -3V8M16 -6V5', null, '#b98e64')
    path(c, 'M2 3L10 0L15 2L21 -2', null, '#ab5938', 1.5)
    c.restore()
  }
  sleeve(c, arms.near, coat, light, blue ? 3 : 2)
  if (tea > 0.08) {
    const [handX, handY] = arms.near.hand
    box(c, handX - 2, handY - 5, 6, 6, '#dde4d8', 1, ink)
    box(c, handX - 2, handY - 5, 6, 1.6, '#ad4e2e')
    path(c, 'M' + handX + ' ' + (handY - 7) + 'q-4 -4 0 -7t-1 -6', null, '#ffffffaa', 1.4)
  }
  c.restore()
}

// The inside face of the leaf comes into view as it passes edge-on.
function behindLeaf(a: Walker, crew: CrewPose) {
  return a.depth > 0.5 && crew.doorAngle < Math.PI / 2
}

export function drawCrew(c: Ctx, crew: CrewPose, time: number, behindDoor: boolean) {
  if (!crew.stopped) return
  if (crew.navigator && behindLeaf(crew.navigator, crew) === behindDoor) walker(c, crew.navigator, crew, time, true)
  if (behindLeaf(crew.engineer, crew) === behindDoor) walker(c, crew.engineer, crew, time, false)
}
