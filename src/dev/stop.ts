import './stop.css'
import { smoothstepSuspension, type Suspension } from '../view/suspension'
import { fourSecondStop, initial, type Calibration } from './braking'
import { original, preview, releaseAt, releaseMs, run } from './stopPreview'
import { chart } from './stopChart'

const byId = (id: string) => document.getElementById(id)!
const input = (id: string) => byId(id) as HTMLInputElement
const buttons = (id: string) => byId(id).querySelectorAll('button')
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const soft = {
  ...smoothstepSuspension, rebound: 0.08, settle: 0.38, release: releaseAt(500),
  roadVibration: false, engineVibration: false,
}
const presets: Record<string, Suspension> = {
  game: smoothstepSuspension, soft, flat: { ...soft, rebound: 0 },
}

type Settings = Suspension | Calibration
type Mode = 'three' | 'smoothstep'
const switches = ['engineVibration', 'roadVibration'] as const
const fields = [
  ['rise', 'Нарастание', 'с', 0.5, 3, 0.1, 'От начала торможения до постоянного замедления'],
  ['hold', 'Плато', 'с', 1, 10, 0.1, 'Продолжительность постоянного замедления'],
  ['fall', 'Ослабление', 'с', 0.5, 4, 0.1, 'Время до полного снятия торможения'],
  ['dip', 'Глубина кивка', '%', 0, 160, 1, 'Масштаб наклона при замедлении'],
  ['overshoot', 'Просадка сверх плато', '%', 0, 25, 1, 'Насколько первый кивок глубже наклона на плато'],
  ['lag', 'Задержка кивка', 'мс', 0, 250, 10, 'Запаздывание наклона и выравнивания'],
  ['heave', 'Вертикальный ход', '%', 0, 200, 1, 'Смещение кузова вверх и вниз'],
  ['rebound', 'Амплитуда отскока', '%', 0, 80, 1, 'Доля от основного кивка. При 0% кабина просто выравнивается'],
  ['release', 'Начало отскока', 'мс', 60, 1500, 1, 'Время до полной остановки'],
  ['settle', 'Возврат к покою', 'мс', 50, 900, 10, 'Время восстановления после отскока'],
] as const
type Field = typeof fields[number][0]
const factor = (key: Field) => key === 'settle' || key === 'lag' ? 1000 : 100
function display(s: Partial<Calibration & Suspension>, key: Field) {
  const value = s[key]!
  if (key === 'rise' || key === 'hold' || key === 'fall') return value
  return key === 'release' ? releaseMs(value) : Math.round(value * factor(key))
}
const quiet = (s: Settings) => 'rise' in s && !!s.quietBraking
const equal = (a: Settings, b: Settings) =>
  fields.every(([key]) => !(key in a) || display(a, key) === display(b, key)) &&
  switches.every((key) => a[key] === b[key]) && quiet(a) === quiet(b)

type Saved = { settings?: Partial<Calibration & Suspension>, custom?: Partial<Calibration & Suspension> }
function readSettings(value: Saved['settings'], defaults: Settings) {
  if (!value || switches.some((key) => typeof value[key] !== 'boolean')) return
  const out = { ...defaults }
  for (const [key, , , min, max, step] of fields) {
    if (!(key in defaults)) continue
    if (!Number.isFinite(value[key])) return
    const n = display(value, key)
    if (!(n >= min && n <= max) || Math.abs(n / step - Math.round(n / step)) > 1e-6) return
    Object.assign(out, { [key]: value[key] })
  }
  for (const key of switches) out[key] = value[key]!
  if ('rise' in out && typeof value.quietBraking === 'boolean') out.quietBraking = value.quietBraking
  return out
}

const storageKey = 'north-expd:stop-lab:2'
function read(key: string) {
  try { return JSON.parse(localStorage.getItem(key) || '{}') ?? {} }
  catch { return {} }
}
const saved = read(storageKey)
function restore(data: Saved | undefined, defaults: Settings) {
  return { settings: readSettings(data?.settings, defaults) ?? defaults, custom: readSettings(data?.custom, defaults) }
}
const trials = {
  three: restore(saved.three, initial),
  smoothstep: restore(saved.smoothstep ?? read('north-expd:stop-lab:1'), smoothstepSuspension),
}
let mode: Mode = saved.profile === 'smoothstep' ? 'smoothstep' : 'three'
let settings = trials[mode].settings
let lastRebound = trials.three.custom?.rebound || soft.rebound

const seek = input('seek')
const draft = byId('draft').querySelector('canvas')!
const reference = byId('original').querySelector('canvas')!
let camera = 'cab'
let compare = false
let full = true
let trial = run(settings)
let start = -trial.duration
let end = 1
let time = start
let rate = 1
let loop = true
let playing = false
let last = 0
let animation = 0
let updateChart: ReturnType<typeof chart>

