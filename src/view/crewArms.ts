import { ramp, type CrewPose, type Walker } from './crewPose.ts'

type Angles = [number, number]
type Point = [number, number]
const upperArm = 11
const forearm = 11

// Shoulder, elbow, weight shift and lean at each quarter of the door swing.
// The boots stay planted while the body follows the hand.
const doorKeys = [
  [92, -123, -8.5, 0.125],
  [90, -113, -7.4, 0.132],
  [78, -96, -4.4, 0.15],
  [59, -72, -0.1, 0.177],
  [34, -37, 4.5, 0.205],
]

// Authored shoulder angles and elbow bends, in degrees. Only angles blend;
// the sleeve lengths never change. No hand targets or inverse kinematics.
function joints(shoulder: Point, angles: Angles) {
  const upper = (angles[0] * Math.PI) / 180
  const lower = ((angles[0] + angles[1]) * Math.PI) / 180
  const elbow: Point = [shoulder[0] + upperArm * Math.cos(upper), shoulder[1] + upperArm * Math.sin(upper)]
  const hand: Point = [elbow[0] + forearm * Math.cos(lower), elbow[1] + forearm * Math.sin(lower)]
  return { shoulder, elbow, hand, upper, lower }
}

export function crewArms(a: Walker, crew: CrewPose, blue: boolean) {
  const q = crew.t
  const point =
    a.discuss * (blue
      ? ramp(q, 16.25, 17) - ramp(q, 18.3, 18.94)
      : ramp(q, 19, 19.7) - ramp(q, 21.25, 22))
  const tea = blue && !crew.boarding ? ramp(q, 8.2, 9.1) - ramp(q, 12, 12.9) : 0
  const gait = a.moving ? Math.min(1, a.stride * 2, a.stridesLeft * 2) : 0
  const swing = -Math.sin(a.stride * Math.PI) * gait
  const near: Angles = [93 + 28 * swing, -25 - 10 * Math.abs(swing)]
  const far: Angles = [82 - 28 * swing, -30 - 10 * Math.abs(swing)]
  const blend = (weight: number, front: Angles, back: Angles) => {
    for (const i of [0, 1] as const) {
      near[i] += (front[i] - near[i]) * weight
      far[i] += (back[i] - far[i]) * weight
    }
  }
  blend(a.check, [35, -25], [70, -50])
  blend(a.signal, [-45, 15], [82, -30])
  blend(a.control, [40, -75], [50, -100])
  blend(a.verify, [-18, -32], [68, -55])
  blend(a.discuss, [40, -65], [30, -50])
  blend(point, [0, -20], [30, -50])
  blend(tea, [25, -145], [82, -30])
  const grip = Math.sin(a.tread * Math.PI)
  blend(a.balance, [57 + 10 * grip, -78], [81 - 12 * grip, -54])
  let shift = 0
  let lean = 0
  if (a.grip > 0) {
    const key = crew.door * (doorKeys.length - 1)
    const i = Math.min(Math.floor(key), doorKeys.length - 2)
    const [upper, bend, x, tilt] = doorKeys[i].map((v, j) => v + (doorKeys[i + 1][j] - v) * (key - i))
    blend(a.grip, [upper, bend], [105, -58])
    shift = x * a.grip
    lean = tilt * a.grip
  }
  return { near: joints([-4, -13], near), far: joints([3, -14], far), point, tea, swing, shift, lean }
}

export type Arm = ReturnType<typeof joints>
