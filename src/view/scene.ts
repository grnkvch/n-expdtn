import type { Session } from '../session'
import op from '../../content/operation.json' with {type:'json'}
import Phaser from 'phaser'
import {elevation} from '../world/profile.ts'
import {foreground, road, scenery, sky} from './landscape'
import {sprites} from './vehicles'
import {train} from './train'

import {remaining} from '../core/game'
import {site} from './operation'

export class PolarScene extends Phaser.Scene {
  private landscape=scenery()
  private vehicles=sprites()
  private surface!: Phaser.Textures.CanvasTexture
  private sheet!: Phaser.GameObjects.Image
  constructor(private session:Session){super()}

  create(){
    this.surface=this.textures.createCanvas('world',1440,810)!
    this.sheet=this.add.image(0,0,'world').setOrigin(0)
    this.fit()
    this.scale.on('resize',this.fit,this)

  }
  private fit(){
    const {width,height}=this.scale
    const ratio=Math.min(1.6,Math.max(1.25,width/height))
    const h=Math.max(650,Math.min(1152,Math.round(1440*height/width)))
    const w=ratio===1.6?Math.min(1920,Math.max(1440,Math.round(h*width/height))):1440
    this.surface.setSize(w,h)
    this.sheet.setSize(w,h).setDisplaySize(width,height)
  }
  update(){
    const c=this.surface.context,w=c.canvas.width,h=c.canvas.height
    const s=this.session.tick()
    const {position:local,distance:d,time:t}=s
    const base=h*.685, tail=(w-1440)*.5+329
    const lift=elevation(s.current.profile,local+354)
    const ground=(x:number)=>base+elevation(s.current.profile,local+x-tail)-lift
    sky(c,this.landscape,d,t,base,lift)
    road(c,ground,d,tail)
    const pad=tail+op.padX
    if(s.previous)site(c,s.previous.block.kind==='source',s.previous.complete,false,pad-(local+900),base-lift)
    site(c,s.current.kind==='source',s.phase==='result',s.phase==='lift',pad+remaining(s),base-lift)
    train(c,this.vehicles,ground,tail,s)
    foreground(c,this.landscape,d,t)
  }
}
