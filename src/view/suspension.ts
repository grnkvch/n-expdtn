import { cruise } from '../core/motion.ts'
import { ramp } from '../core/curves.ts'

// The previous suspension is available only in the Smoothstep comparison.
export const smoothstepSuspension = {
  dip: 1,
  rebound: 0.36, // fraction of the maximum dip
  release: 0.2, // falling edge of the normalised braking curve
  settle: 0.2, // seconds after coming to rest
  heave: 1,
  engineVibration: true,
  roadVibration: true,
}
export type Suspension = Readonly<typeof smoothstepSuspension>

// The motion curve already gives the strongest dip at peak deceleration.
// Only its falling half can release the suspension into a single rebound.
export function suspensionPitch(
  time: number,
  { speed, nod: pitch }: { speed: number, nod: number },
  index: number,
  tuning: Suspension = smoothstepSuspension,
) {
  const trailing = 2 - index
  const { dip, rebound, release, settle } = tuning
  if (time < 0) {
    if (speed >= cruise / 2) return dip * pitch
    const blend = 1 - ramp(pitch, 0, release - (release * trailing) / 10)
    return dip * (pitch - (pitch + rebound) * blend)
  }
  // The wheels are stopped. Only the bodies settle.
  return dip * rebound * (ramp(time, 0, settle + 0.02 * trailing) - 1)
}
