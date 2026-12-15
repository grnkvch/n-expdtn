import { box, halo, oval, path, type Ctx } from './paint'
import { itinerary, motion, type Expedition } from '../core/game'
import { cruise } from '../core/motion'
import { gameStop, type Calibration } from '../core/braking'
import { sections, type Sprites } from './vehicles'
import { headlights, lamps } from './headlights'
import { cabin, doorway, driver, hatch, ladder } from './cabin'
import { crewPose } from './crewPose'
import { drawCrew } from './crew'
import { crane } from './operation'
import { couple, drawbarSpec } from './coupling'

const rearBar = drawbarSpec(sections[1], sections[0])
const frontBar = drawbarSpec(sections[1], sections[2])

function drawbar(c: Ctx, bar: ReturnType<typeof couple>['bar']) {
  const { x, y, angle, length, side } = bar
  const ink = '#202333'
  c.save()
  c.translate(x, y)
  c.scale(side, 1)
  c.rotate(angle)
  // Box section with a lit upper flange and a clevis at either end.
  box(c, 0, -6, length, 12, '#525461', 2, ink, 2)
  box(c, 0, -5, length, 2, '#c2b9ae')
  box(c, 0, 2, length, 2, '#363747')
  for (const end of [0, length]) {
    c.save()
    c.translate(end, 0)
    if (end) c.scale(-1, 1)
    path(c, 'M-4 -8H6L10 -5V5L6 8H-4Z', '#676571', ink, 2)
    box(c, 6, -5, 2.5, 10, '#df8b42')
    oval(c, 0, 0, 4.5, 4.5, '#a8a2a0', ink, 1.8)
    oval(c, 0, 0, 2, 2, '#434355')
    c.restore()
  }
  c.restore()
}

// Sample the same fine snow ripples under each axle group, in world pixels.
// The odometer stays continuous across route boundaries and camera resizes.
function ripple(x: number) {
  return (
    0.23 * Math.sin(0.153 * x + 0.9 * Math.sin(0.028 * x)) +
    0.15 * Math.sin(0.259 * x + 0.6 * Math.sin(0.011 * x)) +
    0.105 * Math.sin(0.349 * x)
  )
}

// Short pulses of condensation dissipate in the crosswind at idle.
function exhaust(c: Ctx, time: number, idle: number) {
  c.save()
  c.translate(-117, -123)
  for (let i = 0; i < 10; i++) {
    const age = (time * 0.46 + i / 10) % 1
    const drift = age * (3 * Math.sin(i * 5 + time * 3) - 78 * age)
    const rise = -age * (51 + 4 * Math.cos(i * 17))
    c.globalAlpha = idle * (1 - age) ** 2
    halo(c, drift, rise, 6 + age * 29, '#fffbf6a8')
  }
  c.restore()
}

export function trainPose(
  ground: (x: number) => number,
  tail: number,
  s: Expedition,
) {
  const movement = motion(s)
  const onPad = s.phase === 'lift' || (s.phase === 'brake' && s.ride >= itinerary(s).brake)
  return layoutTrain(ground, tail, s, gameStop, movement, () => movement.pitch, onPad)
}

// Draw a given motion and body pose without advancing the expedition.
export function layoutTrain(
  ground: (x: number) => number,
  tail: number,
  s: Expedition,
  tuning: Pick<Calibration, 'engineVibration' | 'roadVibration' | 'heave'>,
  { speed, braking, vibration = 1 }: Pick<ReturnType<typeof motion>, 'speed' | 'braking'> & { vibration?: number },
  pitch: (index: number) => number,
  fixedAxles = false,
) {
  const d = s.distance
  const stopping = s.phase === 'brake' || s.phase === 'lift'
  const rolling = Math.min(1, speed / cruise)
  const idle = Math.max(0, 1 - speed / 40) ** 2
  const shake = tuning.engineVibration ? idle * vibration : 0
  const roughness = tuning.roadVibration ? rolling * vibration : 0
  const [platform, habitat, tractor] = sections.map(({ x, w }, index) => {
    const cx = tail + x,
      half = w / 2 - 65,
      y0 = ground(cx - half),
      y1 = ground(cx + half)
    const nod = pitch(index)
    const lean = nod * (index === 2 ? 0.018 : 0.008)
    const rear = roughness * ripple(d + x - half)
    const front = roughness * ripple(d + x + half)
    // Let the body rise with the rebound. Tyres stay on the road profile.
    const heave = stopping ? lean * tuning.heave : Math.abs(lean)
    const cy = (y0 + y1) / 2 + heave * 55 + (rear + front) / 2
    const tilt = (0.4 * (front - rear)) / (2 * half)
    return { cx, cy, angle: Math.atan2(y1 - y0, 2 * half) + lean + tilt, w }
  })
  const rearHitch = couple(habitat, platform, rearBar)
  const frontHitch = couple(habitat, tractor, frontBar)
  const cars = [rearHitch.frame, habitat, frontHitch.frame]
  // On the flat approach, fade out hitch travel at the axles with speed.
  // Once stopped, only the bodies rebound. The tyres and track stay put.
  const axles = cars.map(({ cx, w }, i) => {
    const half = w / 2 - 65
    const centre = tail + sections[i].x
    const x = fixedAxles ? centre : stopping ? cx + (centre - cx) * (1 - rolling) : cx
    return [x - half - 22.5, x - half + 22.5, x + half - 22.5, x + half + 22.5]
  })
  const trackEnd = axles[2][3]
  return { cars, axles, trackEnd, rearBar: rearHitch.bar, frontBar: frontHitch.bar, rolling, idle, shake, braking }
}

