import op from '../content/operation.json' with { type: 'json' }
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
  motion,
  remaining,
  nextBlock,
  windowSeconds,
} from '../src/core/game.ts'
import { encode, restore } from '../src/core/save.ts'
import { sample, timeline } from '../src/core/motion.ts'
import { elevation, lengthOf } from '../src/world/profile.ts'
import { routes } from '../src/world/blocks.ts'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)
const stopDistance = 2640 / 13 // integral of the 1 + 2.5 + 0.5 s profile at 96 px/s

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
  assert.equal(s.phase, 'brake')
  near(remaining(s), stopDistance)
  near(limit(s), 4)
  end(s)
  assert.equal(s.phase, 'lift')
  assert.equal(remaining(s), 0)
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
    const v = motion(s).speed
    pick(s, 1)
    assert.equal(s.phase, 'bypass')
    advance(s, limit(s) - 0.125)
    assert.equal(motion(s).speed, v)
    end(s)
    assert.equal(motion(s).speed, v)
    assert.equal(s.loaded, loaded)
    assert.equal(s.current.kind, old.kind)
    assert.notEqual(s.current.profile, old.profile)
    assert.equal(s.previous.complete, false)
    stop(s, 'choice')
    pick(s, 0)
    stop(s, 'lift')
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
    for (const delta of [op.prepare + 5, 3]) {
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
    if (!loaded) end(s)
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
  assert.equal(s.phase, 'result')
  assert.equal(motion(s).speed, 0)
  assert.equal(limit(s), op.boarding)
  end(s)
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
  stop(s, 'lift')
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
  // The new brake point is at a fractional second on each leg.
  for (const key of ['distance', 'position', 'ride', 'elapsed']) near(a[key], b[key])
  assert.deepEqual({ ...a, distance: b.distance, position: b.position, ride: b.ride, elapsed: b.elapsed }, b)
  assert.ok(b.installed > 30)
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
  for (const raw of ['{', '{}', encode(s, false), '{"version":5}']) {
    assert.equal(restore(raw).state.elapsed, 0)
  }
})

test('smooth launch, sustained climb, checked descent, moving approach and braking', () => {
  const s = begin(2)
  const at = (t) => {
    advance(s, t - s.time)
    return motion(s).speed
  }
  assert.deepEqual([0, 3, 6].map(at), [0, 48, 96])
  assert.equal(s.distance, 288)
  assert.equal(at(7), 96)
  assert.ok(at(21) < 75 && at(31) < 70)
  assert.ok(at(46) > 100 && at(52) < 90 && at(58) > 100)
  stop(s, 'choice')
  near(remaining(s), stopDistance + 8 * 96)
  advance(s, 4)
  near(remaining(s), stopDistance + 4 * 96)
  pick(s, 0)
  assert.equal(motion(s).speed, 96)
  advance(s, 6)
  near(motion(s).speed, 672 / 13)
  const copy = restore(encode(s, false)).state
  end(copy)
  assert.equal(copy.phase, 'lift')
  assert.equal(copy.position, lengthOf('pass'))
  assert.equal(motion(copy).speed, 0)
  stop(copy, 'travel')
  assert.equal(motion(copy).speed, 0)
  advance(copy, 3)
  assert.equal(motion(copy).speed, 48)
  advance(copy, 3)
  assert.equal(motion(copy).speed, 96)
})

test('all authored runs leave eight moving seconds and a flat crane pad', () => {
  for (const profile of routes) {
    const s = begin(91)
    s.current.profile = profile
    end(s)
    assert.equal(s.phase, 'choice')
    assert.ok(s.time > 50)
    end(s)
    assert.equal(motion(s).speed, 96)
    near(remaining(s), stopDistance)
    near(limit(s), 4)
    assert.equal(elevation(profile, s.position), 0)
    end(s)
    assert.equal(motion(s).speed, 0)
  }
})

test('v1 migration preserves clock, remaining decision, cargo transfer and odometer', () => {
  const { ride, ...s } = begin(123)
  Object.assign(s, { phase: 'choice', position: 2480, distance: 2480, elapsed: 6, time: 25 })
  const load = () => restore(JSON.stringify({ state: s, version: 1, paused: false })).state
  const pending = load()
  assert.equal(pending.distance, 2480)
  assert.equal(limit(pending), 2)
  assert.equal(pending.time, 25)
  near(remaining(pending), stopDistance + 2 * 96)
  s.phase = 'lift'
  const crane = load()
  assert.equal(crane.elapsed - op.prepare, 6)
  assert.equal(remaining(crane), 0)
  end(crane)
  assert.equal(crane.loaded, true)
})

