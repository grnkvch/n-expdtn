import { box, halo, oval, path, type Ctx } from './paint'
import { sections, type Sprites } from './vehicles'

import {crane} from './operation'
import type {Expedition} from '../core/game'

export function train(c:Ctx,art:Sprites,ground:(x:number)=>number,tail:number,s:Expedition){
  const {distance:d, time:t}=s
  const cars=sections.map(({x,w})=>{
    const cx=tail+x, half=w/2-65, y0=ground(cx-half),y1=ground(cx+half)
    return {cx,cy:(y0+y1)/2,angle:Math.atan2(y1-y0,2*half),w}
  })
  for(const {cx,w} of cars){
    for(let x=cx-w/2;x<=cx+w/2;x+=9)oval(c,x,ground(x)+1,27,4,'#4857802b')
  }
  for(let i=1;i<cars.length;i++){
    const a=cars[i-1],b=cars[i]
    const x=a.cx+a.w/2-12,y=b.cx-b.w/2+12
    const start=a.cy-30+Math.sin(a.angle)*a.w/2, end=b.cy-30-Math.sin(b.angle)*b.w/2
    const link='M'+x+' '+start+'L'+y+' '+end
    path(c,link,null,'#242435',11);path(c,link,null,'#746e72',4)
    path(c,'M'+x+' '+start+'Q'+(x+y)/2+' '+(Math.max(start,end)+24)+' '+y+' '+end,null,'#282536',4)
    oval(c,(x+y)/2,(start+end)/2,6,7,'#635c66','#222234',2)
  }
  for(const [i,{cx,cy,w,angle}] of cars.entries()){
    c.save();c.translate(cx,cy);c.rotate(angle)
    if(i===2){
      path(c,'M141 -56L349 -49L306 -2L141 -48Z','#ffeaab42')
      halo(c,162,-51,44,'#ffcf684d')
      halo(c,35,-135,25,'#ff9d34'+(Math.sin(t*5)>0?'72':'22'))
    }
    c.drawImage(art.bodies[i],-220,-184,440,204)
    if(i===0)crane(c,s)
    c.restore()
    for(const side of [-1,1])for(const axle of [-1,1]){
      const x=cx+side*(w/2-65)+axle*22.5
      c.save(); c.translate(x,ground(x)-20);c.rotate(d/20.5)
      c.drawImage(art.tyre,-23,-23,46,46);c.restore()
      for(let j=0;s.phase==="travel"&&j<5;j++){
        const u=(j*.2+d/71)%1,px=x-10-u*47
        oval(c,px,ground(px)-2-4*Math.sin(j*51+u*3),2+u*6,2,'#e9ecf270')
      }
    }
  }
}
