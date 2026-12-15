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
      for (const offset of [-0.45, 0.45]) {
        const near = cranePose(elapsed + offset, unloading)
        close(near.tx, x)
        close(near.ty, pose.ty)
        assert.ok(near.hookY < pose.hookY)
      }
    }
  }
})

function checkSeating(at, time) {
  const approach = at(time - 0.65)
  const inserted = at(time - 0.26)
  const returning = at(time - 0.09)
  const seated = at(time)
  assert.ok(approach.hookY < seated.hookY)
  assert.ok(inserted.hookY > seated.hookY + 4)
  assert.ok(inserted.hookY > returning.hookY && returning.hookY > seated.hookY)
  assert.ok(inserted.slack > returning.slack && returning.slack > 0)
  assert.equal(inserted.lock, 0)
  assert.ok(returning.lock > 0 && returning.lock < 1)
  assert.equal(seated.lock, 1)
  close(seated.crook, 0)
  close(seated.slack, 0)
  for (const p of [inserted, returning]) {
    close(p.hookX, seated.hookX)
    close(p.ty, seated.ty)
  }
}

test('the winch reverses to seat the hook before lifting and dips to unhook only after landing', () => {
  for (const unloading of [false, true]) {
    const at = (seconds) => cranePose(seconds, unloading)
    checkSeating(at, op.capture)
    const caught = at(op.capture)
    const landed = at(op.release)
    for (const offset of [-0.26, -0.09, 0, 0.15]) {
      for (const [pose, eye] of [[at(op.capture + offset), caught], [at(op.release - offset), landed]]) {
        close(pose.cargo.x, eye.hookX)
        close(pose.cargo.y, eye.hookY)
        close(pose.cargo.tilt, 0)
      }
    }
    assert.ok(at(op.capture + 0.35).cargo.y < caught.cargo.y)
    const released = at(op.release + 0.26)
    assert.equal(landed.lock, 1)
    assert.equal(released.lock, 0)
    assert.ok(released.hookY > landed.hookY + 4 && released.slack > 0)
    assert.ok(at(op.release + 0.45).hookY < landed.hookY)
  }
})

test('on return the open hook passes under the platform bar and pulls back to lock', () => {
  for (const unloading of [false, true]) {
    const at = (seconds) => cranePose(seconds, unloading)
    assert.equal(at(1).lock, 0)
    assert.equal(at(9).lock, 0)
    checkSeating(at, op.duration - 0.32)
    for (const p of [at(0), at(op.duration)]) {
      // Centre of the tie-down bar in the platform drawing.
      assert.ok(Math.hypot(p.hookX - 9, p.hookY + 79) < 0.5)
      assert.equal(p.lock, 1)
    }
  }
})

test('the case sways about its eye on a taut cable and settles on the correct support', () => {
  for (const unloading of [false, true]) {
    let min = 0, max = 0
    for (let frame = 0; frame <= op.duration * 60; frame++) {
      const elapsed = frame / 60
      const p = cranePose(elapsed, unloading)
      const { x, y, tilt } = p.cargo
      if (elapsed < op.capture || elapsed > op.release) {
        const onDeck = elapsed < op.capture ? unloading : !unloading
        close(x, onDeck ? op.slotX : op.padX)
        close(y + op.cargoHeight, onDeck ? op.slotY : op.padY)
        close(tilt, 0)
        continue
      }
      close(x, p.hookX)
      close(y, p.hookY)
      close(Math.hypot(x - p.tx, y - p.ty), p.cableLength)
      assert.equal(p.lock, 1)
      close(p.slack, 0)
      min = Math.min(min, tilt)
      max = Math.max(max, tilt)
    }
    assert.ok(min < 0 && max > 0)
    const trailing = cranePose(4.3, unloading)
    assert.ok(unloading ? trailing.hookX > trailing.tx : trailing.hookX < trailing.tx)
  }
})
