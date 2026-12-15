import { ramp } from './curves.ts'

export const cruise = 96
export const lightFade = 0.05

export type Calibration = {
  rise: number
  hold: number
  fall: number
  dip: number
  lag: number
  overshoot: number
  heave: number
  rebound: number
  settle: number
  engineVibration: boolean
  roadVibration: boolean
  quietBraking?: boolean
}

export const gameStop: Calibration = {
  rise: 1, hold: 2.5, fall: 0.5,
  dip: 0.7, lag: 0.05, overshoot: 0.05, heave: 0.49,
  rebound: 0.05, settle: 0.15,
  engineVibration: true, roadVibration: true, quietBraking: true,
}

// The calibrated dip is relative to the original 1 / 5 / 2 s test curve.
const referencePeak = cruise / (5 + (1 + 2) / 2)

// Time is relative to wheel stop. Negative values include the cruise lead-in.
export function brakeCurve(settings: Calibration) {
  const { rise, hold, fall, lag, dip, overshoot, rebound, settle } = settings
  const peak = cruise / (hold + (rise + fall) / 2)
  const duration = Math.round((rise + hold + fall) * 1000) / 1000
  const plateau = -Math.round((hold + fall) * 1000) / 1000
  const apex = lag + settle * 0.35
  // The wheel stop, the end of body motion and the lamp release are distinct.
  const settledAt = dip === 0 ? 0 : lag + (rebound ? settle : 0)
  const lightsOff = Math.round((settledAt + 0.6 + lightFade) * 1000) / 1000
  // Keep the body within the artwork's suspension travel even at the
  // shortest stop. The dip and overshoot controls still use their full range.
  const depth = dip * Math.min(1.2, peak / referencePeak)

  // Integrate the linear ramps and the plateau backwards from v(0) = x(0) = 0.
  // The area of the deceleration trapezoid is always the initial speed.
  const finalDistance = peak * fall * fall / 6
  const middleDistance = peak * hold * (hold + fall) / 2
  const distance = cruise * rise - peak * rise * rise / 6 + middleDistance + finalDistance

  function motion(t: number) {
    if (t >= 0) return { speed: 0, acceleration: 0, remaining: 0 }
    if (t >= -fall) {
      const speed = peak * t * t / (2 * fall)
      return { speed, acceleration: peak * t / fall, remaining: -speed * t / 3 }
    }
    if (t >= plateau) {
      const r = -fall - t
      return {
        speed: peak * (r + fall / 2),
        acceleration: -peak,
        remaining: finalDistance + peak * r * (r + fall) / 2,
      }
    }
    const elapsed = t + duration
    const u = Math.max(0, elapsed)
    return {
      speed: cruise - peak * u * u / (2 * rise),
      acceleration: u ? -peak * u / rise : 0,
      remaining: distance - cruise * elapsed + peak * u ** 3 / (6 * rise),
    }
  }

  // Ease the delayed deceleration into the held pose. Two independent,
  // single excursions allow a deeper initial dip and an optional return lift.
  function pitch(t: number) {
    const delayed = t - lag
    const load = -motion(delayed).acceleration / peak
    const extra = ramp(delayed, plateau - 0.25, plateau) - ramp(delayed, plateau, plateau + 0.25)
    const lift = ramp(t, 0, apex) - ramp(t, apex, lag + settle)
    return depth * (ramp(load, 0, 1) + overshoot * extra - rebound * lift)
  }

  return {
    duration, distance, peak, plateau, apex, lightsOff,
    at(t: number) {
      const braking = Math.max(0, Math.min(1, (t + duration) / lightFade, (lightsOff - t) / lightFade))
      const vibration = settings.quietBraking
        ? 1 - ramp(t, -duration - 0.2, -duration) + ramp(t, settledAt, settledAt + 0.2)
        : 1
      return { ...motion(t), nod: pitch(t), braking, vibration }
    },
  }
}

export const finalStop = brakeCurve(gameStop)
