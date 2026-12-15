import op from '../../content/operation.json' with { type: 'json' }
import { box, oval, path, type Ctx } from './paint'
import type { cranePose } from './cranePose'

type Pose = ReturnType<typeof cranePose>
const arm = op.crane
const ink = '#232535'
const steel = '#565563'
const enamel = '#d8732d'

function pivot(c: Ctx, x: number, y: number, radius: number) {
  oval(c, x, y, radius, radius, steel, ink, 2)
  oval(c, x, y, radius * 0.63, radius * 0.63, '#b6aba0', ink, 1.4)
  oval(c, x, y, radius * 0.32, radius * 0.32, '#4b4650')
}

// Open triangular bays. Paint the braces under the two continuous chords
// so the outline stays legible when the whole train is scaled down.
function lattice(c: Ctx, top: string, bottom: string, braces: string) {
  path(c, braces, null, ink, 4.5)
  path(c, braces, null, '#eb8d39', 2)
  path(c, top + bottom, null, ink, 6.5)
  path(c, top, null, enamel, 3.8)
  path(c, bottom, null, '#b75b2b', 3.8)
  c.save()
  c.translate(0, -1)
  path(c, top, null, '#ffca76', 1.3)
  path(c, bottom, null, '#f59541', 1.2)
  c.restore()
}

function shoulder(c: Ctx, angle: number) {
  c.save()
  c.translate(arm.x, arm.y)
  c.rotate(angle)
  // Two oil lines on the back of the casting.
  path(c, 'M1 -4C14 -28 42 -26 58 -6M7 -4C19 -21 38 -22 55 -5', null, ink, 3)
  lattice(c, 'M5 -11L56 -9', 'M5 11L56 9', 'M10 11L24 -10L38 10L52 -9')
  path(c, 'M-7 -8L5 -13H12L10 0L13 13H4L-7 8Z', enamel, ink, 2)
  path(c, 'M50 -11L63 -10L67 6L53 11L49 9L54 0Z', enamel, ink, 2)
  path(c, 'M37 9L43 1L49 9Z', steel, ink, 1.5)
  c.restore()

  // The sleeve stays the same length as the polished rod slides into it.
  const dx = 43 * Math.cos(angle) - 8 * Math.sin(angle) - 25
  const dy = 43 * Math.sin(angle) + 8 * Math.cos(angle) - 10
  const length = Math.hypot(dx, dy)
  c.save()
  c.translate(arm.x + 25, arm.y + 10)
  c.rotate(Math.atan2(dy, dx))
  box(c, length - 36, -3, 36, 6, '#d6d6d2', 1, ink, 1.8)
  box(c, length - 36, 0, 36, 2, '#86828b')
  box(c, -2, -6, 36, 12, steel, 2, ink, 2)
  box(c, 3, -4, 25, 2, '#a39993')
  box(c, 28, -6, 5, 12, '#e58a3d', 1, ink, 1.5)
  pivot(c, 0, 0, 4)
  pivot(c, length, 0, 4)
  c.restore()
}

function jib(c: Ctx, pose: Pose) {
  c.save()
  c.translate(pose.ex, pose.ey)
  c.rotate(pose.boom)
  lattice(c, 'M6 -11L106 -7', 'M6 11L106 7', 'M10 11L26 -10L42 9.5L58 -9L74 8L90 -8L105 7')
  path(c, 'M-4 -9L11 -13L16 -11L11 0L16 11L7 13L-5 8Z', enamel, ink, 2)
  // The winch line runs outside the lattice, over the end sheave.
  path(c, 'M5 -9L20 -16L96 -12L119 -7', null, ink, 2)
  path(c, 'M99 -9H110L122 -5V5L111 9H99L103 0Z', steel, ink, 2)
  for (const x of [104, 109]) path(c, 'M' + x + ' -6l-3 12h3l3 -12Z', '#ffac4a')
  c.restore()
  pivot(c, pose.ex, pose.ey, 11)
  pivot(c, pose.tx, pose.ty, 7)
  c.save()
  c.translate(pose.tx, pose.ty)
  c.rotate(pose.cableLength / 7)
  for (const x of [-3.3, 3.3]) oval(c, x, 0, 1, 1, ink)
  c.restore()
}

export function drawCrane(c: Ctx, pose: Pose) {
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  box(c, -99, -72, 53, 8, steel, 1, ink, 2)
  box(c, -97, -70, 49, 2, '#b09e8c')
  path(c, 'M-94 -72L-82 -86H-63L-53 -72Z', '#a04d2c', ink, 2)
  shoulder(c, pose.shoulder)
  pivot(c, arm.x, arm.y, 9)
  jib(c, pose)
  c.restore()
}

// The line relaxes while the hook is below the pin and straightens as
// the winch takes up the slack.
function hookBlock(c: Ctx, { cableLength, slack }: Pose) {
  c.beginPath()
  c.moveTo(0, 5 - cableLength)
  c.quadraticCurveTo(slack * cableLength * 0.14, -(cableLength + 9) / 2, 0, -14)
  c.strokeStyle = ink
  c.lineWidth = 3
  c.stroke()
  c.strokeStyle = '#aaa5a5'
  c.lineWidth = 0.85
  c.stroke()
  path(c, 'M-7 -16H7L6 -10L3 -7H-3L-6 -10Z', steel, ink, 2)
  path(c, 'M-5 -14H-1L-4 -10L-5 -11ZM2 -14H5L1 -9H-2Z', '#ffb045')
}

// Thread the eye between the far tip and the near shank of one rigid hook.
// Both halves share the swivel under the block and meet at the saddle.
export function drawHook(c: Ctx, pose: Pose, side: 'far' | 'near') {
  c.save()
  c.translate(pose.hookX, pose.hookY)
  c.rotate(pose.sway)
  c.lineJoin = c.lineCap = 'round'
  if (side === 'near') hookBlock(c, pose)
  c.translate(0, -7)
  c.rotate(pose.crook)
  const curve = side === 'far' ? 'M0 10.5Q-5.5 10.5 -6 6' : 'M0 0C0 3 5 3 5 7Q5 10.5 0 10.5h-0.6'
  if (side === 'near') c.lineCap = 'butt'
  path(c, curve, null, ink, 4)
  path(c, curve, null, '#b8b2a7', 1.4)
  if (side === 'far') {
    c.rotate(-1.16 * (1 - pose.lock))
    path(c, 'M0 0L-6 6', null, ink, 3.6)
    path(c, 'M0 0L-6 6', null, '#ffb343', 2)
  } else {
    oval(c, 0, 0, 1.7, 1.7, '#c7bcb0', ink, 1.2)
  }
  c.restore()
}
