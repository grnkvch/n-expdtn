// Time-based animation curves shared by the route, the stop and the crew.
export function ramp(t: number, start: number, end: number) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)))
  return u * u * (3 - 2 * u)
}

// Smoothstep between two speed cues and its exact integral.
export function smoothTravel(from: number, to: number, duration: number, elapsed: number) {
  const u = elapsed / duration
  const diff = to - from
  return {
    distance: duration * (from * u + diff * u * u * u * (1 - u / 2)),
    speed: from + diff * u * u * (3 - 2 * u),
    acceleration: diff * 6 * u * (1 - u) / duration,
  }
}
