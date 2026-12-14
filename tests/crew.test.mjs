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
import { crewPose } from '../src/view/crewPose.ts'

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
  assert.equal(people.steps, 0)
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
