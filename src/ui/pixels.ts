// One square per pixel. All sprites inherit the same dark panel outline.
const art = {
  pause: '<path d="M3 2h4v12H3zM9 2h4v12H9z"/>',
  play: '<path d="M4 2h2v1h2v1h2v1h2v1h2v4h-2v1h-2v1H8v1H6v1H4z"/>',
  expand: '<path d="M1 1h6v2H3v4H1zM9 1h6v6h-2V3H9zM1 9h2v4h4v2H1zM13 9h2v6H9v-2h4z"/>',
  shrink: '<path d="M5 1h2v6H1V5h4zM9 1h2v4h4v2H9zM1 9h6v6H5v-4H1zM9 9h6v2h-4v4H9z"/>',
  close:
    '<path d="M2 2h2v2H2zM4 4h2v2H4zM6 6h4v4H6zM10 10h2v2h-2zM12 12h2v2h-2zM12 2h2v2h-2zM10 4h2v2h-2zM4 10h2v2H4zM2 12h2v2H2z"/>',
  marker: `
    <path d="M5 1h6v1h2v2h1v5h-2v2h-1v2H9v2H7v-2H5v-2H4V9H2V4h1V2h2Z"/>
    <path fill="#24344e" d="M6 4h4v4H6z"/>`,
  book: `
    <path d="M3 1h11v11H5v1h9v2H3v-1H2V2h1z"/>
    <path fill="#566780" d="M4 2h1v9H4zm2 2h6v2H6zM4 12h10v1H4z"/>
    <path fill="#ffad54" d="M9 9h3v6h-1v-1h-1v1H9z"/>`,
  flag: `
    <path fill="#131e34" d="M3 0h4v1h8v9H9V9H7v7H2V0z"/>
    <path fill="#d0dfeb" d="M3 1h2v14H3z"/>
    <path d="M5 1h4v1h5v7h-3V8H5z"/>
    <path fill="#ffffff70" d="M5 1h4v1h5v1H9V2H5z"/>
    <path fill="#57252944" d="M5 6h6v1h3v2h-3V8H5z"/>`,
  crate: `
    <path fill="#101d32" d="M1 2h14v1h1v11h-1v1H1v-1H0V3h1z"/>
    <path fill="#da7735" d="M1 3h14v10H1z"/>
    <path fill="#ffc16a" d="M1 3h14v2H1zM2 7h12v1H2z"/>
    <path fill="#945135" d="M1 5h14v1H1zM1 12h14v1H1z"/>
    <path fill="#3c465a" d="M3 3h2v11H3zM11 3h2v11h-2z"/>
    <path fill="#a8bcd0" d="M3 3h2v2H3zm8 0h2v2h-2zM3 12h2v1H3zm8 0h2v1h-2z"/>
    <path fill="#fff1d1" d="M6 7h4v3H6z"/>`,
  beacon: `
    <path fill="#9ebad5" d="M2 1h1v2H2zM1 3h1v2H1zM0 5h1v3H0zM1 8h1v2H1zM2 10h1v1H2zM13 1h1v2h-1zM14 3h1v2h-1zM15 5h1v3h-1zM14 8h1v2h-1zM13 10h1v1h-1z"/>
    <path fill="#ffb05b" d="M4 3h1v2H4zM3 5h1v3H3zM4 8h1v1H4zM11 3h1v2h-1zM12 5h1v3h-1zM11 8h1v1h-1z"/>
    <path fill="#eef5fb" d="M7 7h2v2h1v2h1v2h1v2h-2v-2H6v2H4v-2h1v-2h1V9h1zm0 3v2h2v-2z" fill-rule="evenodd"/>
    <path fill="#ff984b" d="M6 4h4v4H6z"/><path fill="#ffec94" d="M7 5h2v2H7z"/>`,
  source: `
    <path fill="#152339" d="M0 15V7h1V6h2V5h2V4h5V1h2v3h1v2h2v1h1v8z"/>
    <path fill="#ca6532" d="M1 8h14v6H1z"/>
    <path fill="#fff7df" d="M1 7h2V6h2V5h6v1h2v1h2v1H1z"/>
    <path fill="#593f42" d="M3 9h6v5H3zM10 9h4v4h-4z"/>
    <path fill="#ffcd68" d="M11 10h2v2h-2z"/>
    <path fill="#b3bfca" d="M4 10h4v1H4zm0 2h4v1H4z"/>`,
}
export function icon(name: keyof typeof art) {
  return `<svg class="icon ${name}" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" shape-rendering="crispEdges">${art[name]}</svg>`
}
