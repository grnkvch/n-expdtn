import { original, type Frame, type Run } from './stopPreview'

const byId = (id: string) => document.getElementById(id)!
const number = (n: number, digits = 2) => (Math.abs(n) < 0.005 ? 0 : n).toFixed(digits).replace('.', ',').replace('-', '−')
const signed = (n: number) => (n >= 0.005 ? '+' : '') + number(n)
const speedY = (v: number) => 100 - v

function scale(id: string, bottom: number, top: number) {
  byId(id).replaceChildren(...[0, 1, 2, 3, 4].map((i) => {
    const label = document.createElement('span')
    label.textContent = number(top + (bottom - top) * i / 4, 0)
    return label
  }))
}

// Redraw the SVG tracks only on edits. The same time coordinate drives all
// three markers, the seek control and both views of the train.
export function chart(run: Run, start: number, end: number, compare: boolean, jump: (time: number) => void) {
  const x = (t: number) => (t - start) / (end - start)
  const span = 4 * Math.ceil(Math.max(run.peak, compare ? original.peak : 0) / 2)
  const accelerationY = (a: number) => -100 * a / span
  scale('speedScale', 0, 100)
  scale('accelScale', -span, 0)
  const phases = [...run.phases]
  if (!phases.length) phases.push({ start: -run.duration, end: 0, label: 'Smoothstep' })
  const boundaries = phases.map((p) => p.start)
  const times = Array.from({ length: 361 }, (_, i) => start + (end - start) * i / 360)
  // Capture the exact joins and the peak of even a 50 ms recovery on a long run.
  const keys = [...boundaries, ...run.poseTimes, 0]
  if (compare) keys.push(...original.phases.map((p) => p.start), ...original.poseTimes)
  times.push(...keys.filter((t) => t >= start && t <= end))
  for (let ms = -200; ms <= 200; ms += 5) times.push(ms / 1000)
  times.sort((a, b) => a - b)
  const trial = times.map(run.frame)
  const stock = compare ? times.map(original.frame) : []
  const offsets = trial.concat(stock).map((f) => f.offset)
  const top = Math.max(0.6, ...offsets) + 0.3
  const bottom = Math.min(-1, ...offsets) - 0.3
  const noseY = (v: number) => 100 * (top - v) / (top - bottom)
  function path(id: string, frames: Frame[], y: (frame: Frame) => number) {
    const points = frames.map((f, i) => (x(times[i]) * 900).toFixed(2) + ' ' + y(f).toFixed(2))
    byId(id).setAttribute('d', points.length ? 'M' + points.join('L') : '')
  }
  path('gameSpeed', stock, (s) => speedY(s.speed))
  path('gameAccel', stock, (s) => accelerationY(s.acceleration))
  path('baseline', stock, (s) => noseY(s.offset))
  path('speedPath', trial, (s) => speedY(s.speed))
  path('accelPath', trial, (s) => accelerationY(s.acceleration))
  path('curve', trial, (s) => noseY(s.offset))
  byId('neutral').setAttribute('d', 'M0 ' + noseY(0) + 'H900')
  byId('stopMark').style.left = x(0) * 100 + '%'

  const tabs = byId('phases')
  const bands = byId('bands')
  tabs.replaceChildren()
  bands.replaceChildren()
  const labels = phases.map(({ label }, i) => run.phases.length ? (i + 1) + ' · ' + label : label)
  phases.forEach((phase, i) => {
    if (phase.end <= start) return
    const from = Math.max(phase.start, start)
    const tab = document.createElement('button')
    const band = document.createElement('div')
    for (const el of [tab, band]) {
      el.dataset.phase = String(i + 1)
      el.style.left = x(from) * 100 + '%'
      el.style.width = (x(phase.end) - x(from)) * 100 + '%'
    }
    const label = document.createElement('span')
    label.textContent = phase.label
    if (run.phases.length) tab.append(String(i + 1))
    tab.append(label)
    tab.title = labels[i] + ' · ' + signed(from) + ' с'
    tab.setAttribute('aria-label', tab.title)
    tab.onclick = () => jump(from)
    tabs.append(tab)
    bands.append(band)
  })
  const step = start === -2 ? 0.5 : Math.ceil(-start / 4)
  const ticks = [start]
  for (let t = -step * Math.floor(-start / step); t < 0; t += step) {
    if (t - start >= step * 0.7) ticks.push(t)
  }
  ticks.push(0, end)
  byId('ticks').replaceChildren(...ticks.map((t) => {
    const label = document.createElement('span')
    label.textContent = t === 0 ? 'СТОП' : (t > 0 ? '+' : '') + String(t).replace('.', ',').replace('-', '−') + ' с'
    label.style.left = x(t) * 100 + '%'
    if (t === 0) label.dataset.stop = ''
    return label
  }))
  byId('chartHint').textContent = compare ? 'Тонкие линии — в игре' : 'Потяните график для перемотки'

  let previous = -2
  return (time: number, frame: Frame) => {
    const phase = phases.findIndex((p) => time >= p.start && time < p.end)
    const active = time >= 0 ? phases.length : phase
    if (active !== previous) {
      previous = active
      byId('phaseLabel').textContent = labels[active] ?? (time < 0 ? 'До торможения' : 'Стоянка')
      for (const el of document.querySelectorAll<HTMLElement>('[data-phase]')) {
        el.classList.toggle('active', +el.dataset.phase! === active + 1)
      }
    }
    byId('clock').textContent = signed(time) + ' с'
    byId('speed').textContent = number(frame.speed) + ' пикс/с'
    byId('acceleration').textContent = number(frame.acceleration) + ' пикс/с²'
    byId('offset').textContent = signed(frame.offset) + ' пикс'
    byId('cursor').parentElement!.style.setProperty('--x', x(time) * 100 + '%')
    byId('speedDot').style.top = speedY(frame.speed) + '%'
    byId('accelDot').style.top = accelerationY(frame.acceleration) + '%'
    byId('noseDot').style.top = noseY(frame.offset) + '%'
  }
}
