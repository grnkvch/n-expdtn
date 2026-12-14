import { test } from 'node:test'
import assert from 'node:assert/strict'
import op from '../content/operation.json' with { type: 'json' }
import { cranePose } from '../src/view/cranePose.ts'

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`)

test('both crane links stay rigid throughout loading and unloading', () => {
  const { x, y, shoulderLength, boomLength } = op.crane
  for (const unloading of [false, true]) {
    for (let frame = 0; frame <= op.duration * 60; frame++) {
      const pose = cranePose(frame / 60, unloading)
      const { ex, ey, tx, ty, hookY, foot } = pose
      close(Math.hypot(ex - x, ey - y), shoulderLength)
      close(Math.hypot(tx - ex, ty - ey), boomLength)
      assert.ok(hookY > ty)
      if (foot < 1) {
        const folded = cranePose(0, false)
        close(tx, folded.tx)
        close(ty, folded.ty)
      }
    }
  }
})

test('winch meets both lifting eyes without snapping the load at handoff', () => {
  for (const [t, x, y] of [
    [op.capture, op.padX, op.padY],
    [op.release, op.slotX, op.slotY],
  ]) {
    for (const unloading of [false, true]) {
      const elapsed = unloading ? op.duration - t : t
      const pose = cranePose(elapsed, unloading)
      close(pose.tx, x)
      close(pose.hookY + op.cargoHeight, y)
      for (const offset of [-0.25, 0.25]) {
        const near = cranePose(elapsed + offset, unloading)
        close(near.tx, x)
        close(near.ty, pose.ty)
        assert.ok(near.hookY < pose.hookY)
      }
    }
  }
})
