import {progress, remaining, windowSeconds} from '../core/game'
import {region} from '../world/blocks'
import type {Session} from '../session'

const paths={
  pause:'M8 5v14M16 5v14',
  play:'M6 4l13 8-13 8z',
  expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  shrink:'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  marker:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  crate:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v4',
  beacon:'M7 21l5-12 5 12M9 17h6M9 6q-3 3 0 6m6-6q3 3 0 6M6 3q-6 6 0 12M18 3q6 6 0 12',
  flag:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  route:'M3 18a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M8 18h9a3 3 0 1 0 0-6H7a3 3 0 1 1 0-6h9M16 6a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0',
  clock:'M12 5v7l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  book:'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 18q0-2 2-2h13M8 7h7M8 10h5',
  close:'M5 5l14 14M5 19 19 5'
}
function icon(key:keyof typeof paths) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${key==='pause'?3.8:1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
}
const logo=`<svg viewBox="0 0 60 46" class="mark" aria-hidden="true"><circle cx="43" cy="12" r="8" fill="#ffac5c"/><path fill="#fffcf2" d="M0 40 25 3l14 21 4-5 16 21H46L26 12l-9 16 9-6 11 18H23l-2-6-6 6Z"/></svg>`
const el=(id:string)=>document.getElementById(id)!
function label(id:string,value:string){
  const target=el(id)
  if(target.textContent!==value)target.textContent=value
}
export class Hud {
  private lastMode=''
  constructor(private session:Session){
    document.body.insertAdjacentHTML('beforeend',`
      <header>
        <div class="brand">${logo}NORTH<span>EXPD</span></div>
        <div class="region">${icon('marker')}<strong id="area"></strong></div>
        <nav>
          <button id="pause" aria-label="Пауза" title="Пауза">${icon('pause')}</button>
          <button id="full" aria-label="Во весь экран" title="Во весь экран">${icon('expand')}</button>
        </nav>
      </header>
      <footer>
        <div class="destination"><small id="status"></small><strong id="site"></strong></div>
        <div class="track">
          <div class="track-label"><span>До точки</span><b id="left"></b></div>
          <div class="line"><div id="fill"></div>${icon('flag')}</div>
        </div>
        <div class="details">
          <div class="stat">${icon('crate')}<div><small>Платформа</small><b id="cargo"></b></div></div>
          <div class="stat">${icon('beacon')}<div><small>Маяки</small><b id="count"></b></div></div>
        </div>
      </footer>
      <section id="decision" hidden aria-live="polite"></section>
      <div id="paused" hidden><button class="primary" id="resume">${icon('play')} Продолжить</button></div>
      <aside id="rotate"><div class="phone"></div>Поверните телефон горизонтально</aside>
    `)
    el('pause').onclick=el('resume').onclick=()=>session.toggle()
    el('full').hidden=!document.fullscreenEnabled
    el('full').onclick=async()=>{
      try {
        if(document.fullscreenElement)await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {el('full').hidden=true}
    }
    document.onfullscreenchange=()=>{
      const active=!!document.fullscreenElement
      const btn=el('full')
      btn.innerHTML=icon(active?'shrink':'expand')
      btn.title=active?'Выйти из полноэкранного режима':'Во весь экран'
      btn.setAttribute('aria-label',btn.title)
    }
    window.addEventListener('keydown',e=>{
      if(e.code==='Space'&&!e.repeat&&!(e.target instanceof HTMLButtonElement)){
        e.preventDefault();session.toggle()
      }
    })
  }
  render(){
    const {state:s,paused}=this.session
    const key=s.leg+s.phase+paused
    const decide=s.phase==='choice'
    if(this.lastMode!==key){
      this.lastMode=key
      label('area',region(s.current.profile))
      label('site',s.current.name)
      label('status',paused?'Пауза':s.phase==='travel'?'В пути':decide?'На стоянке':s.phase==='lift'?
        (s.loaded?'Установка':'Погрузка'):(s.loaded?'Груз на борту':'Маяк работает'))
      label('cargo',s.loaded?'Радиомаяк':'Свободна')
      label('count',String(s.installed))
      el('pause').innerHTML=icon(paused?'play':'pause')
      el('pause').title=paused?'Продолжить':'Пауза'
      el('pause').setAttribute('aria-label',el('pause').title)
      el('paused').hidden=!paused
      el('decision').hidden=!decide||paused
      if(decide){
        const leg=s.leg,action=s.loaded?'Установить':'Погрузить'
        el('decision').innerHTML=`
          <div class="row"><small>${s.current.name}</small><span class="counter">${icon('clock')}<b id="seconds"></b> с</span></div>
          <h2>${s.loaded?'Здесь нужен маяк':'Найден радиомаяк'}</h2>
          <p>${s.loaded?'Экипаж установит маяк и подключит пост к сети.':'Экипаж погрузит маяк для следующего поста.'}</p>
          <div class="actions"><button class="primary" id="yes">${action}</button><button id="no">Проехать мимо</button></div>
          <div id="timer"></div>`
        el('yes').onclick=()=>this.session.submit(leg,true)
        el('no').onclick=()=>this.session.submit(leg,false)
      }
    }
    if(decide){
      label('seconds',String(Math.ceil(windowSeconds-s.elapsed)))
      el('timer').style.transform='scaleX('+(1-s.elapsed/windowSeconds)+')'
    }
    label('left',Math.ceil(remaining(s)/16)+' м')
    el('fill').style.width=progress(s)*100+'%'
  }
}
