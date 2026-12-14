import {
  approach,
  deciding,
  decisionId,
  directions,
  nextBlock,
  itinerary,
  windowSeconds,
  type Expedition,
} from '../core/game'
import { lengthOf } from '../world/profile'
import { region, type Block } from '../world/blocks'
import type { Session } from '../session'

import { icon } from './pixels'
import { routePosition } from './route'
import tractor from './tractor.svg'

const el = (id: string) => document.getElementById(id)!
function label(id: string, value: string) {
  const target = el(id)
  if (target.textContent !== value) target.textContent = value
}
function landmark(block?: Block) {
  if (!block) return icon('flag')
  return icon(block.kind === 'source' ? 'source' : 'beacon')
}
function status(s: Expedition) {
  switch (s.phase) {
    case 'choice':
      return 'На подходе'
    case 'fork':
      return 'Путь от склада'
    case 'brake':
      return s.ride < itinerary(s).brake ? 'К площадке' : 'Торможение'
    case 'bypass':
      return 'Проезжаем мимо'
    case 'lift':
      return s.loaded ? 'Установка' : 'Погрузка'
    case 'result':
      return 'Груз на борту'
    case 'plan':
      return 'Маяк работает'
    default:
      return 'В пути'
  }
}

export class Hud {
  private lastLeg = 0
  private lastDistance = -1
  private lastMode = ''
  constructor(private session: Session) {
    document.body.insertAdjacentHTML(
      'beforeend',
      `
      <header>
        <div class="brand"><img src="${import.meta.env.BASE_URL}mark.svg" alt="">NORTH<span>EXPD</span></div>
        <div class="region">${icon('marker')}<strong id="area"></strong></div>
        <nav>
          <button id="book" aria-label="Бортжурнал" title="Бортжурнал">${icon('book')}</button>
          <button id="pause" aria-label="Пауза" title="Пауза">${icon('pause')}</button>
          <button id="full" aria-label="Во весь экран" title="Во весь экран">${icon('expand')}</button>
        </nav>
      </header>
      <footer>
        <div class="destination">
          ${icon('flag')}
          <div><small id="status"></small><strong id="site"></strong></div>
        </div>
        <div class="track" role="group" aria-label="Маршрут">
          <div class="scale">
            <div id="range"></div>
            <div id="ticks"></div>
            <div class="stop" id="past">
              <span class="landmark"></span>
              <span class="caption" id="origin"></span>
            </div>
            <div class="stop" id="next">
              <span class="landmark"></span>
              <span class="caption"><span class="sr">До точки </span><b id="left"></b></span>
            </div>
            <img class="tractor" src="${tractor}" alt="Автопоезд">
          </div>
        </div>
        <div class="details">
          <div class="stat">${icon('crate')}<div><small>Платформа</small><b id="cargo"></b></div></div>
          <div class="stat">${icon('beacon')}<div><small>Маяки</small><b id="count"></b></div></div>
        </div>
      </footer>
      <section id="decision" aria-label="Решение экипажа" hidden></section>
      <div id="paused" hidden><button class="primary" id="resume">${icon('play')} Продолжить</button></div>
      <dialog id="journal" aria-labelledby="log-title">
        <div class="row"><h2 id="log-title">Бортжурнал</h2><button id="close" aria-label="Закрыть">${icon('close')}</button></div>
        <p id="summary"></p>
        <p id="gear"></p>
        <ol id="history"></ol>
        <p>Экипаж едет сам. Выбирайте маршрут и доставляйте радиомаяки на посты. Через 8 секунд экипаж выберет выделенное действие. Чтобы проехать без остановки, нажмите «Проехать мимо».</p>
        <small id="storage"></small>
      </dialog>
      <span id="warning" hidden>Сохранение недоступно</span>
      <aside id="rotate"><div class="phone"></div>Поверните телефон горизонтально</aside>
    `,
    )
    const journal = el('journal') as HTMLDialogElement
    el('book').onclick = () => {
      session.toggle(true)
      const s = session.state
      label(
        'summary',
        `Участок ${s.leg} · Пройдено ${Math.round(s.distance / 16)} м · Маяков в сети ${s.installed}`,
      )
      label(
        'gear',
        s.gear === 'radio' ? 'Радио показывает названия точек.' : 'Радар показывает длину участков и рельеф.',
      )
      label('storage', session.canSave ? 'Прогресс сохранён в этом браузере' : 'Сохранение недоступно')
      el('history').replaceChildren(
        ...s.log.map((entry) => {
          const li = document.createElement('li')
          li.textContent = entry
          return li
        }),
      )
      journal.showModal()
    }
    el('close').onclick = () => journal.close()
    journal.onclose = () => session.toggle(true)
    el('pause').onclick = el('resume').onclick = () => session.toggle()
    el('full').hidden = !document.fullscreenEnabled
    el('full').onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        el('full').hidden = true
      }
    }
    document.onfullscreenchange = () => {
      const active = !!document.fullscreenElement
      const btn = el('full')
      btn.innerHTML = icon(active ? 'shrink' : 'expand')
      btn.title = active ? 'Выйти из полноэкранного режима' : 'Во весь экран'
      btn.setAttribute('aria-label', btn.title)
    }
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        session.toggle()
      }
    })
  }
  render() {
    const { state: s, paused } = this.session
    el('warning').hidden = this.session.canSave
    const key = decisionId(s) + paused + s.gear
    const decide = deciding(s)
    if (this.lastMode !== key) {
      this.lastMode = key
      label('cargo', s.loaded ? 'Радиомаяк' : 'Свободна')
      label('count', String(s.installed))
      el('pause').innerHTML = icon(paused ? 'play' : 'pause')
      el('pause').title = paused ? 'Продолжить' : 'Пауза'
      el('pause').setAttribute('aria-label', el('pause').title)
      el('paused').hidden = !paused
      el('decision').hidden = !decide || paused
      if (decide) {
        this.prompt(s)
      }
    }
    if (decide) {
      label('seconds', String(Math.ceil(windowSeconds - s.elapsed)))
      el('timer').style.transform = 'scaleX(' + (1 - s.elapsed / windowSeconds) + ')'
    }
    label('status', paused ? 'Пауза' : status(s))
    if (this.lastLeg !== s.leg) {
      label('area', region(s.current.profile))
      label('site', s.current.name)
      label('origin', s.previous?.block.name ?? 'Старт')
      el('past').querySelector('.landmark')!.innerHTML = landmark(s.previous?.block)
      el('next').querySelector('.landmark')!.innerHTML = landmark(s.current)
    }
    if (this.lastDistance !== s.distance || this.lastLeg !== s.leg) {
      this.lastDistance = s.distance
      this.lastLeg = s.leg
      const route = routePosition(s)
      label('left', route.metres + ' м')
      for (const id of ['past', 'next', 'ticks', 'range'] as const) {
        el(id).style.transform = 'translateX(' + route[id] + '%)'
      }
      el('past').style.opacity = String(route.pastOpacity)
    }
  }
  private prompt(s: Expedition) {
    const root = el('decision'),
      id = decisionId(s),
      plan = s.phase === 'plan'
    const delivery = s.phase === 'choice'
    let gear = '',
      buttons: string[] = []
    if (delivery) {
      buttons = [s.loaded ? 'Установить маяк' : 'Погрузить маяк', 'Проехать мимо']
    } else {
      if (plan) {
        gear = `<div class="devices">
          <button id="radio" aria-pressed="${s.gear === 'radio'}">Радио<span>Точки</span></button>
          <button id="radar" aria-pressed="${s.gear === 'radar'}">Радар<span>Рельеф</span></button>
        </div>`
      }
      buttons = directions(s).map((profile) => {
        const terrain = { pass: 'Подъём', ridge: 'Холмы', coast: 'Долина' }[profile]
        const note =
          s.gear === 'radio'
            ? nextBlock(s, profile, !plan).name
            : terrain + ' · ' + Math.round((lengthOf(profile) + approach) / 16) + ' м'
        return region(profile) + '<span>' + note + '</span>'
      })
    }
    root.dataset.mode = s.phase
    root.innerHTML = `
      ${gear}
      <div class="counter" aria-label="До решения экипажа">
        <b id="seconds"></b>с
        <span id="timer"></span>
      </div>
      <div class="actions" aria-live="polite">
        <button class="primary" id="yes">${buttons[0]}</button>
        <button id="no">${buttons[1]}</button>
      </div>`
    el('yes').onclick = () => this.session.submit(id, 0)
    el('no').onclick = () => this.session.submit(id, 1)
    if (plan) {
      for (const device of ['radio', 'radar'] as const) {
        el(device).onclick = () => {
          this.session.submit(id, device)
          if (decisionId(this.session.state) === id) el(device).focus({ preventScroll: true })
        }
      }
    }
  }
}