// Engine vibration belongs to the bodies, never the wheel contacts or hitches.
export function bodyPose(pose: ReturnType<typeof trainPose>, i: number, time: number) {
  const { cx, cy, angle } = pose.cars[i]
  if (!pose.shake || i === 0) return { cx, cy, angle }
  const beat = time * Math.PI * 4.6 + 0.22 * Math.sin(time * 3)
  const vibration = pose.shake * (0.072 * Math.sin(2 * beat) + 0.034 * Math.sin(beat))
  return {
    cx,
    cy: cy + (i === 2 ? vibration : vibration * 0.2),
    angle: angle + (i === 2 ? pose.shake * 0.00024 * Math.sin(beat + 0.8) : 0),
  }
}

export function train(
  c: Ctx,
  art: Sprites,
  ground: (x: number) => number,
  pose: ReturnType<typeof trainPose>,
  s: Expedition,
) {
  const { distance: d, time: t } = s
  const crew = crewPose(s)
  const { cars, axles, rolling, idle, braking } = pose
  for (const { cx, w } of cars) {
    for (let x = cx - w / 2; x <= cx + w / 2; x += 9) oval(c, x, ground(x) + 1, 27, 4, '#4857802b')
  }
  for (const i of cars.keys()) {
    const { cx, cy, angle } = bodyPose(pose, i, t)
    c.save()
    if (i === 2) headlights(c, art.lights, ground, cx, cy, angle)
    c.translate(cx, cy)
    c.rotate(angle)
    if (i === 2) {
      if (idle > 0) exhaust(c, t, idle)
      halo(c, 35, -135, 25, '#ff9d34' + (Math.sin(t * 5) > 0 ? '72' : '22'))
    }
    c.drawImage(art.bodies[i], -220, -184, 440, 204)
    if (i === 2) {
      driver(c, s, crew)
      lamps(c)
    }
    if (i === 0) crane(c, s)
    if (braking > 0) {
      const { x, y } = sections[i].rear
      c.save()
      c.globalAlpha = braking
      halo(c, x, y, 23, '#ff3217e0')
      halo(c, x, y, 12, '#ff4614fa')
      box(c, x - 3, y - 5, 6, 10, '#ff7445', 2)
      box(c, x - 2, y - 4, 4, 7, '#ffdbc1', 1)
      c.restore()
    }
    if (i === 1) {
      cabin(c, s, crew)
      doorway(c, crew.door)
      drawCrew(c, crew, t, true)
      hatch(c, crew)
      if (s.gear === 'radio') {
        box(c, -124, -166, 2, 40, '#292b3a')
        for (let j = 0; j < 3; j++) box(c, -137 + j * 3, -139 - j * 10, 28 - j * 6, 2, '#353344')
        oval(c, -123, -166, 2, 2, '#ffd388')
      } else {
        path(c, 'M-130 -126L-120 -143L-113 -126Z', '#666977', '#292938', 2)
        path(c, 'M-140 -164Q-146 -130 -100 -136Z', '#e1dbcf', '#343347', 2)
        path(c, 'M-124 -148L-107 -163', null, '#343347', 3)
        oval(c, -106, -163, 4, 4, '#ee8630', '#343347')
      }
    }
    c.restore()
    for (const x of axles[i]) {
      c.save()
      c.translate(x, ground(x) - 20)
      c.rotate(d / 20.5)
      c.drawImage(art.tyre, -23, -23, 46, 46)
      c.restore()
      for (let j = 0; rolling > 0 && j < 5; j++) {
        const u = (j * 0.2 + d / 71) % 1,
          px = x - 10 - u * 47
        oval(
          c,
          px,
          ground(px) - 2 - rolling * 4 * Math.sin(j * 51 + u * 3),
          rolling * (2 + u * 6),
          rolling * 2,
          '#e9ecf270',
        )
      }
    }
  }
  drawbar(c, pose.rearBar)
  drawbar(c, pose.frontBar)
  c.save()
  c.translate(cars[1].cx, cars[1].cy)
  c.rotate(cars[1].angle)
  ladder(c)
  drawCrew(c, crew, t, false)
  c.restore()
}
