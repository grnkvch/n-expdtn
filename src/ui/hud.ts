import {
  approach,
  deciding,
  decisionId,
  directions,
  nextBlock,
  itinerary,
  progress,
  remaining,
  windowSeconds,
  type Expedition,
} from '../core/game'
import { lengthOf } from '../world/profile'
import { region } from '../world/blocks'
import type { Session } from '../session'

const paths = {
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4l13 8-13 8z',
  expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  shrink: 'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  marker: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  crate: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v4',
  beacon: 'M7 21l5-12 5 12M9 17h6M9 6q-3 3 0 6m6-6q3 3 0 6M6 3q-6 6 0 12M18 3q6 6 0 12',
  flag: 'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  route:
    'M3 18a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M8 18h9a3 3 0 1 0 0-6H7a3 3 0 1 1 0-6h9M16 6a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0',
  clock: 'M12 5v7l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  book: 'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 18q0-2 2-2h13M8 7h7M8 10h5',
  close: 'M5 5l14 14M5 19 19 5',
}
function icon(key: keyof typeof paths) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${key === 'pause' ? 3.8 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
}
const logo = `<svg viewBox="0 0 60 46" class="mark" aria-hidden="true"><circle cx="43" cy="12" r="8" fill="#ffac5c"/><path fill="#fffcf2" d="M0 40 25 3l14 21 4-5 16 21H46L26 12l-9 16 9-6 11 18H23l-2-6-6 6Z"/></svg>`
const el = (id: string) => document.getElementById(id)!
function label(id: string, value: string) {
  const target = el(id)
  if (target.textContent !== value) target.textContent = value
}
function status(s: Expedition) {
  switch (s.phase) {
    case 'choice':
      return 'На подходе'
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
  private lastMode = ''
  constructor(private session: Session) {
    document.body.insertAdjacentHTML(
      'beforeend',
      `
      <header>
        <div class="brand">${logo}NORTH<span>EXPD</span></div>
        <div class="region">${icon('marker')}<strong id="area"></strong></div>
        <nav>
          <button id="book" aria-label="Бортжурнал" title="Бортжурнал">${icon('book')}</button>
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
      <dialog id="journal" aria-labelledby="log-title">
        <div class="row"><h2 id="log-title">Бортжурнал</h2><button id="close" aria-label="Закрыть">${icon('close')}</button></div>
        <p id="summary"></p>
        <p id="gear"></p>
        <ol id="history"></ol>
        <p>Экипаж едет сам. Выбирайте маршрут и доставляйте радиомаяки на посты. Через 8 секунд экипаж выполнит выделенное действие.</p>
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
      label('area', region(s.current.profile))
      label('site', s.current.name)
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
    label('left', Math.ceil(remaining(s) / 16) + ' м')
    el('fill').style.width = progress(s) * 100 + '%'
  }
  private prompt(s: Expedition) {
    const root = el('decision'),
      id = decisionId(s),
      plan = s.phase === 'plan'
    const delivery = s.phase === 'choice'
    let title = '',
      detail = '',
      gear = '',
      buttons: string[] = []
    if (delivery) {
      title = s.loaded ? 'Здесь нужен маяк' : 'Найден радиомаяк'
      detail = s.loaded
        ? 'Экипаж установит маяк и подключит пост к сети.'
        : s.queued
          ? 'Дальше по маршруту — «' + region(s.queued) + '».'
          : 'Экипаж погрузит маяк для следующего поста.'
      buttons = [s.loaded ? 'Установить' : 'Погрузить', 'Проехать мимо']
    } else {
      title = plan ? 'Куда ехать дальше?' : 'Путь от склада'
      detail = plan
        ? 'Выберите прибор и путь к следующему складу.'
        : 'Выбранный путь начнётся после остановки.'
      if (plan) {
        gear = `<div class="devices">
          <button id="radio" aria-pressed="${s.gear === 'radio'}">Радио · точки</button>
          <button id="radar" aria-pressed="${s.gear === 'radar'}">Радар · рельеф</button>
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
    root.classList.toggle('routing', !delivery)
    root.innerHTML = `
      <div class="row"><small>${s.phase === 'fork' ? 'Развилка' : s.current.name}</small><span class="counter">${icon('clock')}<b id="seconds"></b> с</span></div>
      <h2>${title}</h2>
      <p>${detail}</p>${gear}
      <div class="actions"><button class="primary" id="yes">${buttons[0]}</button><button id="no">${buttons[1]}</button></div>
      <div id="timer"></div>`
    el('yes').onclick = () => this.session.submit(id, 0)
    el('no').onclick = () => this.session.submit(id, 1)
    if (plan) {
      el('radio').onclick = () => this.session.submit(id, 'radio')
      el('radar').onclick = () => this.session.submit(id, 'radar')
    }
  }
}
