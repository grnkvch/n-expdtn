import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  begin,
  choose,
  decisionId,
  directions,
  equip,
  limit,
  nextBlock,
  windowSeconds,
} from '../src/core/game.ts'
import { encode, restore } from '../src/core/save.ts'
import { elevation, lengthOf } from '../src/world/profile.ts'
import { routes } from '../src/world/blocks.ts'

function end(s) {
  advance(s, limit(s))
}
function pick(s, option) {
  choose(s, decisionId(s), option)
}
function stop(s, phase) {
  for (let i = 0; i < 12 && s.phase !== phase; i++) end(s)
  assert.equal(s.phase, phase)
}
test('crew waits exactly eight seconds, then only one lift runs', () => {
  const s = begin(1)
  end(s)
  const id = decisionId(s)
  advance(s, windowSeconds - 0.25)
  assert.equal(s.phase, 'choice')
  advance(s, 0.25)
  choose(s, id, 1)
  assert.equal(s.phase, 'lift')
  end(s)
  assert.equal(s.loaded, true)
  end(s)
  assert.equal(s.current.kind, 'target')
  assert.equal(s.installed, 0)
})
test('passing either type preserves the slot, changes district and keeps moving', () => {
  const s = begin(1)
  for (const loaded of [false, true]) {
    stop(s, 'choice')
    const old = s.current
    pick(s, 1)
    assert.equal(s.loaded, loaded)
    assert.equal(s.current.kind, old.kind)
    assert.notEqual(s.current.profile, old.profile)
    assert.equal(s.previous.complete, false)
    stop(s, 'choice')
    pick(s, 0)
    end(s)
    assert.equal(s.loaded, !loaded)
  }
  assert.equal(s.installed, 1)
})
test('reload before and after release cannot duplicate deliveries or advance closed time', () => {
  let s = begin(0)
  stop(s, 'lift')
  for (const loaded of [false, true]) {
    stop(s, 'lift')
    for (const delta of [5, 3]) {
      advance(s, delta)
      const raw = encode(s, true)
      const result = restore(raw)
      assert.deepEqual(result, { state: s, paused: true })
      s = result.state
    }
    assert.equal(s.loaded, loaded)
    end(s)
    s = restore(encode(s, false)).state
    assert.equal(s.loaded, !loaded)
    assert.equal(s.installed, Number(loaded))
    end(s)
  }
  assert.equal(s.phase, 'plan')
})
test('station equipment and both directions are bound to their decision', () => {
  const s = begin(17)
  equip(s, decisionId(s), 'radar')
  assert.equal(s.gear, 'radio')
  stop(s, 'plan')
  const expected = nextBlock(s, directions(s)[1], false)
  equip(s, decisionId(s), 'radar')
  pick(s, 1)
  assert.equal(s.gear, 'radar')
  assert.deepEqual(s.current, expected)
  end(s)
  assert.equal(s.phase, 'fork')
  const target = nextBlock(s, directions(s)[1], true)
  const old = decisionId(s),
    pos = s.position
  advance(s, 3)
  assert.ok(s.position > pos)
  pick(s, 1)
  end(s)
  choose(s, old, 1)
  assert.equal(s.phase, 'choice')
  pick(s, 0)
  end(s)
  end(s)
  assert.deepEqual(s.current, target)
})
test('long background interval equals small steps across many decisions', () => {
  const a = begin(42)
  let b = begin(42)
  advance(a, 7200)
  const seen = new Set()
  for (let i = 0; i < 7200; i++) {
    advance(b, 1)
    seen.add(b.current.profile)
    const copy = restore(encode(b, false))
    assert.equal(copy.state.time, i + 1)
    b = copy.state
  }
  assert.deepEqual(seen, new Set(routes))
  assert.deepEqual(a, b)
  assert.ok(b.installed > 50)
  assert.ok(b.log.length <= 8)
})
test('all authored profiles have flat ends', () => {
  for (const key of routes) {
    for (const x of [-200, 0, 50, lengthOf(key) - 50, lengthOf(key) + 50]) assert.equal(elevation(key, x), 0)
  }
})
test('bad or unknown save falls back to a new expedition', () => {
  const s = begin(0)
  s.elapsed = -10
  for (const raw of ['{', '{}', encode(s, false), '{"version":2}']) {
    assert.equal(restore(raw).state.elapsed, 0)
  }
})
