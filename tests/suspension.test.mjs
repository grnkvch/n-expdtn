import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, begin, choose, decisionId, itinerary, limit, motion } from '../src/core/game.ts'
import { cruise } from '../src/core/motion.ts'
import { encode, restore } from '../src/core/save.ts'
import { crewPose } from '../src/view/crewPose.ts'
import { smoothstepSuspension, suspensionPitch } from '../src/view/suspension.ts'
import { fourSecondStop, smoothstep, threePhase } from '../src/dev/braking.ts'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)

test('the first and last brake frames land on the deadline at different frame rates', () => {
  for (const fps of [24, 30, 60, 90, 120, 144]) {
    for (const automatic of [false, true]) {
      const s = begin(1)
      advance(s, limit(s))
      if (!automatic) choose(s, decisionId(s), 0)
      advance(s, 7)
      // Reproduce consecutive performance.now() timestamps in the browser.
      let prev = 15000
      for (let frame = 1; frame <= 5 * fps; frame++) {
        const now = 15000 + (frame * 1000) / fps
        advance(s, (now - prev) / 1000)
        prev = now
        if (frame === fps) {
          assert.equal(s.phase, 'brake')
          assert.equal(s.ride, itinerary(s).brake)
          assert.equal(limit(s), 4)
        }
        if (frame === 5 * fps - 1) assert.equal(s.phase, 'brake')
      }
      assert.equal(s.phase, 'lift')
      assert.equal(s.elapsed, 0)
      assert.equal(s.ride, itinerary(s).stop)
      assert.equal(motion(s).speed, 0)
    }
  }
})

test('game and calibration agree through the approach, stop and recovery after a reload', () => {
  const trial = threePhase(fourSecondStop)
  const s = begin(1)
  const line = itinerary(s)
  for (const t of [-5, -4.1, -4, -3.95, -2.95, -1, -0.45, -0.1, 0, 0.1025, 0.2, 0.3, 0.4, 0.8, 0.825, 0.85]) {
    const state = structuredClone(s)
    advance(state, line.stop + t)
    const snapshot = restore(encode(state, true))
    assert.deepEqual(snapshot, { state, paused: true })
    const actual = motion(snapshot.state)
    const expected = trial.at(t)
    near(actual.x, line.end - expected.remaining)
    near(actual.speed, expected.speed)
    near(actual.pitch, expected.nod)
    near(actual.vibration, expected.vibration)
    near(actual.braking, expected.braking)
    if (t >= -4 && t <= 0.2) near(actual.vibration, 0)
    if (t > 0) assert.equal(state.phase, 'lift')
  }
})

test('one shallow rebound after wheel stop ends before the door opens', () => {
  const s = begin(1)
  advance(s, limit(s))
  advance(s, limit(s))
  assert.equal(s.phase, 'brake')
  near(limit(s), 4)
  advance(s, 1.05)
  near(motion(s).pitch, 0.84 * 1.05)
  advance(s, 0.5)
  near(motion(s).pitch, 0.84)
  advance(s, limit(s))
  assert.equal(motion(s).speed, 0)
  assert.ok(motion(s).pitch > 0)
  const start = s.position
  let prev = motion(s).pitch
  for (let frame = 1; frame <= 120; frame++) {
    advance(s, 1 / 400)
    const { pitch, speed } = motion(s)
    assert.equal(speed, 0)
    assert.equal(s.position, start)
    if (frame <= 41) assert.ok(pitch <= prev)
    else assert.ok(pitch >= prev && pitch <= 0)
    if (frame === 41) near(pitch, -0.84 * 0.05)
    if (frame >= 80 || crewPose(s).door > 0) near(pitch, 0)
    prev = pitch
  }
  assert.ok(crewPose(s).door > 0)
})

test('a decision at cruising speed cannot trigger a stop animation on its own', () => {
  for (const option of [0, 1]) {
    const s = begin(1)
    advance(s, limit(s))
    choose(s, decisionId(s), option)
    advance(s, option === 0 ? 7 : limit(s) - 0.1)
    assert.equal(motion(s).speed, cruise)
    assert.equal(motion(s).pitch, 0)
    assert.equal(motion(s).vibration, 1)
    assert.equal(motion(s).braking, 0)
  }
})

test('the stand still offers the former Smoothstep and adjustable rebound', () => {
  const soft = { ...smoothstepSuspension, rebound: 0.08, settle: 0.38 }
  const flat = { ...soft, rebound: 0 }
  const nod = (t, settings) => suspensionPitch(t, smoothstep.at(t), 2, settings)
  assert.equal(nod(-4, { ...soft, dip: 0.7 }), 0.7)
  assert.ok(nod(-0.3, { ...soft, release: 0.3 }) < nod(-0.3, { ...soft, release: 0.1 }))
  assert.ok(nod(-0.3, flat) >= 0)
  assert.equal(nod(0), -0.36)
  assert.equal(nod(0, soft), -0.08)
  assert.ok(nod(0, flat) === 0)
  assert.ok(nod(0.21, soft) < 0 && nod(0.21) === 0)
  assert.equal(nod(0.41, soft), 0)
})
