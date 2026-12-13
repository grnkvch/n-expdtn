import Phaser from 'phaser'
import {elevation} from '../world/profile.ts'
import {foreground, road, scenery, sky} from './landscape'
import {sprites} from './vehicles'
import {train} from './train'

import {advance,begin} from '../core/game'
import {site,stationX} from './operation'

export class PolarScene extends Phaser.Scene {
  private landscape=scenery()
  private vehicles=sprites()
  private surface!: Phaser.Textures.CanvasTexture
  private sheet!: Phaser.GameObjects.Image
  private start=0
  private gameState=begin()

  create(){
    this.surface=this.textures.createCanvas('world',1440,810)!
    this.sheet=this.add.image(0,0,'world').setOrigin(0)
    this.fit()
    this.scale.on('resize',this.fit,this)
    this.start=performance.now()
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
    const now=performance.now(), s=this.gameState
    advance(s,(now-this.start)/1000)
    this.start=now
    const {position:local,distance:d,time:t}=s
    const base=h*.685, tail=(w-1440)*.5+329
    const lift=elevation(s.profile,local+354)
    const ground=(x:number)=>base+elevation(s.profile,local+x-tail)-lift
    sky(c,this.landscape,d,t,base,lift)
    road(c,ground,d,tail)
    site(c,s,stationX(s,tail),base-lift)
    train(c,this.vehicles,ground,tail,s)
    foreground(c,this.landscape,d,t)
  }
}