function plot(restart = false) {
  trial = run(settings)
  start = full ? -Math.max(trial.duration + trial.leadIn, compare ? original.duration + original.leadIn : 0) : -2
  end = compare ? Math.max(trial.previewEnd, original.previewEnd) : trial.previewEnd
  seek.min = String(start)
  seek.max = String(end)
  time = restart ? start : clamp(time, start, end)
  const distance = trial.at(-trial.duration).remaining
  byId('summary').textContent = (trial.duration.toFixed(1) + ' с · ' + distance.toFixed(1) + ' пикс').replaceAll('.', ',')
  updateChart = chart(trial, start, end, compare, pauseAt)
}

function draw() {
  const frame = trial.frame(time)
  // Flex layout can give the two canvases slightly different subpixel widths.
  const { width, height } = draft.getBoundingClientRect()
  if (!width || !height) return
  preview(draft, frame, camera, width / height)
  if (compare) preview(reference, original.frame(time), camera, width / height)
  updateChart(time, frame)
  seek.value = String(time)
  seek.setAttribute('aria-valuetext', byId('clock').textContent!)
}

// Only remove floating-point drift at millisecond boundaries. Keep the
// intermediate times continuous, including individual 1/60 s steps.
function alignTime(t: number) {
  const ms = Math.round(t * 1000) / 1000
  return Math.abs(t - ms) < 1e-9 ? ms : t
}

function tick(now: number) {
  time = alignTime(time + Math.max(0, now - last) * rate / 1000)
  last = now
  if (time >= end) {
    if (loop) time = alignTime(start + (time - start) % (end - start))
    else return pauseAt(end)
  }
  draw()
  animation = requestAnimationFrame(tick)
}

function play(on: boolean) {
  cancelAnimationFrame(animation)
  playing = on
  byId('play').setAttribute('aria-label', on ? 'Пауза' : 'Воспроизвести')
  byId('play').title = (on ? 'Пауза' : 'Воспроизвести') + ' (пробел)'
  byId('playIcon').setAttribute('d', on ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M6 3l15 9L6 21z')
  if (playing) {
    if (time >= end) time = start
    last = performance.now()
    animation = requestAnimationFrame(tick)
  }
}

function pauseAt(t: number) {
  play(false)
  time = clamp(alignTime(t), start, end)
  draw()
}

function select(group: string, value: string) {
  for (const button of buttons(group)) button.setAttribute('aria-pressed', String(button.value === value))
}
function choices(group: string, value: string, apply: (v: string) => void) {
  select(group, value)
  for (const button of buttons(group)) button.onclick = () => {
    select(group, button.value)
    apply(button.value)
    draw()
  }
}
choices('camera', camera, (v) => {
  camera = v
  byId('preview').dataset.camera = v
})
choices('rate', String(rate), (v) => { rate = Number(v) })
choices('period', 'full', (v) => {
  full = v === 'full'
  plot(playing)
})
byId('compare').onclick = () => {
  compare = !compare
  byId('compare').setAttribute('aria-pressed', String(compare))
  byId('original').hidden = !compare
  plot()
  draw()
}
byId('loop').onclick = () => {
  loop = !loop
  byId('loop').setAttribute('aria-pressed', String(loop))
}
byId('restart').onclick = () => { time = start; play(true) }
byId('play').onclick = () => play(!playing)
byId('zero').onclick = () => pauseAt(0)
byId('back').onclick = () => pauseAt(time - 1 / 60)
byId('next').onclick = () => pauseAt(time + 1 / 60)
seek.onpointerdown = () => play(false)
seek.oninput = () => pauseAt(seek.valueAsNumber)
window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || byId('export').matches('[open]')) return
  if (event.target instanceof HTMLInputElement && event.target !== seek) {
    if (event.target.type === 'number' || event.code.startsWith('Arrow')) return
    if (event.target.type === 'checkbox' && event.code === 'Space') return
  }
  const id = { Space: 'play', KeyR: 'restart', Digit0: 'zero', ArrowLeft: 'back', ArrowRight: 'next' }[event.code]
  if (!id || (event.repeat && !event.code.startsWith('Arrow'))) return
  event.preventDefault()
  byId(id).click()
})
document.addEventListener('visibilitychange', () => { last = performance.now() })
new ResizeObserver(draw).observe(draft)

