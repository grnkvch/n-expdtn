import { box, halo, oval, path, type Ctx } from './paint'
import { cruise } from '../core/motion'
import { sections, type Sprites } from './vehicles'
import { headlights, lamps } from './headlights'
import { crane } from './operation'
import { motion, type Expedition } from '../core/game'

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

export function train(c: Ctx, art: Sprites, ground: (x: number) => number, tail: number, s: Expedition) {
  const { distance: d, time: t } = s
  const { speed, pitch, braking } = motion(s)
  const rolling = Math.min(1, speed / cruise)
  const idle = Math.max(0, 1 - speed / 40) ** 2
  // A low uneven engine beat, damped through the hitch. Never displace the
  // ground contacts or the crane platform while its outriggers are deployed.
  const beat = t * Math.PI * 4.6 + 0.22 * Math.sin(t * 3)
  const vibration = idle * (0.072 * Math.sin(2 * beat) + 0.034 * Math.sin(beat))
  const cars = sections.map(({ x, w }, index) => {
    const cx = tail + x,
      half = w / 2 - 65,
      y0 = ground(cx - half),
      y1 = ground(cx + half)
    const lean = pitch * (index === 2 ? 0.018 : 0.008)
    const shake = index === 2 ? vibration : index === 1 ? vibration * 0.2 : 0
    const rock = index === 2 ? idle * 0.00024 * Math.sin(beat + 0.8) : 0
    const rear = rolling * ripple(d + x - half)
    const front = rolling * ripple(d + x + half)
    const cy = (y0 + y1) / 2 + Math.abs(lean) * 55 + shake + (rear + front) / 2
    const tilt = (0.4 * (front - rear)) / (2 * half)
    return { cx, cy, angle: Math.atan2(y1 - y0, 2 * half) + lean + rock + tilt, w }
  })
  for (const { cx, w } of cars) {
    for (let x = cx - w / 2; x <= cx + w / 2; x += 9) oval(c, x, ground(x) + 1, 27, 4, '#4857802b')
  }
  for (let i = 1; i < cars.length; i++) {
    const a = cars[i - 1],
      b = cars[i]
    const x = a.cx + a.w / 2 - 12,
      y = b.cx - b.w / 2 + 12
    const start = a.cy - 30 + (Math.sin(a.angle) * a.w) / 2,
      end = b.cy - 30 - (Math.sin(b.angle) * b.w) / 2
    const link = 'M' + x + ' ' + start + 'L' + y + ' ' + end
    path(c, link, null, '#242435', 11)
    path(c, link, null, '#746e72', 4)
    path(
      c,
      'M' + x + ' ' + start + 'Q' + (x + y) / 2 + ' ' + (Math.max(start, end) + 24) + ' ' + y + ' ' + end,
      null,
      '#282536',
      4,
    )
    oval(c, (x + y) / 2, (start + end) / 2, 6, 7, '#635c66', '#222234', 2)
  }
  for (const [i, { cx, cy, w, angle }] of cars.entries()) {
    c.save()
    if (i === 2) headlights(c, art.lights, ground, cx, cy, angle)
    c.translate(cx, cy)
    c.rotate(angle)
    if (i === 2) {
      if (idle > 0) exhaust(c, t, idle)
      halo(c, 35, -135, 25, '#ff9d34' + (Math.sin(t * 5) > 0 ? '72' : '22'))
    }
    c.drawImage(art.bodies[i], -220, -184, 440, 204)
    if (i === 2) lamps(c)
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
    for (const side of [-1, 1])
      for (const axle of [-1, 1]) {
        const x = cx + side * (w / 2 - 65) + axle * 22.5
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
}
