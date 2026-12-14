import { box, gradient, halo, layer, oval, path, random, type Ctx } from './paint'

const span = 3200
function range(seed: number, peaks: number[], palette: string[]) {
  // The skyline and shadows use the same ridge points so distant snow stays
  // registered as the mountains scroll. Duplicate edge heights for tiling.
  const rng = random(seed)
  const ridge = (x: number) => {
    const u = (x / span) * (peaks.length - 1),
      i = Math.floor(u)
    const base = peaks[i] + ((peaks[i + 1] ?? peaks[0]) - peaks[i]) * (u - i)
    return (
      base +
      Math.sin((x * Math.PI) / 32) * 5 +
      Math.sin((x * Math.PI) / 10) * 1.9 +
      Math.sin((x * Math.PI) / 80) * 8
    )
  }
  return layer(span, 535, (c) => {
    const [rock, shadow, snow, sun, haze] = palette
    c.beginPath()
    c.moveTo(0, 535)
    for (let x = 0; x <= span; x += 2) c.lineTo(x, ridge(x))
    c.lineTo(span, 535)
    c.closePath()
    c.clip()
    box(c, 0, 0, span, 535, rock)
    for (let i = 0; i < peaks.length - 1; i++) {
      const x = (i * span) / (peaks.length - 1),
        y = peaks[i]
      const sign = peaks[i + 1] > y ? 1 : -1
      const width = span / (peaks.length - 1)
      const side = (sign > 0 ? 0 : width) + x,
        top = ridge(side)
      const deep = rng() * 100 + 180
      c.beginPath()
      c.moveTo(side, top - 14)
      c.lineTo(side + sign * (width + 17), ridge(side + sign * width) - 14)
      c.lineTo(side + sign * (width + 92), top + deep + 80)
      c.lineTo(side + sign * 38, top + deep)
      c.lineTo(side + sign * 32, top + deep * 0.57)
      c.lineTo(side - sign * 11, top + deep * 0.38)
      c.closePath()
      c.fillStyle = sign > 0 ? rock : shadow
      c.fill()
      for (let k = 0; k < 48; k++) {
        const a = side + sign * rng() * width,
          b = ridge(a) - rng() * 12
        const dx = sign * (16 + rng() * 148)
        const h = (0.32 + rng() * 0.82) * Math.abs(dx)
        const w = 4 + rng() * 38
        c.globalAlpha = 0.28 + rng() * 0.65
        c.fillStyle = rng() < 0.45 ? (sign > 0 ? shadow : rock) : sign > 0 ? sun : snow
        c.beginPath()
        c.moveTo(a, b)
        c.lineTo(a - sign * w, b + 3)
        c.lineTo(a + dx * 0.25 - sign * w * 0.4, b + h * 0.45)
        c.lineTo(a + dx * 0.22 - sign * w * 0.55, b + h * 0.48)
        c.lineTo(a + dx, b + h)
        c.lineTo(a + dx * 0.4, b + h * 0.3)
        c.lineTo(a + dx * 0.49, b + h * 0.33)
        c.closePath()
        c.fill()
      }
      c.globalAlpha = 1
    }
    box(c, 0, 0, span, 535, gradient(c, 50, 385, haze + '00', haze + '38', haze + 'eb', haze))
  })
}
export function scenery() {
  const r = random(633)
  return {
    far: range(
      16,
      [
        220, 168, 202, 143, 183, 80, 170, 149, 225, 197, 235, 166, 92, 189, 123, 200, 144, 112, 219, 169, 195,
        137, 93, 220, 220,
      ],
      ['#d5cada', '#adaeca', '#f4deda', '#ffe6ca', '#ffd5c0'],
    ),
    near: range(
      12,
      [249, 153, 219, 97, 179, 133, 253, 210, 275, 247, 182, 212, 120, 210, 131, 185, 96, 219, 149, 246, 249],
      ['#8e9ab8', '#657599', '#d6d8eb', '#f8deda', '#c2c9e0'],
    ),
    ridge: range(
      33,
      [
        273, 230, 270, 236, 306, 273, 242, 272, 298, 218, 266, 193, 243, 302, 254, 312, 247, 241, 288, 218,
        273,
      ],
      ['#788dab', '#526787', '#afbcd4', '#e2dbe1', '#97abc7'],
    ),
    clouds: layer(span, 410, (c) => {
      for (let i = 0; i < 75; i++) {
        const x = r() * span,
          y = 80 + r() * 270,
          w = 25 + r() * 330
        c.globalAlpha = r() * 0.33 + 0.1
        c.save()
        c.translate(x, y)
        c.scale(w / 200, r() + 0.35)
        path(c, 'M-130 4L-10 -2L25 -8L98 -8L144 -14L202 -12L76 -4L43 0Z', y > 220 ? '#ffe4ca' : '#ffdecd')
        c.restore()
      }
    }),
    snow: Array.from({ length: 390 }, () => [r(), r(), r(), r()]),
  }
}
export type Scenery = ReturnType<typeof scenery>

