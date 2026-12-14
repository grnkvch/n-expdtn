import profiles from '../../content/profiles.json' with { type: 'json' }

export type Profile = keyof typeof profiles
export const lengthOf = (key: Profile) => profiles[key].ground.at(-1)![0]

// Flat ends are shared by every block. The wheel positions only sample this drawing.
export function elevation(key: Profile, x: number) {
  const points = profiles[key].ground
  if (x <= 0) return 0
  for (let i = 1; i < points.length; i++) {
    const [end, y] = points[i]
    if (x > end) continue
    const [start, from] = points[i - 1]
    const t = (x - start) / (end - start)
    return from + (y - from) * t * t * (3 - 2 * t)
  }
  return 0
}
