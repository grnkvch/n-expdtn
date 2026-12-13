import sites from '../../content/sites.json' with { type: 'json' }
import type { Profile } from './profile.ts'

export const routes = Object.keys(sites) as Profile[]
export type Block = { profile: Profile; name: string; kind: 'source' | 'target' }
export function block(profile: Profile, loaded: boolean, variant: number): Block {
  const kind = loaded ? 'target' : 'source'
  return { profile, kind, name: sites[profile][kind][variant % 2] }
}
export const region = (profile: Profile) => sites[profile].area
export function alternatives(last: Profile, seed: number) {
  const options = routes.filter((p) => p !== last)
  if ((seed >>> 16) % 2) options.reverse()
  return options
}
export function nextSeed(seed: number) {
  return (Math.imul(1664525, seed) + 1013904223) >>> 0
}
