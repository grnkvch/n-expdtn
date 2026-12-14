import { box, oval, path, type Ctx } from './paint'
import { ramp, type CrewPose, type Walker } from './crewPose'
import { ladder } from './cabin'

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

function leg(c: Ctx, actor: Walker, near: boolean, hip: number) {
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
  const x = actor.climbing ? -5 * d + sign * 2 : blend * forward * 22 + (1 - blend) * sign * 4
  const y = actor.climbing ? d * 11 - 3 - 3 * Math.abs(Math.sin(step * Math.PI)) : -3 - lift * 6 * blend
  const kneeX = x * 0.63 + 0.6 + lift * 5 * blend + actor.check * 4 + (actor.climbing ? 3 : 0)
  const points = [
    [sign * 2, hip],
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
  // The goggles, watch cap and fur rim are also visible in the log portraits.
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
    path(c, 'M-8 -3L-7 -8L-4 -10H3L7 -7V-4H9V-2H-8Z', '#ffc237', ink, 1.6)
    box(c, -5, -7, 8, 2, '#ffec99', 1)
    box(c, -7, -3, 15, 4, ink, 1)
    box(c, 2, -2.5, 5, 2.4, '#87d2e0', 0.7)
    box(c, -7, -4, 4, 8, '#41495b', 1.5, ink)
  }
  path(c, 'M-6 4L2 5L6 3L5 8H-6Z', ink)
}

// The walking and climbing cycles are authored in local coordinates.
// Arms blend into the ground signal, pendant, latch check and map gestures.
function walker(c: Ctx, a: Walker, crew: CrewPose, time: number, blue: boolean) {
  if (!a.outside) return
  const [coat, light, trim] = coats[blue ? 'navigator' : 'engineer']
  const q = crew.t
  const discuss = a.discuss
  const point =
    discuss * (blue ? ramp(q, 16.25, 17) - ramp(q, 18.3, 18.94) : ramp(q, 19, 19.7) - ramp(q, 21.25, 22))
  const tea = blue && !crew.boarding ? ramp(q, 8.2, 9.1) - ramp(q, 12, 12.9) : 0
  const swing = a.moving ? -Math.sin(a.stride * Math.PI) : 0
  const climbing = a.climbing
  const bob = a.moving ? Math.abs(swing) * 1.6 : climbing ? Math.sin(a.tread * 2 * Math.PI) * 0.8 : 0
  const hip = -22 + bob + 3 * a.check
  const breath = 0.35 * Math.sin(time * 2.7 + Number(blue))
  const lean = a.inDoor * 0.3 + a.check * 0.48 + a.verify * 0.24 + (climbing ? 0.22 : a.moving ? 0.09 : 0)
  c.save()
  c.translate(a.x, a.y)
  if (a.inDoor > 0) {
    c.beginPath()
    c.rect(-14, -60, 28, 62)
    c.clip()
    c.translate(25 * a.inDoor, 0)
    c.globalAlpha = 1 - a.inDoor * 0.6
  }
  if (a.tread === 4) {
    oval(c, -6, 0, 21, 3.8, '#4e67925c')
    oval(c, -1, 0, 12, 2, '#23304765')
  }
  c.scale(climbing ? 1 : a.facing, 1)
  c.lineJoin = c.lineCap = 'round'
  leg(c, a, false, hip)
  leg(c, a, true, hip)
  c.translate(0, hip + breath)
  c.rotate(lean)
  // Manually keyed mitten positions relative to the coat.
  const fold = a.control + discuss
  const handX = 5 + 7 * swing + 11 * a.signal + 10 * fold + 13 * a.verify + 8 * a.check + 6 * tea + 6 * point
  const handY =
    1 - 3 * Math.abs(swing) - 31 * a.signal - 9 * fold - 23 * a.verify + 6 * a.check - 22 * tea - 9 * point
  const hand = climbing ? [12, -18 + 3 * Math.sin(a.tread * Math.PI)] : [handX, handY]
  const far = climbing
    ? [10, -16 - 3 * Math.sin(a.tread * Math.PI)]
    : [7 - 7 * swing + 6 * fold, 1 - 12 * fold]
  stroke(c, [[3, -14], [6 - 4 * swing, -6], far], ink, 7)
  stroke(c, [[3, -14], [6 - 4 * swing, -6], far], trim, 4.5)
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
  const elbow = climbing
    ? [3, -6]
    : [swing * 4 + 9 * a.signal + 3 * fold, -5 - 16 * a.signal - 5 * tea - 6 * a.verify]
  const arm = [[-4, -13], elbow, hand]
  stroke(c, arm, ink, 8.2)
  stroke(c, arm, coat, 5)
  stroke(
    c,
    [
      [-5, -14],
      [elbow[0] - 1, elbow[1]],
    ],
    light,
    1.8,
  )
  // Dark arm band and two or three white bars distinguish the two coats.
  box(c, -7, -14, 7, blue ? 7 : 5, ink, 1)
  for (let i = 0; i < (blue ? 3 : 2); i++) box(c, -6, -13 + 2 * i, 5, 1.2, '#fff2cb')
  oval(c, hand[0], hand[1], 3.7, 3.5, ink)
  if (tea > 0.08) {
    box(c, handX - 2, handY - 5, 6, 6, '#dde4d8', 1, ink)
    box(c, handX - 2, handY - 5, 6, 1.6, '#ad4e2e')
    path(c, 'M' + handX + ' ' + (handY - 7) + 'q-4 -4 0 -7t-1 -6', null, '#ffffffaa', 1.4)
  }
  c.restore()
}

export function onSnow(c: Ctx, crew: CrewPose, time: number) {
  if (!crew.stopped) return
  ladder(c, crew.steps)
  if (crew.navigator) walker(c, crew.navigator, crew, time, true)
  walker(c, crew.engineer, crew, time, false)
}