function scroll(c: Ctx, buffer: HTMLCanvasElement, offset: number, y: number) {
  const left = -(offset % span)
  c.drawImage(buffer, left, y)
  if (left + span < c.canvas.width) c.drawImage(buffer, left + span, y)
}
export function sky(c: Ctx, art: Scenery, meters: number, t: number, base: number, lift: number) {
  const w = c.canvas.width,
    h = c.canvas.height
  const y = base - 485 - lift * 0.16
  box(c, 0, 0, w, h, gradient(c, 0, base, '#526a91', '#98a6c4', '#f5c5b6', '#ffd9b2', '#e2d9e0'))
  const sun = w * 0.733
  halo(c, sun, y + 164, 214, '#ffce86af')
  oval(c, sun, y + 164, 53, 53, '#ffedc1')
  scroll(c, art.clouds, meters * 0.018 + t * 2, y - 51)
  scroll(c, art.far, meters * 0.031, y + 37)
  scroll(c, art.near, meters * 0.084, y + 15)
  scroll(c, art.ridge, meters * 0.174, y + 66 - lift * 0.09)
  for (let i = 0; i < 4; i++) {
    const offset = meters * (0.22 + i * 0.13)
    const start = base - 109 + i * 27 - lift * (0.24 + i * 0.12)
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w + 8; x += 8) {
      const a = (x + offset) / 100
      c.lineTo(
        x,
        start + 14 * Math.sin(a * 0.9 + i * 5) + 6 * Math.sin(a * 1.9 + i * 3) + 2 * Math.sin(a * 3.6),
      )
    }
    c.lineTo(w, h)
    c.fillStyle = ['#b2bed7', '#cbd3e3', '#a1b3d0', '#d8dce9'][i]
    c.fill()
  }
}
function rock(c: Ctx, x: number, y: number, k: number, shadow: string, light: string) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  path(c, 'M-29 1L-13 -4L-6 -15L5 -17L22 -5L31 0Z', shadow)
  path(c, 'M-16 -3L-5 -17L6 -18L17 -10L5 -11L-2 -13Z', light)
  path(c, 'M6 -12L20 -6L26 0L14 -2Z', '#e9efff37')
  c.restore()
}
export function road(c: Ctx, ground: (x: number) => number, d: number, trackEnd: number) {
  const h = c.canvas.height,
    w = c.canvas.width
  c.beginPath()
  c.moveTo(0, h)
  for (let x = 0; x <= w + 5; x += 5) c.lineTo(x, ground(x) - 8)
  c.lineTo(w, h)
  c.closePath()
  c.save()
  c.clip()
  box(c, 0, 0, w, h, gradient(c, h * 0.55, h * 0.4, '#fff2e6', '#e2e7f1', '#b5c6de', '#7c92b3'))
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w + 10; x += 10) {
      const a = (x + d * (1.05 + i * 0.12)) / 70
      c.lineTo(x, ground(x) + 38 + i * 46 + Math.sin(a * 0.6 + i * 9) * 14 + Math.sin(a * 1.5) * 3)
    }
    c.lineTo(w, h)
    c.fillStyle = ['#abbcd84d', '#e2ebf590', '#8ba6c490'][i]
    c.fill()
  }
  c.restore()
  for (let i = Math.floor(d / 23); i < (d + w) / 23; i++) {
    const x = i * 23 - d
    const y = ground(x)
    oval(c, x, y + 17 + 12 * Math.cos(i * 127), 4 + 14 * Math.abs(Math.sin(i)), 1.8, '#8097b936')
    if (i % 7 === 1) rock(c, x, y - 7, 0.28 + 0.27 * Math.sin(i * 872), '#717e9d', '#f5ece4')
  }
  c.beginPath()
  for (let x = 0; x < trackEnd; x += 4) c.lineTo(x, ground(x) + 1)
  c.lineTo(trackEnd, ground(trackEnd) + 1)
  c.strokeStyle = '#7385aa80'
  c.lineWidth = 4
  c.stroke()
  for (let x = -d % 9; x < trackEnd; x += 9) box(c, x, ground(x), Math.min(4, trackEnd - x), 3, '#65799985')
}
export function foreground(c: Ctx, art: Scenery, d: number, t: number) {
  const { width: w, height: h } = c.canvas
  const offset = d * 1.52
  for (let i = Math.floor(offset / 94); i < (offset + w + 95) / 94; i++) {
    const x = i * 94 - offset,
      y = h * 0.88 + Math.sin(i * 23) * h * 0.045
    if (Math.sin(i * 4) > 0) {
      rock(c, x, y, 1.4 + Math.sin(i * 11) * 0.92, '#566988', '#c4d2e5')
      rock(c, x + 50, y + 8, 0.5, '#63789b', '#e3eaf3')
    }
    oval(c, x, y + 10, 66, 3, '#5f749745')
  }
  box(c, 0, 0, w, h, gradient(c, h * 0.8, h * 0.21, '#23335100', '#23335180', '#162841ef'))
  for (const [x, y, z, a] of art.snow) {
    const u = w - ((w * x + (0.24 + z * 0.65) * (t * 71 + d * 0.71)) % w)
    const v = (y * h + (16 + z * 33) * t) % h
    c.fillStyle = a > 0.52 ? '#fffbf4a3' : '#f7faff60'
    c.beginPath()
    c.moveTo(u, v)
    c.lineTo(u + z * 9 + 1, v - z * 4 - 1)
    c.lineTo(u + z * 5 + 2, v - z * 2 + 1)
    c.fill()
  }
}
