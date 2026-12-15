import type { Session } from '../session'
import op from '../../content/operation.json' with { type: 'json' }
import Phaser from 'phaser'
import { elevation } from '../world/profile.ts'
import { foreground, road, scenery, sky } from './landscape'
import { sprites } from './vehicles'
import { train, trainPose } from './train'

import { approach, remaining } from '../core/game'
import { craneActive, site } from './operation'

export class PolarScene extends Phaser.Scene {
  private drawnAt = -1
  private base = 0
  private landscape = scenery()
  private vehicles = sprites()
  private surface!: Phaser.Textures.CanvasTexture
  private sheet!: Phaser.GameObjects.Image
  constructor(private session: Session) {
    super()
  }

  create() {
    this.surface = this.textures.createCanvas('world', 1440, 810)!
    this.sheet = this.add.image(0, 0, 'world').setOrigin(0)
    this.fit()
    this.scale.on('resize', this.fit, this)
  }
  private fit() {
    const { width, height } = this.scale

    const h = Math.max(650, Math.min(1152, Math.round((1440 * height) / width)))
    const w = Math.min(2200, Math.max(1440, Math.round((650 * width) / height)))
    // Reserve room for the instrument panel on short screens. The steepest
    // authored slope puts the lowest tyre 100 scene pixels below the centre.
    const panelTop = document.querySelector('footer')?.offsetTop ?? height
    this.base = Math.min(h * 0.685, (h * panelTop) / height - 116)
    this.drawnAt = -1
    this.surface.setSize(w, h)
    this.sheet.setSize(w, h).setDisplaySize(width, height)
  }
  update() {
    const c = this.surface.context,
      w = c.canvas.width
    const s = this.session.tick()
    const { position: local, distance: d, time: t } = s
    if ((this.session.paused || this.session.journal) && this.drawnAt === t) return
    this.drawnAt = t
    const base = this.base,
      tail = (w - 1440) * 0.5 + 329
    const lift = elevation(s.current.profile, local + 354)
    const ground = (x: number) => base + elevation(s.current.profile, local + x - tail) - lift
    sky(c, this.landscape, d, t, base, 155 * Math.tanh(lift / 155))
    const pose = trainPose(ground, tail, s)
    road(c, ground, d, pose.trackEnd)
    const pad = tail + op.padX
    if (s.previous)
      site(
        c,
        s.previous.block.kind === 'source',
        s.previous.complete,
        false,
        pad - (local + approach),
        base - lift,
      )
    site(
      c,
      s.current.kind === 'source',
      s.phase === 'result' || s.phase === 'plan',
      craneActive(s),
      pad + remaining(s),
      base - lift,
    )
    train(c, this.vehicles, ground, pose, s)
    foreground(c, this.landscape, d, t)
  }
}
