import op from '../../content/operation.json' with { type: 'json' }
import type { Expedition } from '../core/game'
import { box, halo, oval, path, type Ctx } from './paint'

const ink = '#272938'
function beacon(c: Ctx, x: number, y: number, on = false) {
  c.save()
  c.translate(x, y)
  box(c, -29, -34, 58, 33, '#d7672a', 3, ink, 2)
  box(c, -30, -36, 60, 7, '#ffae54', 1, ink, 2)
  box(c, -27, -25, 54, 10, '#f5e6c9')
  box(c, -31, -6, 62, 6, ink)
  for (const k of [-22, 18]) box(c, k, -35, 4, 30, '#454151')
  for (let i = 0; i < 3; i++) box(c, -11, -13 + 3 * i, 22, 1.7, ink)
  path(c, 'M-6 -36V-42H6V-36', null, ink, 3)
  if (on) {
    box(c, -2, -84, 4, 48, ink)
    for (let i = 0; i < 3; i++) box(c, -14 + i * 3, -56 - i * 10, 28 - i * 6, 2, ink)
    oval(c, 0, -84, 5, 5, '#fff2a5')
    halo(c, 0, -84, 41, '#ffab42e0')
  }
  c.restore()
}
function post(c: Ctx, lit: boolean) {
  path(c, 'M-66 -8L-54 -125L-43 -8M-62 -31L-48 -54L-59 -77L-51 -92L-56 -105', null, '#55566b', 3)
  for (let i = 0; i < 4; i++) box(c, -65, -82 - i * 10, 22, 2, '#5e5d69')
  path(c, 'M-56 -112l-37 7l9 4l-7 7l35 -9Z', '#d55930')
  box(c, -97, -51, 56, 44, '#a45640', 1, ink, 2)
  path(c, 'M-106 -50L-95 -61H-42L-33 -50Z', '#e3e6ed', ink, 2)
  box(c, -89, -42, 24, 17, lit ? '#ffcc72' : '#607086', 1, ink, 3)
  box(c, -78, -42, 2, 17, ink)
  if (lit) halo(c, -79, -34, 43, '#ffaf3859')
}
export function site(c: Ctx, source: boolean, complete: boolean, active: boolean, x: number, y: number) {
  if (x > c.canvas.width + 160 || x < -120) return
  const lit = complete && !source
  c.save()
  c.translate(x, y)
  oval(c, -22, 0, 96, 6, '#52608066')
  if (!source) post(c, lit)
  else {
    box(c, -57, -65, 4, 63, ink)
    path(c, 'M-54 -65L-86 -59L-54 -51Z', '#e36028')
    box(c, -78, -27, 31, 22, '#777584', 1, ink, 2)
  }
  box(c, -42, -8, 84, 8, '#736f76', 1, ink, 2)
  box(c, -45, -10, 90, 3, '#c4c1bb')
  if ((source && !complete && !active) || lit) beacon(c, 0, op.padY, lit)
  c.restore()
}

// Columns: time, elbow x/y, tip x/y, hook y, support extension.
// The return movement is the same authored clip in reverse.
function pose(t: number) {
  const i = Math.min(op.keys.length - 2, Math.floor(t))
  const a = op.keys[i],
    b = op.keys[i + 1]
  const f = t - i,
    k = f * f * (3 - 2 * f)
  return a.map((v, j) => v + (b[j] - v) * k)
}
function arm(c: Ctx, x: number, y: number, u: number, v: number, width: number) {
  const line = 'M' + x + ' ' + y + 'L' + u + ' ' + v
  path(c, line, null, ink, width + 4)
  path(c, line, null, '#bf5b28', width)
  path(c, line, null, '#efa045', width * 0.55)
}
export function crane(c: Ctx, s: Expedition) {
  const active = s.phase === 'lift'
  const time = active ? (s.loaded ? op.duration - s.elapsed : s.elapsed) : 0
  const [, ex, ey, tx, ty, hy, foot] = pose(time)
  for (const x of op.supportsX) {
    box(c, x - 4, -39, 8, 17 + foot * 20, '#b8b6b4', 1, ink, 2)
    box(c, x - 6, -45, 12, 20, '#b45a2b', 2, ink, 2)
    box(c, x - 10, -25 + foot * 20, 20, 5, '#343343', 1, ink, 2)
  }
  if (active) {
    if (time < op.capture) beacon(c, op.padX, op.padY)
    else if (time < op.release) beacon(c, tx, hy + op.cargoHeight)
    else beacon(c, op.slotX, op.slotY)
  } else if (s.loaded) beacon(c, op.slotX, op.slotY)
  c.save()
  c.lineCap = 'round'
  path(c, 'M-80 -72Q-140 -99 ' + ex + ' ' + ey, null, ink, 4)
  arm(c, -76, -78, ex, ey, 15)
  arm(c, ex, ey, tx, ty, 10)
  path(
    c,
    'M' + (ex * 0.32 + tx * 0.68) + ' ' + (ey * 0.32 + ty * 0.68) + 'L' + tx + ' ' + ty,
    null,
    '#525263',
    12,
  )
  for (const [x, y] of [
    [ex, ey],
    [-76, -78],
    [tx, ty],
  ])
    oval(c, x, y, 6, 6, '#716163', ink, 2)
  box(c, tx - 1, ty, 2, hy - ty - 7, ink)
  box(c, tx - 5, hy - 14, 10, 8, '#42404b', 2, ink)
  path(c, 'M' + tx + ' ' + (hy - 6) + 'v4q7 5 0 7q-6 0 -5 -4', null, ink, 3)
  c.restore()
}
