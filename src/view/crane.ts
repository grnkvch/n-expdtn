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

function shoulder(c: Ctx, angle: number) {
  c.save()
  c.translate(arm.x, arm.y)
  c.rotate(angle)
  // Two oil lines on the back of the casting.
  path(c, 'M1 -4C14 -28 42 -26 58 -6M7 -4C19 -21 38 -22 55 -5', null, ink, 3)
  path(c, 'M-6 -9L7 -13L53 -11L65 -8V9L49 11L4 13L-7 8Z', enamel, ink, 2.5)
  path(c, 'M4 -11L51 -10L47 -7L9 -8Z', '#ffbc61')
  path(c, 'M9 10L47 8L52 3H15Z', '#98422a')
  path(c, 'M13 -5H46L40 1H18Z', '#ae502a')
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
  path(c, 'M0 -9L17 -10L94 -7L110 -5V6L88 8L13 10L0 8Z', enamel, ink, 2.5)
  path(c, 'M12 -8L94 -5L88 -2L13 -4Z', '#ffba5d')
  path(c, 'M12 5L94 2L97 5L16 8Z', '#9c422b')
  path(c, 'M13 -10L18 -13L83 -10L92 -6', null, ink, 2)
  for (const x of [72, 81]) path(c, 'M' + x + ' -6l-6 13h5l6 -13Z', '#543b39')
  path(c, 'M91 -8H109L122 -4L121 6L97 8H91Z', steel, ink, 2)
  box(c, 94, -6, 4, 12, '#98918f')
  box(c, 101, -4, 10, 2, '#393843')
  c.restore()
  pivot(c, pose.ex, pose.ey, 11)
  pivot(c, pose.tx, pose.ty, 7)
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

  // The hook block hangs vertically, even as the jib swings through the zenith.
  const { tx, ty, hookY } = pose
  box(c, tx - 1.3, ty + 5, 2.6, hookY - ty - 16, ink)
  box(c, tx - 0.5, ty + 5, 0.8, hookY - ty - 16, '#9a9392')
  c.translate(tx, hookY)
  path(c, 'M-6 -14H6L5 -7L2 -5H-2L-5 -7Z', steel, ink, 2)
  path(c, 'M-4 -9L-1 -13H3L0 -9Z', '#ffb34e')
  path(c, 'M0 -5V-2C9 4 -4 9 -5 1', null, ink, 3)
  c.restore()
}
