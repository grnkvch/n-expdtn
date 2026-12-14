import { test } from 'node:test'
import assert from 'node:assert/strict'
import { couple, drawbarSpec } from '../src/view/coupling.ts'

test('both drawbars pivot without stretching when the frames pitch apart', () => {
  const middle = { x: 361, w: 366 }
  const ends = [
    { x: 0, w: 300 },
    { x: 716, w: 284 },
  ]
  for (const outer of ends) {
    const spec = drawbarSpec(middle, outer)
    const flat = { cx: outer.x, cy: 0, angle: 0, w: outer.w }
    const hub = { cx: middle.x, cy: 0, angle: 0, w: middle.w }
    assert.deepEqual(couple(hub, flat, spec).frame, flat)
    const { frame, bar } = couple({ ...hub, angle: -0.1 }, { ...flat, angle: 0.16, cy: 17 }, spec)
    const pinX = -spec.side * (outer.w / 2 - 5)
    const x = frame.cx + pinX * Math.cos(frame.angle) + 33 * Math.sin(frame.angle)
    const y = frame.cy + pinX * Math.sin(frame.angle) - 33 * Math.cos(frame.angle)
    assert.ok(Math.abs(Math.hypot(x - bar.x, y - bar.y) - spec.length) < 1e-9)
    assert.equal(frame.angle, 0.16)
  }
})
