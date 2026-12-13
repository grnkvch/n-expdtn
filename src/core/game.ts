import operation from '../../content/operation.json' with {type:'json'}
import {lengthOf} from '../world/profile.ts'
import {alternatives,block,nextSeed,type Block} from '../world/blocks.ts'

export const speed=128
export const windowSeconds=8
export type Expedition={
  time:number
  distance:number
  position:number
  current:Block
  previous:{block:Block,complete:boolean}|null
  seed:number
  leg:number
  loaded:boolean
  installed:number
  phase:'travel'|'choice'|'lift'|'result'
  elapsed:number
}
export function begin(seed=Math.floor(Math.random()*4294967296)):Expedition {
  return {time:0,distance:0,position:0,current:block('pass',false,0),previous:null,seed,leg:1,loaded:false,installed:0,phase:'travel',elapsed:0}
}
export function remaining(s:Expedition) {
  return lengthOf(s.current.profile)-s.position
}
export function progress(s:Expedition){
  return 1-remaining(s)/(lengthOf(s.current.profile)+(s.leg===1?0:900))
}
function depart(s:Expedition){
  s.previous={block:s.current,complete:s.phase==='result'}
  s.seed=nextSeed(s.seed)
  const profile=alternatives(s.current.profile,s.seed)[0]
  s.current=block(profile,s.loaded,s.seed>>>8)
  s.leg++
  s.position=-900
  s.phase='travel'
  s.elapsed=0
}

// A delayed click must belong to the same decision as the button that sent it.
export function choose(s:Expedition,leg:number,accept:boolean){
  if(s.leg!==leg||s.phase!=='choice')return
  if(!accept)depart(s)
  else { s.phase='lift';s.elapsed=0 }
}
export function advance(s:Expedition,seconds:number){
  if(!Number.isFinite(seconds)||seconds<=0)return
  s.time+=seconds
  while(seconds>0){
    const duration=s.phase==='travel'?remaining(s)/speed:
      (s.phase==='choice'?windowSeconds:s.phase==='lift'?operation.duration:3)-s.elapsed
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
      s.position=lengthOf(s.current.profile)
      s.phase='choice'
    }else if(s.phase==='choice'){
      choose(s,s.leg,true)
    }else if(s.phase==='lift'){
      if(s.loaded)s.installed++
      s.loaded=!s.loaded
      s.phase='result'
    }else depart(s)
  }
}
