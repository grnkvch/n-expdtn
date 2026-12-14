import type { Expedition } from '../core/game'
import { box, gradient, halo, oval, path, type Ctx } from './paint'
import { hatchX, ramp, type CrewPose } from './crewPose'

const ink = '#29283a'
const shadow = '#543b3d'

function pulse(t: number, start: number, end: number) {
  return ramp(t, start, start + 0.8) - ramp(t, end - 0.8, end)
}

export function driver(c: Ctx, s: Expedition, crew: CrewPose) {
  const t = s.time
  const glance = crew.stopped
    ? pulse(crew.t, 0.2, 4.8)
    : s.phase === 'bypass'
      ? pulse(s.elapsed, 0.3, 3.3)
      : pulse(t % 24, 10, 12.6)
  const sip = crew.stopped && !crew.post && !crew.boarding ? pulse(crew.t, 9, 13) : 0
  c.save()
  c.clip(new Path2D('M40 -113H61L73 -82L40 -87Z'))
  path(c, 'M41 -98H46L50 -86H42Z', shadow)
  path(c, 'M44 -84V-95L50 -99H56L61 -90L70 -88V-82Z', '#9a4c30', shadow, 1.3)
  path(c, 'M66 -85L70 -94', null, shadow, 2)
  c.save()
  c.translate(52 - 2 * glance, -101 + 0.5 * Math.sin(t * 1.6) + 0.6 * glance)
  c.scale(glance > 0.5 ? -1 : 1, 1)
  path(c, 'M-4 3V-5H4V-2L6 0H4V3L1 5Z', '#b96c40', shadow, 1)
  path(c, 'M-5 0V-6L-2 -9H3L5 -6V-4H7V-3H0V0L-1 1L4 2V4L0 6Z', shadow)
  box(c, -4, -6, 9, 1.4, '#df843f')
  c.restore()
  path(c, 'M48 -94L54 -89L65 -91', null, shadow, 4)
  box(c, 49, -94, 2, 4, '#efaf62')
  if (sip > 0) {
    c.save()
    c.translate(59, -84 - 14 * sip)
    box(c, -2, -4, 6, 6, '#744331', 1)
    box(c, -2, -4, 6, 1.6, '#ffdea2')
    oval(c, 0, 2, 3, 2, shadow)
    c.restore()
  }
  path(c, 'M43 -113H46L55 -82H52Z', '#ffeebe29')
  c.restore()
}

function passenger(c: Ctx, blue: boolean, x: number, face: number, t: number, reading: number) {
  c.save()
  c.translate(x, -81 + Math.sin(t * 1.9) * 0.55)
  c.scale(face, 1)
  c.rotate(0.23 * reading)
  const jacket = blue ? '#465678' : '#d18a32'
  path(c, 'M-11 13L-9 4L-4 1H3L8 4L10 15Z', jacket, shadow, 1.4)
  path(c, 'M-5 1V-6L-2 -8H4L5 -4L7 -1H5V2L1 3V5Z', '#9c5e40', shadow)
  if (blue) {
    box(c, -6, -10, 11, 8, '#3f4056', 3)
    box(c, -7, -7, 13, 3, '#68607a', 1)
    box(c, -5, -4, 4, 8, '#433644', 1)
    box(c, 3, -4, 3, 2, shadow)
  } else {
    box(c, -6, -9, 11, 8, '#6b4440', 3)
    box(c, -6, -7, 12, 3, '#f1aa38')
    box(c, 0, -6, 6, 3, '#433444', 1)
    box(c, -5, -3, 3, 5, '#4e3738', 1)
  }
  path(c, 'M-6 7L0 11L9 6', null, shadow, 3)
  if (blue && reading > 0.1) {
    path(c, 'M7 12L9 6L17 4L14 12Z', '#ffd588', shadow, 1)
    box(c, 11, 7, 3, 1, '#ae7352')
  }
  c.restore()
}

