import { brakeCurve, cruise, lightFade, type Calibration } from '../core/braking.ts'
import { smoothTravel } from '../core/curves.ts'

export { gameStop as fourSecondStop, type Calibration } from '../core/braking.ts'

// Seconds and scene pixels. These are starting points for the lab only.
export const initial: Calibration = {
  rise: 1, hold: 5, fall: 2,
  dip: 1, lag: 0.08, overshoot: 0.05, heave: 1,
  rebound: 0, settle: 0.38, engineVibration: false, roadVibration: false,
}

type Frame = {
  speed: number
  acceleration: number
  remaining: number
  braking: number
  vibration?: number
  nod: number
}
export type Profile = {
  duration: number
  leadIn: number
  previewEnd: number
  peak: number
  phases: { start: number, end: number, label: string }[]
  poseTimes: number[]
  at: (time: number) => Frame
}

// Retain the former eight-second Smoothstep for comparison on the stand.
const duration = 8
export const smoothstep: Profile = {
  duration,
  leadIn: 0,
  previewEnd: 1,
  peak: 1.5 * cruise / duration,
  phases: [],
  poseTimes: [-duration / 2],
  at(time) {
    const t = Math.max(-duration, Math.min(time, 0))
    const { speed, acceleration, distance } = smoothTravel(cruise, 0, duration, duration + t)
    const u = (duration + t) / duration
    return {
      speed, acceleration,
      braking: Math.min(1, (t + duration) / lightFade, -t / lightFade),
      nod: 4 * u * (1 - u),
      remaining: cruise * duration / 2 - distance + Math.max(0, -duration - time) * cruise,
    }
  },
}

export function threePhase(settings: Calibration): Profile {
  const { duration, peak, plateau, apex, lightsOff, at } = brakeCurve(settings)
  const { lag, settle, fall } = settings
  return {
    duration, peak,
    leadIn: settings.quietBraking && settings.roadVibration ? 1 : 0,
    previewEnd: Math.max(1, Math.ceil((lightsOff + 0.2) * 10) / 10),
    poseTimes: [-duration + lag, plateau + lag, -fall + lag, lag, apex, lag + settle],
    phases: [
      { start: -duration, end: plateau, label: 'Нарастание' },
      { start: plateau, end: -fall, label: 'Плато' },
      { start: -fall, end: 0, label: 'Ослабление' },
    ],
    at,
  }
}