function refresh(edited = false, restart = false) {
  const active = trials[mode]
  active.settings = settings
  if (edited) active.custom = settings
  const three = mode === 'three'
  byId('timing').hidden = !three
  byId('tuningTitle').hidden = !three
  byId('fourSecond').setAttribute('aria-pressed', String(three && equal(settings, fourSecondStop)))
  byId('quietRow').hidden = !three
  input('quietBraking').checked = quiet(settings)
  input('quietBraking').disabled = !settings.engineVibration && !settings.roadVibration
  byId('presets').hidden = three
  byId('draftLabel').textContent = three ? 'Три фазы' : 'На стенде'
  input('dip').closest('.field')!.setAttribute('title', three
    ? 'Базовый кивок зависит от замедления и ограничен 120%. Ползунок меняет его глубину.'
    : byId('dipHint').textContent!)
  if (three && settings.rebound) lastRebound = settings.rebound
  byId('flat').setAttribute('aria-pressed', String(settings.rebound === 0))
  byId('flat').title = settings.rebound ? 'Убрать отскок' : 'Включить отскок ' + Math.round(100 * lastRebound) + '%'
  for (const [key] of fields) {
    const range = input(key)
    const row = range.closest('.field')!
    row.toggleAttribute('hidden', !(key in settings))
    if (!(key in settings)) continue
    const box = input(key + 'Number')
    const disabled = three && key === 'settle' && settings.rebound === 0
    box.disabled = range.disabled = disabled
    const value = display(settings, key)
    range.value = String(value)
    range.style.setProperty('--fill', 100 * (value - +range.min) / (+range.max - +range.min) + '%')
    if (box !== document.activeElement) box.value = String(value)
  }
  for (const key of switches) input(key).checked = settings[key]
  if (!three) select('presets', Object.keys(presets).find((key) => equal(presets[key], settings)) ?? '')
  const restore = active.custom && !equal(active.custom, settings)
  byId('reset').querySelector('span')!.textContent = restore ? 'Вернуть свои' : 'Сбросить'
  byId('reset').title = restore ? 'Вернуть последние ручные настройки' : 'Вернуть исходные параметры профиля'
  try {
    localStorage.setItem(storageKey, JSON.stringify({ profile: mode, ...trials }))
  } catch {
    byId('storage').textContent = 'Только в этой вкладке'
  }
  plot(restart || time === start)
  draw()
}

for (const [i, [key, label, unit, min, max, step, hint]] of fields.entries()) {
  const row = document.createElement('div')
  row.className = 'field'
  row.title = hint
  row.innerHTML = `
    <label for="${key}">${label}</label>
    <div class="number"><input type="number" id="${key}Number" min="${min}" max="${max}" step="${step}"
      aria-label="${label}, ${unit}" aria-describedby="${key}Hint"/>${unit}</div>
    <input type="range" id="${key}" min="${min}" max="${max}" step="${step}" aria-describedby="${key}Hint"/>
    <small id="${key}Hint">${hint}</small>`
  if (unit === 'с') {
    row.dataset.phase = String(i + 1)
    row.querySelector('label')!.dataset.number = row.dataset.phase
  }
  byId(unit === 'с' ? 'durations' : 'controls').append(row)
  const range = input(key)
  const box = input(key + 'Number')
  function change(n: number) {
    n = clamp(Number((Math.round(n / step) * step).toFixed(2)), min, max)
    const value = unit === 'с' ? n : key === 'release' ? releaseAt(n) : n / factor(key)
    settings = { ...settings, [key]: value }
    refresh(true)
  }
  range.oninput = () => change(range.valueAsNumber)
  box.oninput = () => {
    if (box.validity.valid && box.value !== '') change(box.valueAsNumber)
  }
  box.onblur = () => {
    if (box.value !== '' && !box.validity.valid) change(box.valueAsNumber)
    box.value = range.value
  }
  box.onkeydown = (e) => { if (e.key === 'Enter') box.blur() }
}
for (const key of switches) input(key).onchange = () => {
  settings = { ...settings, [key]: input(key).checked }
  refresh(true)
}
input('quietBraking').onchange = () => {
  if (!('rise' in settings)) return
  settings = { ...settings, quietBraking: input('quietBraking').checked }
  refresh(true)
}
select('profile', mode)
for (const button of buttons('profile')) button.onclick = () => {
  mode = button.value === 'three' ? 'three' : 'smoothstep'
  select('profile', mode)
  settings = trials[mode].settings
  refresh(false, playing)
}
for (const button of buttons('presets')) button.onclick = () => {
  settings = presets[button.value]
  refresh()
}
byId('fourSecond').onclick = () => {
  settings = fourSecondStop
  refresh(false, true)
}
byId('flat').onclick = () => {
  settings = { ...settings, rebound: settings.rebound ? 0 : lastRebound }
  refresh()
}
byId('reset').onclick = () => {
  const custom = trials[mode].custom
  settings = custom && !equal(custom, settings) ? custom : mode === 'three' ? initial : smoothstepSuspension
  refresh()
}

let feedback = 0
byId('copy').onclick = async () => {
  const text = JSON.stringify({ profile: mode, ...settings }, null, 2)
  try {
    await navigator.clipboard.writeText(text)
    const label = byId('copy').querySelector('span')!
    label.textContent = 'Скопировано'
    byId('copy').classList.add('copied')
    clearTimeout(feedback)
    feedback = window.setTimeout(() => {
      label.textContent = 'Скопировать настройки'
      byId('copy').classList.remove('copied')
    }, 1600)
  } catch {
    const dialog = byId('export') as HTMLDialogElement
    const area = dialog.querySelector('textarea')!
    area.value = text
    dialog.showModal()
    area.select()
  }
}
refresh()
play(true)
