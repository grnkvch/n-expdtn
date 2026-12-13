import { advance, choose, decisionId, equip, type Expedition, type Gear } from './core/game'
import { encode, restore } from './core/save'
import { Hud } from './ui/hud'

const key = 'north-expd:session:1'
export class Session {
  state: Expedition
  paused: boolean
  journal = false
  canSave = true
  private last = performance.now()
  private lastSaved = 0
  private suspended = false
  private hud: Hud
  constructor() {
    let raw = null
    try {
      raw = localStorage.getItem(key)
    } catch {
      this.canSave = false
    }
    const loaded = restore(raw)
    this.state = loaded.state
    this.paused = loaded.paused
    this.hud = new Hud(this)
    this.save()
    // Hidden tabs may throttle timers. The monotonic clock catches up on return.
    window.setInterval(() => {
      if (document.hidden) this.tick()
    }, 1000)
    document.addEventListener('visibilitychange', () => {
      this.tick()
      this.save()
    })
    window.addEventListener('pagehide', () => {
      this.tick()
      this.save()
      this.suspended = true
    })
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        this.last = performance.now()
        this.suspended = false
      }
    })
  }
  private save() {
    if (!this.canSave) return
    try {
      localStorage.setItem(key, encode(this.state, this.paused))
      this.lastSaved = this.last
    } catch {
      this.canSave = false
    }
  }
  tick() {
    if (this.suspended) return this.state
    const now = performance.now(),
      before = decisionId(this.state)
    if (!this.paused && !this.journal) advance(this.state, (now - this.last) / 1000)
    this.last = now
    if (before !== decisionId(this.state) || now - this.lastSaved > 2000) this.save()
    this.hud.render()
    return this.state
  }
  submit(id: string, option: 0 | 1 | Gear) {
    this.tick()
    if (this.paused || this.journal) return
    if (typeof option === 'string') equip(this.state, id, option)
    else choose(this.state, id, option)
    this.save()
    this.hud.render()
  }
  toggle(book = false) {
    this.tick()
    if (book) this.journal = !this.journal
    else if (!this.journal) this.paused = !this.paused
    this.save()
    this.hud.render()
  }
}
