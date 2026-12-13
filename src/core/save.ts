import { block, routes, type Block } from '../world/blocks.ts'
import { lengthOf } from '../world/profile.ts'
import { approach, begin, inMotion, limit, type Expedition } from './game.ts'

export function encode(state: Expedition, paused: boolean) {
  return JSON.stringify({ version: 1, state, paused })
}
function validBlock(b: Block) {
  return (
    b &&
    routes.includes(b.profile) &&
    ['source', 'target'].includes(b.kind) &&
    [0, 1].some((i) => block(b.profile, b.kind === 'target', i).name === b.name)
  )
}

function valid(s: Expedition) {
  if (
    !s ||
    !validBlock(s.current) ||
    !['travel', 'choice', 'lift', 'result', 'plan', 'fork'].includes(s.phase)
  )
    return false
  if (s.previous !== null && (!validBlock(s.previous.block) || typeof s.previous.complete !== 'boolean'))
    return false
  if (
    ![s.distance, s.elapsed, s.time].every((n) => Number.isFinite(n) && n >= 0) ||
    ![s.leg, s.installed, s.seed].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    s.leg < 1 ||
    s.installed > s.leg ||
    s.seed > 4294967295
  )
    return false
  if (
    typeof s.loaded !== 'boolean' ||
    !['radio', 'radar'].includes(s.gear) ||
    (s.gear === 'radar' && !s.installed) ||
    (s.queued !== null && !routes.includes(s.queued))
  )
    return false
  if (!Array.isArray(s.log) || s.log.length > 8 || s.log.some((t) => typeof t !== 'string' || t.length > 150))
    return false
  const end = lengthOf(s.current.profile)
  if (
    !Number.isFinite(s.position) ||
    s.position < -approach ||
    s.position > end ||
    (!inMotion(s) && s.position !== end) ||
    limit(s) < 0
  )
    return false
  if (s.phase === 'plan' && (!s.installed || s.loaded)) return false
  const complete = s.phase === 'result' || s.phase === 'plan'
  return s.loaded === (complete ? s.current.kind === 'source' : s.current.kind === 'target')
}
export function restore(raw: string | null) {
  if (raw) {
    try {
      const data = JSON.parse(raw)
      if (data?.version === 1 && typeof data.paused === 'boolean' && valid(data.state)) {
        return { state: data.state as Expedition, paused: data.paused as boolean }
      }
    } catch {
      /* A partial local write cannot resume a transfer safely. */
    }
  }
  return { state: begin(), paused: false }
}
