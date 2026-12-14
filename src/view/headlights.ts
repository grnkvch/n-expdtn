import { gradient, halo, layer, type Ctx } from './paint'

const range = 310
const axis = 0.24
const sourceX = 141
const sourceY = -53
const top = 36

// Paint the warm scatter once. The top edge is tighter than the spill below it.
function beamTexture() {
  return layer(range, 236, (c) => {
    for (let x = 0; x < range; x++) {
      const fade = 1 - x / range
      const height = 9 + x * 0.28
      const y = top + x * axis
      c.globalAlpha = fade * (0.62 + 0.38 * fade)
      c.fillStyle = gradient(
        c,
        y - height,
        2.25 * height,
        '#ffcc7100',
        '#ffda8611',
        '#ffe6a254',
        '#ffffdeed',
        '#ffefb99a',
        '#ffde8b46',
        '#ffd58314',
        '#ffd58300',
      )
      c.fillRect(x, 0, 1, c.canvas.height)
    }
  })
}

export function lighting() {
  const wash = layer(5, 38, (c) => {
    c.fillStyle = gradient(
      c,
      0,
      38,
      '#ffcb6500',
      '#fff4bc94',
      '#fffddbea',
      '#fff5c8a1',
      '#ffdf8152',
      '#ffd87716',
      '#ffd87700',
    )
    c.fillRect(0, 0, 5, 38)
  })
  return { beam: beamTexture(), wash }
}

export function headlights(
  c: Ctx,
  { beam, wash }: ReturnType<typeof lighting>,
  ground: (x: number) => number,
  cx: number,
  cy: number,
  angle: number,
) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const x = cx + sourceX * cos - sourceY * sin
  const y = cy + sourceX * sin + sourceY * cos
  c.save()
  c.beginPath()
  c.moveTo(x - 20, y - 150)
  for (let i = -20; i <= range + 20; i += 5) c.lineTo(x + i, ground(x + i) + 2)
  c.lineTo(x + range + 20, y - 150)
  c.clip()
  c.translate(x, y)
  c.rotate(angle)
  c.drawImage(beam, 0, -top)
  c.restore()

  // The reflected light is a thin wash on the same profile as the tyre tracks.
  // Let it draw closer on an upslope and fade away at the crest.
  const slope = (sin + axis * cos) / (cos - axis * sin)
  c.save()
  const left = Math.round(x)
  for (let i = 0; i < range; i += 5) {
    const surface = ground(left + i + 2.5)
    const offAxis = (surface - y - i * slope) / (10 + i * 0.14)
    c.globalAlpha = Math.exp(-offAxis * offAxis) * Math.min(1, (range - i) / 150)
    c.drawImage(wash, left + i, surface - 11)
  }
  c.restore()
}

export function lamps(c: Ctx) {
  halo(c, 118, -53, 15, '#ffca6599')
  halo(c, sourceX, sourceY, 39, '#ffbb5380')
  halo(c, sourceX, sourceY, 19, '#ffdf91dc')
  halo(c, 138, sourceY, 10, '#fffff6ff')
}
