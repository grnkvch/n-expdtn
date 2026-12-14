type Section = { x: number; w: number }
type Frame = { cx: number; cy: number; angle: number; w: number }
const inset = 5
const height = 33

// Read the pin spacing once from the straight, level vehicle drawings.
export function drawbarSpec(middle: Section, outer: Section) {
  const offset = outer.x - middle.x
  const length = Math.abs(offset) - (middle.w + outer.w) / 2 + 2 * inset
  return { side: Math.sign(offset), length }
}

// Both pins are fixed in the side rails. Rotate their full local offsets,
// including the height above the wheel contact line.
function pin(frame: Frame, side: number) {
  const x = side * (frame.w / 2 - inset)
  const cos = Math.cos(frame.angle),
    sin = Math.sin(frame.angle)
  return {
    x: frame.cx + x * cos + height * sin,
    y: frame.cy + x * sin - height * cos,
  }
}

// The middle frame stays on its camera mark. The road poses give each bar
// its direction. Place the outer frame on the far pin without scaling the bar.
export function couple(middle: Frame, outer: Frame, spec: ReturnType<typeof drawbarSpec>) {
  const { side, length } = spec
  const start = pin(middle, side)
  const end = pin(outer, -side)
  const angle = Math.atan2(end.y - start.y, side * (end.x - start.x))
  const dx = start.x + side * length * Math.cos(angle) - end.x
  const dy = start.y + length * Math.sin(angle) - end.y
  return {
    frame: { ...outer, cx: outer.cx + dx, cy: outer.cy + dy },
    bar: { ...start, side, angle, length },
  }
}
