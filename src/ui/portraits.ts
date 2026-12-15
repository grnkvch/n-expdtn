// Three 48×44 portraits at the same scale. Stepped contours keep the
// embroidery, hat bands and fur hood sharp even on the compact journal page.
const faces = {
  driver: `
    <path d="M12 12h24v15h-3v5h-5v3h-9v-3h-4v-5h-3z" fill="#794039"/>
    <path fill="#f3ae77" d="M16 12h16v6h2v5h-3v4h-5v3h-4v-3h-5v-5h-2v-5h1z"/>
    <path fill="#ce7552" d="M16 14h4v11h-3v-4h-2v-5h1zm9 4h2v3h2v2h-4z"/>
    <path fill="#533234" d="M15 20h3v3h3v2h2v-2h6v1h2v-3h2v7h-3v4h-3v2h-6v-2h-3v-3h-3z"/>
    <path fill="#9f6550" d="M18 25h2v4h2v2h-2v-2h-2zm7 4h2v2h-2z"/>
    <path d="M23 26h6v1h-6zM18 16h6v2h-6zm10 0h5v2h-5zM21 19h2v2h-2zm8 0h2v2h-2z"/>
    <path d="M11 20V9h2V6h4V4h12v2h4v3h2v3h4v3H18v5z"/>
    <path fill="#524652" d="M13 11V8h4V6h12v2h3v3z"/>
    <path fill="#ee7e33" d="M13 11h20v2H13z"/>
    <path fill="#ffd88b" d="M22 8h4v3h-4z"/>
    <path d="M11 16h6v8h-6z"/><path fill="#797281" d="M12 17h3v5h-3z"/>
    <path d="M11 28h5v3h3v3h3v3h-4v-3h-4v-2h-3zm20 1h5v3h-3v2h-3v3h-4v-4h3v-2h2z"/>
  `,
  engineer: `
    <path d="M8 29V13h2V8h4V5h5V3h10v2h5v3h4v6h2v15h-3v5h-7v2H17v-2h-6v-5z"/>
    <path fill="#c5832e" d="M10 27V14h2V9h4V7h5V5h7v2h5v3h3v5h2v13h-3v4H14v-5z"/>
    <path fill="#f1d49b" d="M11 25v-9h2v-6h5V7h11v2h5v5h3v12h-3v5h-5v3H18v-3h-4v-6z"/>
    <path fill="#fff0c8" d="M13 13v-3h5V8h4v3h-4v3h-3v5h-3v-6zm16-3h4v5h-2v-3h-2zm5 11h3v5h-3zm-19 5h3v4h-3z"/>
    <path fill="#b79768" d="M11 20h3v6h3v5h-3v-4h-3zm17 10h5v2h-5z"/>
    <path d="M17 14h13v3h3v9h-3v4h-4v2h-6v-3h-3v-4h-2v-8h2z"/>
    <path fill="#d7895d" d="M18 15h11v3h2v7h-3v4h-7v-2h-3v-4h-1v-5h1z"/>
    <path fill="#f7b984" d="M20 16h8v3h2v4h-3v4h-6v-3h-2v-5h1z"/>
    <path fill="#66433c" d="M16 20v-6h3v-2h9v2h2v3h-4v-2h-5v3h-3v2z"/>
    <path d="M18 19h4v1h-4zm8 0h4v1h-4zm-6 2h2v2h-2zm7 0h2v2h-2z"/>
    <path fill="#ac6046" d="M24 22h2v3h-2zm-2 5h5v1h-5z"/>
    <path fill="#b36b43" d="M17 32h14v3H17z"/>
  `,
  navigator: `
    <path d="M11 13h23v5h2v11h-3v5h-5v2H15v-5h-4z"/>
    <path fill="#8d4733" d="M13 17h20v10h-3v3h-3v3h-9v-4h-5z"/>
    <path fill="#dc845d" d="M16 15h15v9h-2v4h-3v3h-6v-2h-2v-3h-2z"/>
    <path fill="#ffcb92" d="M17 17h11v7h-2v4h-6v-2h-2v-3h-1z"/>
    <path d="M16 17h5v1h-5zm7 0h5v1h-5zm2 2h2v2h-2zm-7 0h2v2h-2z"/>
    <path fill="#a44d41" d="M20 25h5v1h-5zm1-4h2v2h-2z"/>
    <path fill="#ed805e" d="M25 22h3v1h-3zm-8 0h3v1h-3z"/>
    <path d="M10 16v-6h3V7h4V5h3V2h7v3h4v2h3v3h2v6z"/>
    <path fill="#3a6797" d="M12 13v-3h3V8h4V6h10v2h3v2h2v3z"/>
    <path fill="#a0dcdd" d="M12 12h22v3H12zm9-9h5v3h-5z"/>
    <path fill="#eaffeb" d="M14 12h4v3h-4zm6 0h4v3h-4zm6 0h4v3h-4z"/>
    <path d="M30 15h5v10h-5z"/><path fill="#516b86" d="M31 17h3v6h-3z"/>
    <path fill="#583036" d="M30 24h4v3h-2v3h3v4h-2v5h-4v-5h2v-3h-2v-4h1z"/>
    <path fill="#eb7b37" d="M12 27h5v3h10v-2h4v5h-5v2H15v-3h-3zm17 8h5v2h-5z"/>
  `,
}

