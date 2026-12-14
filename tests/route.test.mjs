import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, advance, choose, decisionId, limit } from '../src/core/game.ts'
import { encode, restore } from '../src/core/save.ts'
import { routePosition } from '../src/ui/route.ts'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)

test('landmarks move together, line up with the cab at rest and resume from a save', () => {
  const s = begin(1)
  const start = routePosition(s)
  near(start.past, 0)
  assert.ok(start.next > 0 && start.next < 50)
  advance(s, 9)
  const moving = routePosition(s)
  assert.ok(moving.past < 0 && moving.next < start.next)
  near(moving.next - start.next, moving.past)
  near(moving.ticks, moving.past)
  near(moving.range, moving.past / 2)
  assert.deepEqual(routePosition(restore(encode(s, false)).state), moving)
  for (const phase of ['choice', 'brake', 'lift']) {
    advance(s, limit(s))
    assert.equal(s.phase, phase)
  }
  const stopped = routePosition(s)
  near(stopped.next, 0)
  advance(s, limit(s))
  assert.deepEqual(routePosition(s), stopped)
  advance(s, limit(s))
  const leaving = routePosition(s)
  near(leaving.past, stopped.next)
  near(leaving.ticks, stopped.ticks)
  near(leaving.range, stopped.range)
  assert.ok(leaving.next > 0 && leaving.next < 50)
})

test('bypassing a site takes it smoothly through the centre without resetting the scale', () => {
  const s = begin(1)
  advance(s, limit(s))
  choose(s, decisionId(s), 1)
  advance(s, limit(s) - 0.1)
  const before = routePosition(s)
  advance(s, 0.2)
  const after = routePosition(s)
  assert.equal(s.leg, 2)
  assert.ok(before.next > 0 && after.past < 0)
  near(after.past, -before.next)
  // The first site falls almost exactly on a repeating 64 m ruler division.
  near(after.past - before.next, after.ticks - before.ticks - 100 / 16)
})
