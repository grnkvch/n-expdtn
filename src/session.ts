import {advance,begin,choose} from './core/game'
import {Hud} from './ui/hud'

export class Session {
  state=begin()
  paused=false
  private last=performance.now()
  private hud=new Hud(this)
  tick(){
    const now=performance.now()
    if (!this.paused)advance(this.state,(now-this.last)/1000)
    this.last=now
    this.hud.render()
    return this.state
  }
  submit(leg:number,yes:boolean){
    this.tick()
    if(!this.paused)choose(this.state,leg,yes)
    this.hud.render()
  }
  toggle(){
    this.tick()
    this.paused=!this.paused
    this.hud.render()
  }
}