test('v2 keeps position during launch, braking and a rolling entry', () => {
  function load(state) {
    const saved = restore(JSON.stringify({ version: 2, state, paused: true }))
    assert.equal(saved.paused, true)
    assert.deepEqual({ ...saved.state, ride: state.ride }, state)
    return saved.state
  }
  // An old launch had covered 72 px after four seconds.
  const launch = load({ ...begin(1), time: 4, ride: 4, elapsed: 4, distance: 72, position: -312 })
  assert.ok(Math.abs(motion(launch).x - launch.position) < 1e-6)
  const s = begin(1)
  stop(s, 'brake')
  // v2 had a one-second longer launch and an eight-second stop.
  const braking = load({ ...s, time: 74, ride: 74, elapsed: 4, position: 5687, distance: 6071 })
  near(motion(braking).x, 5687)
  assert.ok(motion(braking).speed > 0 && motion(braking).speed < 96)
  stop(s, 'choice')
  pick(s, 1)
  end(s)
  advance(s, 4)
  assert.equal(load(s).ride, 4)
})

test('brake lights distinguish a climb from a braked descent and an accepted stop from a bypass', () => {
  const s = begin(1)
  advance(s, 15)
  assert.ok(motion(s).speed < 96)
  assert.equal(motion(s).braking, 0)
  advance(s, 33)
  assert.equal(motion(s).braking, 1)
  stop(s, 'choice')
  const bypass = structuredClone(s)
  pick(s, 0)
  pick(bypass, 1)
  for (const ride of [s, bypass]) {
    advance(ride, 6)
    assert.equal(motion(ride).braking, 0)
    advance(ride, 4)
  }
  assert.equal(motion(bypass).braking, 0)
  assert.equal(motion(s).braking, 1)
  end(s)
  assert.equal(motion(s).braking, 1)
  advance(s, 0.825)
  near(motion(s).braking, 0.5)
  advance(s, 0.05)
  assert.equal(motion(s).braking, 0)
})

test('brake lights switch sharply at both ends of each braked descent and final approach', () => {
  for (const profile of routes) {
    const line = timeline(profile, 'first')
    const light = (t) => sample(line, t).braking
    near(light(line.brake), 0)
    near(light(line.brake + 0.025), 0.5)
    near(light(line.brake + 0.05), 1)
    near(light(line.stop), 1)
    near(light(line.stop + 0.8), 1)
    near(light(line.stop + 0.825), 0.5)
    near(light(line.stop + 0.85), 0)
    for (const [i, cue] of line.cues.entries()) {
      if (!cue.braking) continue
      const start = line.cues[i - 1].time
      assert.equal(light(start), 0)
      assert.equal(light(start + 0.06), 1)
      assert.equal(light(cue.time - 0.06), 1)
      assert.equal(light(cue.time), 0)
    }
  }
})

test('v3 reload keeps the crane frame and the old departure deadline', () => {
  const s = begin(1)
  stop(s, 'lift')
  const legacy = () => restore(JSON.stringify({ version: 3, state: s, paused: false })).state
  s.elapsed = 4.25
  const loaded = legacy()
  assert.equal(limit(loaded), op.duration - 4.25)
  end(s)
  s.elapsed = 0.25
  const leaving = legacy()
  assert.equal(limit(leaving), 1.25)
  end(leaving)
  assert.equal(leaving.leg, 2)
  assert.equal(leaving.loaded, true)
})

test('old v4 approach, Smoothstep and parked saves keep position, decision and operation progress', () => {
  // First route before the change: choice at 61, brakes at 69, stopped at 77.
  for (const [phase, ride, position, elapsed] of [
    ['choice', 62, 4703, 1],
    ['bypass', 72, 5663, 5],
    ['brake', 69, 5375, 0],
    ['brake', 70, 5469.59375, 1],
    ['brake', 73, 5687, 4],
    ['brake', 76, 5757.59375, 7],
    ['lift', 77, 5759, 9.5],
  ]) {
    const time = ride + (phase === 'lift' ? elapsed : 0)
    const state = { ...begin(190), phase, ride, position, elapsed, time, distance: position + 384 }
    const { state: s, paused } = restore(JSON.stringify({ version: 4, paused: true, state }))
    assert.ok(paused)
    assert.deepEqual({ ...s, ride }, state)
    near(motion(s).x, position)
    assert.deepEqual(restore(encode(s, true)).state, s)
    if (phase === 'choice') near(limit(s), 7)
    if (phase === 'bypass') {
      near(limit(s), 1)
      assert.equal(motion(s).braking, 0)
      end(s)
      assert.equal(s.previous.complete, false)
      continue
    }
    stop(s, 'lift')
    near(s.distance, 6143)
    end(s)
    assert.equal(s.loaded, true)
    assert.equal(s.installed, 0)
    assert.equal(motion(s).braking, 0)
  }
})