export type Role = keyof typeof faces
export const roles: Record<Role, string> = {
  driver: 'Механик-водитель',
  engineer: 'Инженер',
  navigator: 'Штурман-радист',
}

export function portrait(role: Role) {
  const [coat, dark, light, count] = (
    {
      driver: ['#e97437', '#943e2d', '#ffae5d', 1],
      engineer: ['#ffbb36', '#b46827', '#ffe486', 2],
      navigator: ['#4382b2', '#23466e', '#86cbdf', 3],
    } as const
  )[role]
  return `<svg aria-hidden="true" viewBox="0 0 48 44" fill="#182538" shape-rendering="crispEdges">
  <path fill="#486883" d="M0 0H48V44H0Z"/>
  <path fill="#91b6ce" d="M0 14H4V12H8V15H12V18H19V12H30V16H35V13H38V10H41V7H44V10H46V12H48V44H0Z"/>
  <path fill="#d0e3e5" d="M0 13H4V11H8V14H11V17H8V15H6V14H4V16H0ZM35 13H38V10H41V7H44V10H46V12H48V15H45V13H43V11H41V13H39V16H35Z"/>
  <path fill="#63849e" d="M0 21H4V19H7V22H10V24H36V21H40V19H43V17H48V40H0Z"/>
  <path fill="#adccda" d="M0 27H8V29H40V27H46V25H48V44H0Z"/>
  <path fill="#e0f5f6" d="M3 4h2v1H3zM8 8h1v1H8zm30-5h2v1h-2zM4 23h2v1H4zm39-3h2v1h-2zM0 30h7v2H0zm43 0h5v1h-5z"/>
  <path d="M3 44v-6h2v-4h4v-3h4v-5h20v4h5v2h4v3h3v9Z"/>
  <path fill="${dark}" d="M5 44v-6h2v-3h4v-3h4v-4h16v4h6v2h4v3h2v7Z"/>
  <path fill="${coat}" d="M6 44v-5h2v-3h4v-3h5v-2h14v2h5v3h3v8z"/>
  <path fill="${light}" d="M8 36h5v-2h4v2h-3v2H8zm23-3h4v2h-4z"/>
  <path d="M14 36h2v8h-2zm9-4h2v12h-2zm11 4h2v8h-2zM5 39h8v5H5z"/>
  <path fill="#fff6d2" d="M17 38h5v2h-5zm9 0h7v2h-7z"/>
  ${faces[role]}
  <rect x="36" y="35" width="7" height="9" rx="1"/>
  ${Array.from({ length: count }, (_, i) => `<rect x="37" y="${36 + i * 3}" width="5" height="2" fill="#fff3cb"/>`).join('')}
  </svg>`
}