// Behind glass, in car coordinates. Walking between panes hides each person
// behind the wall and door jamb, even during braking and the first departure.
export function cabin(c: Ctx, s: Expedition, crew: CrewPose) {
  const t = s.time
  const shift = (t + 4) % 42
  const toRear = ramp(shift, 9, 13) - ramp(shift, 30, 34)
  const desk = ramp(shift, 15, 18) - ramp(shift, 25, 28)
  const approach = s.phase === 'brake' ? ramp(s.elapsed, 0, 3.8) : Number(crew.stopped)
  const seated = s.previous?.complete ? ramp(s.ride, 0, 3.5) : 1
  const engineerX = hatchX + (46 - 139 * toRear) * (1 - approach) * seated
  const navMoves = (crew.post ? 1 - approach : 1) * (s.previous?.block.kind === 'target' ? seated : 1)
  const navX = hatchX + (147 - 111 * desk) * navMoves
  c.save()
  c.beginPath()
  for (const [x, y, w, h] of [
    [-151, -95, 28, 23],
    [-22, -94, 48, 24],
    [73, -94, 57, 24],
  ]) {
    c.rect(x + 2, y + 2, w - 4, h - 4)
  }
  c.clip()
  c.globalAlpha = 0.89
  if (!crew.engineer.outside)
    passenger(c, false, engineerX, shift > 26 && shift < 36 ? 1 : -1, t, pulse(shift, 2, 7))
  if (!crew.navigator?.outside)
    passenger(c, true, navX, shift > 25 ? 1 : -1, t + 3, pulse(shift, 2, 8) + pulse(shift, 19, 24))
  path(c, 'M-20 -94H-14L-5 -70H-11ZM94 -94H100L109 -70H103Z', '#fff2c43b')
  c.restore()
}

export function hatch(c: Ctx, crew: CrewPose) {
  const open = crew.door
  c.save()
  c.translate(hatchX, 0)
  box(c, -18, -104, 36, 66, ink, 3)
  if (open > 0) {
    box(c, -15, -101, 30, 61, gradient(c, -101, 61, '#ffbb57', '#824b39', '#322f3b'))
    box(c, -12, -98, 2, 53, '#ffdb8d')
    for (let i = 0; i < 3; i++) box(c, -10, -49 + i * 3, 21, 1, '#b67e55')
    c.globalAlpha = open
    halo(c, 0, -56, 30, '#ff9e332f')
    oval(c, -12, 1, 39, 4.5, '#f9b55545')
    c.globalAlpha = 1
  }
  // Exterior sliding panel rides on a pair of steel rails.
  box(c, -18, -106, 69, 2, '#645f65', 1)
  c.translate(32 * open, 0)
  box(c, -16, -102, 32, 62, gradient(c, -102, 62, '#f8f0db', '#ada6a4'), 1, ink, 1.4)
  box(c, -15, -63, 30, 19, '#cb632e')
  box(c, -10, -94, 20, 20, '#51404a', 3, ink)
  box(c, -7, -92, 15, 15, gradient(c, -92, 15, '#a9623b', '#ffc466'), 2)
  box(c, -12, -71, 8, 2.6, ink, 1)
  box(c, -12, -48, 24, 2, '#f7ac50')
  c.restore()
}

export function ladder(c: Ctx, amount: number) {
  if (amount <= 0) return
  c.save()
  c.translate(hatchX, -39)
  c.save()
  c.scale(amount, amount)
  path(c, 'M-12 -19V-10L-31 31V43', null, ink, 3.8)
  path(c, 'M-12 -19V-10L-31 31V43', null, '#f3a332', 2.2)
  c.restore()
  for (const x of [-10, 10]) {
    c.save()
    c.translate(x, 0)
    c.scale(amount, amount)
    path(c, 'M0 -7V0L-20 44', null, ink, 4)
    path(c, 'M0 -7V0L-20 44', null, '#b1aa9b', 2)
    c.restore()
  }
  for (let i = 0; i <= 4; i++) {
    box(c, -12 - i * 5 * amount, 11 * i * amount, 24, 3, '#5e5e6a', 1, ink, 1.4)
    box(c, -11 - i * 5 * amount, 11 * i * amount, 22, 1.5, i === 4 ? '#f59633' : '#dcd0ac')
  }
  c.restore()
}
