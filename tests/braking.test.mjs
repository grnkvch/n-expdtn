import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fourSecondStop, initial, smoothstep, threePhase } from '../src/dev/braking.ts'
import { cruise } from '../src/core/motion.ts'

function near(a, b, tolerance = 1e-8) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} vs ${b}`)
}

test('stop lab: acceleration, speed and road travel agree, including at the joins', () => {
  const cases = [
    smoothstep,
    threePhase(initial),
    threePhase(fourSecondStop),
    threePhase({ ...initial, rise: 0.5, hold: 1, fall: 0.5 }),
    threePhase({ ...initial, rise: 3, hold: 10, fall: 4 }),
    threePhase({ ...initial, rise: 2.7, hold: 3.1, fall: 0.6 }),
  ]
  for (const { at, duration, phases } of cases) {
    near(at(-duration).speed, cruise)
    near(at(-duration - 1).remaining - at(-duration).remaining, cruise)
    const times = [-duration, ...phases.map((p) => p.start), 0, 0.1]
    for (let i = 0; i <= 256; i++) times.push(-duration * i / 256)
    const dt = 1e-5
    for (const t of times) {
      const left = at(t - dt), right = at(t + dt)
      const { speed, acceleration, remaining } = at(t)
      assert.ok(speed >= 0 && speed <= cruise && remaining >= 0 && acceleration <= 0)
      near((right.speed - left.speed) / (2 * dt), acceleration, 0.0004)
      near((left.remaining - right.remaining) / (2 * dt), speed, 0.00001)
    }
    for (const t of [0, 0.01, 1]) {
      near(at(t).speed, 0)
      near(at(t).acceleration, 0)
      near(at(t).remaining, 0)
    }
  }
})

test('stop lab: a delayed dip can exceed the held lean and return with no reverse pitch', () => {
  const { phases, at, peak } = threePhase(initial)
  assert.deepEqual(phases.map((p) => p.start), [-8, -7, -2])
  near(at(-7.5).acceleration, -peak / 2)
  near(at(-1).acceleration, -peak / 2)
  near(at(-8 + initial.lag).nod, 0)
  near(at(-7 + initial.lag).nod, 1 + initial.overshoot)
  for (const t of [-6.5, -4, -2]) {
    near(at(t).nod, 1)
    near(at(t).acceleration, -peak)
  }
  let previous = 1
  for (let i = 0; i <= 300; i++) {
    const { nod } = at(-2 + i / 100)
    assert.ok(nod >= 0 && nod <= previous)
    previous = nod
  }
  near(at(initial.lag).nod, 0)
  assert.ok(threePhase({ ...initial, hold: 8 }).at(-4).nod < at(-4).nod)
})

test('stop lab: an optional rebound follows standstill and never changes the motion', () => {
  const tuning = { ...initial, rebound: 0.12, lag: 0.13, settle: 0.6 }
  const trial = threePhase(tuning)
  const flat = threePhase({ ...initial, dip: 0 })
  const atPeak = tuning.lag + tuning.settle * 0.35
  assert.ok(trial.at(0).nod >= 0)
  near(trial.at(atPeak).nod, -tuning.rebound)
  near(trial.at(tuning.lag + tuning.settle).nod, 0)
  const samples = [-8, -7.5, -6.92, -4, -1.2, 0, atPeak, 1]
  const expected = samples.map(trial.at)
  for (const fps of [24, 60, 120]) {
    for (let frame = 0; frame < 9 * fps; frame++) trial.at(-8 + frame / fps)
    for (let i = samples.length - 1; i >= 0; i--) {
      const t = samples[i]
      assert.deepEqual(trial.at(t), expected[i])
      const neutral = flat.at(t)
      near(neutral.nod, 0)
      for (const key of ['speed', 'acceleration', 'remaining']) near(trial.at(t)[key], neutral[key])
    }
  }
})

test('stop lab: mute road and engine throughout the brake and recovery, including after seeking', () => {
  const quiet = threePhase(fourSecondStop)
  const normal = threePhase({ ...fourSecondStop, quietBraking: false })
  near(quiet.duration, 4)
  assert.ok(quiet.leadIn > 0.2)
  for (const [t, gain] of [[-5, 1], [-4.2, 1], [-4.1, 0.5], [0.3, 0.5], [0.4, 1], [1, 1]]) {
    near(quiet.at(t).vibration, gain)
  }
  for (let ms = 200; ms >= -4000; ms -= 5) {
    const t = ms / 1000
    assert.deepEqual(quiet.at(t), { ...normal.at(t), vibration: 0 })
    near(normal.at(t).vibration, 1)
  }
})

test('stop lab: lamps stay lit until 600 ms after settling, then switch off in 50 ms', () => {
  for (const [options, settledAt] of [
    [{}, 0.2], [{ rebound: 0 }, 0.05], [{ dip: 0 }, 0],
    [{ lag: 0.25, settle: 0.9 }, 1.15], [{ lag: 0, settle: 0.05 }, 0.05],
  ]) {
    const { at, duration, previewEnd } = threePhase({ ...fourSecondStop, ...options })
    near(at(-duration).braking, 0)
    near(at(-duration + 0.025).braking, 0.5)
    near(at(-duration + 0.05).braking, 1)
    near(at(0).braking, 1)
    near(at(settledAt).nod, 0)
    near(at(settledAt + 0.6).braking, 1)
    near(at(settledAt + 0.625).braking, 0.5)
    near(at(settledAt + 0.65).braking, 0)
    assert.ok(previewEnd >= settledAt + 0.85 - 1e-8)
  }
  near(smoothstep.at(0).braking, 0)
})

test('stop lab: short stops limit tilt, and the graph includes the briefest return peak', () => {
  const hard = threePhase({ ...initial, rise: 0.5, hold: 1, fall: 0.5, dip: 1.6, overshoot: 0.25 })
  near(hard.at(-1.5 + initial.lag).nod, 1.2 * 1.6 * 1.25)
  const brief = threePhase({ ...initial, rise: 3, hold: 10, fall: 4, lag: 0, rebound: 0.8, settle: 0.05 })
  const peak = Math.min(...brief.poseTimes.map((t) => brief.at(t).nod))
  near(peak, -brief.at(-10).nod * 0.8)
  near(brief.at(0.05).nod, 0)
})
