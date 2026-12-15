import op from '../../content/operation.json' with { type: 'json' }
import type { Expedition } from '../core/game'
import { drawCrane, drawHook } from './crane'
import { cranePose } from './cranePose'
import { box, halo, oval, path, type Ctx } from './paint'

const ink = '#272938'
function contactShadow(c: Ctx, x: number, y: number, weight: number) {
  c.save()
  c.globalAlpha = 0.55 * weight
  oval(c, x, y, 39, 2.8, '#202539')
  c.restore()
}

function liftingEye(c: Ctx, x: number, y: number) {
  c.save()
  c.translate(x, y)
  path(c, 'M-11 13L-8 0H8L11 13', null, ink, 3)
  box(c, -8, -0.8, 16, 1.4, '#cfb99a')
  c.restore()
}

function beacon(c: Ctx, x: number, y: number, on = false) {
  c.save()
  c.translate(x, y)
  // A recessed socket leaves room for the open hook below the crossbar.
  box(c, -29, -29, 58, 28, '#d7672a', 3, ink, 2)
  path(c, 'M-30 -36H-13L-10 -29H10L13 -36H30V-28H-30Z', '#ffae54', ink, 2)
  box(c, -27, -25, 54, 10, '#f5e6c9')
  box(c, -31, -6, 62, 6, ink)
  for (const k of [-22, 18]) box(c, k, -35, 4, 30, '#454151')
  for (let i = 0; i < 3; i++) box(c, -11, -13 + 3 * i, 22, 1.7, ink)
  liftingEye(c, 0, -op.cargoHeight)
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
  if ((source && !complete && !active) || lit) {
    contactShadow(c, 0, op.padY, 1)
    beacon(c, 0, op.padY, lit)
  }
  c.restore()
}

// While the train settles and the crew exits, the depot case belongs to
// the stationary site. Only the crane sequence can move it with the deck.
export function craneActive(s: Expedition) {
  return s.phase === 'lift' && s.elapsed >= op.prepare
}

export function crane(c: Ctx, s: Expedition) {
  const active = craneActive(s)
  const pose = cranePose(active ? s.elapsed - op.prepare : 0, s.loaded)
  const { cargo, foot } = pose
  for (const x of op.supportsX) {
    box(c, x - 4, -39, 8, 17 + foot * 20, '#b8b6b4', 1, ink, 2)
    box(c, x - 6, -45, 12, 20, '#b45a2b', 2, ink, 2)
    box(c, x - 10, -25 + foot * 20, 20, 5, '#343343', 1, ink, 2)
  }
  drawCrane(c, pose)
  drawHook(c, pose, 'far')
  liftingEye(c, 9, -79)
  if (active || s.loaded) {
    if (pose.t < op.duration / 2) contactShadow(c, op.padX, op.padY, pose.contact)
    else contactShadow(c, op.slotX, op.slotY, pose.contact)
    c.save()
    c.translate(cargo.x, cargo.y)
    c.rotate(cargo.tilt)
    beacon(c, 0, op.cargoHeight)
    c.restore()
  }
  drawHook(c, pose, 'near')
}
