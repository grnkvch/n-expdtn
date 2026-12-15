import { test } from 'node:test'
import assert from 'node:assert/strict'
import op from '../content/operation.json' with { type: 'json' }
import {
  advance,
  begin,
  choose,
  decisionId,
  directions,
  limit,
  motion,
  windowSeconds,
} from '../src/core/game.ts'
import { encode, restore } from '../src/core/save.ts'
import { crewPose, hatchX } from '../src/view/crewPose.ts'
import { crewArms } from '../src/view/crewArms.ts'

function finish(s) {
  advance(s, limit(s))
}

function parkedAt(s, phase) {
  for (let i = 0; i < 10 && s.phase !== phase; i++) finish(s)
  assert.equal(s.phase, phase)
  assert.equal(motion(s).speed, 0)
}

function inside(s) {
  const people = crewPose(s)
  assert.ok(!people.engineer.outside && !people.navigator?.outside)
  assert.equal(people.door, 0)
}

test('driving, bypass and braking keep the crew inside, only the engineer leaves at a depot', () => {
  const s = begin(1)
  finish(s)
  choose(s, decisionId(s), 1)
  advance(s, limit(s) - 0.5)
  inside(s)
  finish(s)
  inside(s)
  finish(s)
  finish(s)
  assert.equal(s.phase, 'brake')
  advance(s, limit(s) - 0.1)
  inside(s)
  finish(s)
  advance(s, op.prepare)
  const ready = crewPose(s)
  assert.equal(ready.engineer.outside, true)
  assert.equal(ready.engineer.y, 5)
  assert.equal(ready.navigator, null)
  assert.equal(ready.door, 0)
  assert.ok(ready.engineer.signal > 0.95)
  finish(s)
  assert.equal(s.loaded, true)
  assert.equal(s.installed, 0)
  finish(s)
  inside(s)
})

test('the same crew frame returns from a save during exit, crane work, planning and boarding', () => {
  let s = begin(1)
  parkedAt(s, 'plan')
  assert.equal(limit(s), windowSeconds)
  assert.equal(crewPose(s).navigator.map, 1)
  assert.equal(crewPose(s).engineer.discuss, 1)
  const next = directions(s)[1]
  const id = decisionId(s)
  choose(s, id, 1)
  choose(s, id, 0)
  assert.equal(s.queued, next)
  assert.equal(s.phase, 'result')
  for (let i = 0; i < 32; i++) {
    const pose = crewPose(s)
    const saved = restore(encode(s, true))
    s = saved.state
    assert.deepEqual(crewPose(s), pose)
    assert.equal(s.installed, 1)
    assert.equal(motion(s).speed, 0)
    assert.equal(saved.paused, true)
    advance(s, op.boarding / 32)
  }
  assert.equal(s.current.profile, next)
  assert.equal(s.phase, 'travel')
  inside(s)
  parkedAt(s, 'lift')
  for (const delta of [1.4, op.prepare, 4.6]) {
    advance(s, delta)
    assert.deepEqual(crewPose(restore(encode(s, false)).state), crewPose(s))
  }
})

test('the automatic choice waits for the map meeting and both people to board', () => {
  const s = begin(5)
  parkedAt(s, 'plan')
  const next = directions(s)[0]
  advance(s, windowSeconds)
  assert.equal(s.phase, 'result')
  assert.equal(s.queued, next)
  advance(s, 4.5)
  assert.equal(crewPose(s).navigator.outside, false)
  assert.equal(crewPose(s).engineer.outside, true)
  assert.equal(motion(s).speed, 0)
  finish(s)
  assert.equal(s.current.profile, next)
  assert.equal(s.installed, 1)
  assert.equal(s.loaded, false)
  inside(s)
})

test('only a hand on the handle swings the door, and the crew crosses with the leaf fully open', () => {
  const s = begin(1)
  for (const [phase, opener, closer] of [
    ['lift', 'engineer', 'engineer'],
    ['result', 'engineer', 'engineer'],
    ['lift', 'engineer', 'navigator'],
    ['result', 'navigator', 'engineer'],
  ]) {
    parkedAt(s, phase)
    const strokes = new Set()
    let previous = 0
    while (s.phase === phase) {
      const crew = crewPose(s)
      for (const a of [crew.engineer, crew.navigator]) {
        if (!a?.outside) continue
        if (a.depth > 0 && a.depth < 1) assert.equal(crew.door, 1)
        if (a.grip > 0) assert.equal(a.tread, 0)
      }
      if (crew.door > 0 && crew.door < 1) {
        const opening = crew.door > previous
        strokes.add(opening ? 'open' : 'close')
        const role = opening ? opener : closer
        const a = crew[role]
        assert.ok(a.outside && a.grip === 1 && a.recess === 0)
        assert.equal(a.depth, Number(opening !== crew.boarding))
        // Project the authored glove and the lever independently into car coordinates.
        const { near, shift, lean } = crewArms(a, crew, role === 'navigator')
        const [x, y] = near.hand
        const handX = a.x + shift + x * Math.cos(lean) - y * Math.sin(lean)
        const handY = a.y - 22 + x * Math.sin(lean) + y * Math.cos(lean)
        const handleX = hatchX + 16 - 18.5 * Math.cos(crew.doorAngle)
        const handleY = -68 + 18.5 * 0.18 * Math.sin(crew.doorAngle)
        assert.ok(Math.hypot(handX - handleX, handY - handleY) < 1)
      }
      previous = crew.door
      advance(s, Math.min(1 / 60, limit(s)))
    }
    assert.deepEqual([...strokes], ['open', 'close'])
    assert.equal(previous, 0)
  }
})

test('sleeves keep their length through walking, climbing and every stop gesture', () => {
  const s = begin(1)
  parkedAt(s, 'lift')
  const seen = new Set()
  // Follow both stops and automatic boarding, including all transition frames.
  while (s.leg < 3) {
    const crew = crewPose(s)
    for (const [blue, person] of [[false, crew.engineer], [true, crew.navigator]]) {
      if (!person?.outside) continue
      const pose = crewArms(person, crew, blue)
      for (const action of ['moving', 'climbing', 'check', 'signal', 'control', 'verify', 'discuss', 'map']) {
        if (person[action]) seen.add(action)
      }
      if (pose.tea) seen.add('tea')
      if (pose.point) seen.add('point')
      if (crew.boarding) seen.add('boarding')
      for (const arm of [pose.near, pose.far]) {
        const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
        assert.ok(Math.abs(length(arm.shoulder, arm.elbow) - 11) < 1e-10)
        assert.ok(Math.abs(length(arm.elbow, arm.hand) - 11) < 1e-10)
      }
    }
    advance(s, 1 / 60)
  }
  assert.deepEqual([...seen].sort(), ['boarding', 'check', 'climbing', 'control', 'discuss', 'map', 'moving', 'point', 'signal', 'tea', 'verify'])
})
