export type Ctx = CanvasRenderingContext2D
type Color = string | CanvasGradient
export function path(c: Ctx, d: string, fill: Color | null, stroke?: string, w = 1) {
  const p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = w
    c.stroke(p)
  }
}
export function box(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: Color,
  r = 0,
  stroke?: string,
  l = 1,
) {
  c.fillStyle = fill
  if (!r && !stroke) {
    c.fillRect(x, y, w, h)
    return
  }
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
  if (stroke) {
    c.lineWidth = l
    c.strokeStyle = stroke
    c.stroke()
  }
}
export function oval(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: Color,
  stroke?: string,
  l = 1,
) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fill()
  if (stroke) {
    c.lineWidth = l
    c.strokeStyle = stroke
    c.stroke()
  }
}
export function gradient(c: Ctx, y: number, h: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
export function halo(c: Ctx, x: number, y: number, r: number, col: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(1, col.slice(0, 7) + '00')
  box(c, x - r, y - r, 2 * r, 2 * r, g)
}
export function layer(w: number, h: number, draw: (ctx: Ctx) => void, scale = 1) {
  const buffer = document.createElement('canvas')
  buffer.width = w * scale
  buffer.height = h * scale
  const c = buffer.getContext('2d')!
  c.scale(scale, scale)
  draw(c)
  return buffer
}
export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
