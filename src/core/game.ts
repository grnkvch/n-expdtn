import operation from '../../content/operation.json' with {type:'json'}
import {lengthOf, type Profile} from '../world/profile.ts'

export const speed=128
export type Expedition={
  time:number
  distance:number
  position:number
  profile:Profile
  loaded:boolean
  installed:number
  phase:'travel'|'lift'|'result'
  elapsed:number
}
export function begin():Expedition {
  return {time:0,distance:0,position:0,profile:'pass',loaded:false,installed:0,phase:'travel',elapsed:0}
}
export function remaining(s:Expedition) {
  return lengthOf(s.profile)-s.position
}
export function advance(s:Expedition,seconds:number){
  s.time+=seconds
  while(seconds>0){
    const duration=s.phase==='travel'?remaining(s)/speed:(s.phase==='lift'?operation.duration:3)-s.elapsed
    const step=Math.min(seconds,duration)
    seconds-=step
    s.elapsed+=step
    if(s.phase==='travel'){
      s.distance+=step*speed
      s.position+=step*speed
    }
    if(step<duration)break
    s.elapsed=0
    if(s.phase==='travel'){
      s.position=lengthOf(s.profile)
      s.phase='lift'
    }else if(s.phase==='lift'){
      if(s.loaded)s.installed++
      s.loaded=!s.loaded
      s.phase='result'
    }else{
      s.position=-900
      s.profile=s.loaded?'ridge':'pass'
      s.phase='travel'
    }
  }
}
