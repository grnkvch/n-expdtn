import operation from '../../content/operation.json' with { type: 'json' }
import { advance, begin, itinerary, type Expedition } from '../core/game'
import { foreground, road, scenery, sky } from '../view/landscape'
import { site } from '../view/operation'
import { suspensionPitch, type Suspension } from '../view/suspension'
import { bodyPose, layoutTrain, train } from '../view/train'
import { sections, sprites } from '../view/vehicles'
import { fourSecondStop, smoothstep, threePhase, type Calibration, type Profile } from './braking'

// Anchor both approaches to the same stationary site, clock and wheel rotation.
const stop = begin(1)
const line = itinerary(stop)
advance(stop, line.stop)
const art = sprites()
const landscape = scenery()
const tail = 329
const base = 485
const ground = () => base

// The old Smoothstep release threshold is a fraction of the braking curve. Expose
// the corresponding time before standstill on its descending half, in ms.
export const releaseAt = (ms: number) => smoothstep.at(-ms / 1000).nod
export const releaseMs = (level: number) => Math.round(500 * smoothstep.duration * (1 - Math.sqrt(1 - level)))

export function run(settings: Suspension | Calibration) {
  const profile = 'release' in settings ? smoothstep : threePhase(settings)
  return { ...profile, frame: (time: number) => frameAt(time, profile, settings) }
}
export const original = run(fourSecondStop)
export type Run = ReturnType<typeof run>
export type Frame = ReturnType<typeof frameAt>

function frameAt(time: number, profile: Profile, settings: Suspension | Calibration) {
  const frame = profile.at(time)
  const s: Expedition = {
    ...stop,
    phase: time >= 0 ? 'lift' : 'brake',
    elapsed: time >= 0 ? time : Math.max(0, profile.duration + time),
    time: stop.time + time,
    ride: line.stop + Math.max(-profile.duration, Math.min(0, time)),
    distance: stop.distance - frame.remaining,
    position: stop.position - frame.remaining,
  }
  const pose = 'release' in settings
    ? layoutTrain(ground, tail, s, settings, frame, (i) => suspensionPitch(time, frame, i, settings))
    : layoutTrain(ground, tail, s, settings, frame, () => frame.nod, true)
  const { cy, angle } = bodyPose(pose, 2, s.time)
  const offset = base - cy - (sections[2].w / 2) * Math.sin(angle)
  // Keep the crew inside, continuing the approach instead of opening the door.
  const seated = { ...s, phase: 'brake' as const, elapsed: Math.max(0, profile.duration + time) }
  return { ...frame, s: seated, pose, offset }
}

export function preview(canvas: HTMLCanvasElement, frame: Frame, camera: string, aspect: number) {
  const { s, pose } = frame
  const height = camera === 'full' ? Math.max(810, Math.round(1440 / aspect)) : 810
  if (canvas.height !== height) canvas.height = height
  const floor = base + (height - 810) / 2
  const roadLevel = () => floor
  const c = canvas.getContext('2d', { alpha: false })!
  c.save()
  if (camera !== 'full') {
    // Account for the crop of each half of a synchronised comparison.
    const w = Math.min(1440, aspect * 810)
    const h = Math.min(810, 1440 / aspect)
    const cab = camera === 'cab'
    const zoom = Math.max(1, Math.min(w / (cab ? 224 : 455), h / (cab ? 165 : 255)))
    const focus = Math.min(tail + sections[2].x + (cab ? 64 : -25), 1440 - w / (2 * zoom))
    c.translate(720, 405)
    c.scale(zoom, zoom)
    c.translate(-focus, -base + (cab ? 67 : 80))
  }
  sky(c, landscape, s.distance, s.time, floor, 0)
  road(c, roadLevel, s.distance, pose.trackEnd)
  site(c, true, false, false, tail + operation.padX + frame.remaining, floor)
  c.save()
  c.translate(0, floor - base)
  train(c, art, ground, pose, s)
  c.restore()
  foreground(c, landscape, s.distance, s.time)
  c.restore()
}
