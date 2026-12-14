import { lighting } from './headlights'
import { box, gradient, halo, layer, oval, path, type Ctx } from './paint'
const ink = '#222637',
  steel = '#545263',
  light = '#ded9cc',
  gold = '#ce672d'
function grille(c: Ctx, x: number, y: number, w: number, h: number) {
  box(c, x - 1, y - 1, w + 2, h + 2, '#e0d5c8', 1)
  box(c, x, y, w, h, ink, 1)
  for (let k = 2; k < h; k += 3) box(c, x + 1, y + k, w - 2, 1, '#797482')
}
function glass(c: Ctx, x: number, y: number, w: number, h: number) {
  box(c, x - 2, y - 2, w + 4, h + 4, '#b5aaa6', 3)
  box(c, x, y, w, h, '#39303b', 2, ink, 2)
  box(c, x + 3, y + 3, w - 6, h - 6, gradient(c, y, h, '#9c5039', '#ffb34e', '#ffdf8c'), 1)
  box(c, x + 4, y + 4, 4, h - 7, '#633d3b99')
  box(c, x + w - 10, y + 3, 7, h - 6, '#91433377')
  box(c, x + 10, y + h - 8, 8, 6, '#8b4738')
  if (w > 35) {
    box(c, x + w - 24, y + h - 10, 11, 8, '#9c553a')
    box(c, x + 17, y + 4, 12, 2, '#ffdf92')
    box(c, x + w * 0.6, y + 1, 2, h - 2, '#5f4742')
  }
  halo(c, x + w / 2, y + h / 2, w * 0.78, '#ff912440')
}
function bolts(c: Ctx, x: number, y: number, n: number, step: number) {
  for (let i = 0; i < n; i++) box(c, x + i * step, y, 1.6, 1.6, '#4e4654')
}
function stencil(c: Ctx, x: number, y: number, label: string, size: number) {
  c.fillStyle = '#504d56'
  c.font = '900 ' + size + 'px sans-serif'
  c.fillText(label, x, y)
}
// Steady corner lamps are baked into the body. The brighter brake light
// is drawn separately over the lower rear lens when the train slows.
function marker(c: Ctx, x: number, y: number, rear = false) {
  box(c, x - 5, y - 3.5, 10, 7, ink, 2)
  box(c, x - 3.5, y - 2, 7, 4, rear ? '#ee3422' : '#f78b21', 1)
  halo(c, x, y, 14, rear ? '#ff371c80' : '#ffae308c')
  halo(c, x, y, 7, rear ? '#ff4327d9' : '#ffa52ddb')
  box(c, x - 2.5, y - 1.5, 5, 2.5, rear ? '#ffae78' : '#fff1aa', 1)
}
function frame(c: Ctx, w: number) {
  box(c, -w / 2, -44, w, 22, gradient(c, -44, 22, steel, ink, '#363542'), 4, ink, 2)
  box(c, -w / 2 + 4, -34, w - 8, 3, '#756b6c')
  box(c, -w / 2 + 5, -28, w - 10, 8, ink)
  const span = w / 2 - 102
  box(c, -span + 4, -34, 2 * span - 8, 21, steel, 2, ink, 2)
  for (let i = -span + 7; i < span - 9; i += 21) box(c, i, -32, 17, 16, '#424050', 1, ink)
  for (const s of [-1, 1]) {
    box(c, s * (w / 2 - 65) - 49, -43, 98, 30, '#171c2a', 10, ink, 2)
    c.save()
    c.scale(s, 1)
    c.translate(w / 2 - 65, 0)
    path(c, 'M-54 -21L-49 -38L-39 -45H36L46 -40L54 -20H49L40 -32L33 -36H-36L-44 -32L-48 -20Z', steel, ink, 2)
    path(c, 'M-50 -34L-41 -44H36L46 -38', null, '#91898a', 1.5)
    c.restore()
  }
}
function tractor(c: Ctx) {
  // Exhaust stack behind the engine compartment.
  box(c, -121, -122, 8, 29, steel, 1, ink, 2)
  box(c, -119, -119, 2, 20, '#a0958a')
  box(c, -123, -124, 12, 4, '#454453', 1, ink)
  for (const x of [-105, -71]) box(c, x, -112, 29, 26, steel, 4, ink, 2)
  box(c, -118, -105, 88, 16, '#9b9390', 3, ink, 2)
  box(c, -114, -107, 68, 4, '#f2e9d9', 2)
  box(c, -139, -94, 99, 53, gradient(c, -95, 58, '#f8a94d', gold, '#8e3c2d'), 4, ink, 2.5)
  box(c, -134, -89, 89, 2, '#ffbf67')
  for (const x of [-130, -84, -53]) box(c, x, -86, 1, 36, '#89472d')
  box(c, -146, -79, 9, 21, steel, 2, ink, 2)
  grille(c, -126, -76, 28, 18)
  path(
    c,
    'M-86 -97L-75 -115H12L22 -124H83L109 -79L130 -72L141 -59V-33H118L102 -46H-87Z',
    gradient(c, -123, 88, '#fff0d7', '#d6d0c9', '#9d969a'),
    ink,
    2.6,
  )
  path(c, 'M-86 -53 H11L27 -43H-86Z', gold)
  box(c, -80, -110, 58, 3, '#fff5df')
  box(c, -51, -111, 56, 68, '#c8c1bb', 2, '#625d65', 1.3)
  box(c, -47, -107, 49, 64, gradient(c, -103, 63, '#e8e1d1', '#b0a7a7'), 1)
  grille(c, -41, -94, 34, 22)
  grille(c, -81, -77, 22, 14)
  box(c, -8, -70, 7, 3, ink, 1)
  box(c, -46, -42, 49, 19, steel, 1, ink, 2)
  for (let i = 0; i < 3; i++) box(c, -43, -40 + i * 6, 43, 3, '#918885')
  path(c, 'M12 -117H85L109 -76L64 -78L13 -89Z', ink, ink, 2)
  path(
    c,
    'M17 -113H35V-88L17 -92ZM40 -113H61L73 -82L40 -87ZM66 -113H82L101 -80L78 -82Z',
    gradient(c, -114, 36, '#753d36', '#ed9445', '#ffdd86'),
  )
  path(c, 'M44 -86V-98L49 -97L50 -102Q45 -111 55 -109L57 -103L55 -101L61 -97L64 -86Z', '#7c4533')
  path(c, 'M68 -112L84 -83L81 -91L75 -112Z', '#ffefb790')
  path(c, 'M6 -116L14 -127H84L94 -117Z', '#87838a', ink, 2)
  path(c, 'M10 -123L16 -128H84L88 -124Z', '#fff8e9')
  path(c, 'M12 -87V-45M38 -84V-51M74 -78L81 -57M105 -72H129', null, '#776e71')
  box(c, 16, -78, 8, 3, steel, 1)
  bolts(c, 16, -59, 3, 11)
  box(c, 109, -62, 35, 26, steel, 2, ink, 2)
  grille(c, 113, -48, 27, 9)
  box(c, 132, -57, 10, 8, '#ffffe0', 1, '#ffd473', 2)
  box(c, 114, -56, 7, 7, '#fff4bc', 1)
  box(c, 119, -33, 29, 9, ink, 2)
  box(c, 123, -32, 24, 3, '#756b65')
  box(c, -13, -160, 2, 45, ink)
  box(c, -15, -139, 6, 23, steel, 1, ink)
  oval(c, -12, -161, 2, 2, ink)
  box(c, 29, -137, 12, 10, '#ee7324', 2, ink, 1.5)
  box(c, 27, -130, 16, 4, ink)
  box(c, 32, -136, 5, 6, '#ffdf82')
  halo(c, 35, -133, 18, '#ffb73190')
  halo(c, 71, -93, 47, '#ffb53c40')
  marker(c, -133, -89, true)
  marker(c, 80, -121)
  stencil(c, 48, -60, '01', 13)
}
function habitat(c: Ctx) {
  for (const x of [-139, -65, 82]) {
    box(c, x, -126, 46, 18, steel, 2, ink, 2)
    box(c, x + 4, -128, 38, 4, '#bfb9b2', 1, ink)
    grille(c, x + 5, -122, 28, 9)
  }
  box(c, 141, -154, 2, 48, ink)
  oval(c, 142, -154, 2, 2, ink)
  box(c, 149, -133, 4, 24, steel, 1, ink)
  path(
    c,
    'M-183 -51V-98L-168 -114H166L183 -98V-44H75L60 -38H-61L-80 -45H-176Z',
    gradient(c, -114, 75, '#f9efdc', '#dad4c9', '#b6afb1'),
    ink,
    2.6,
  )
  path(c, 'M-180 -63H180V-46H81L68 -39H-66L-82 -46H-180Z', gradient(c, -64, 22, '#e48939', '#a1472d'))
  path(c, 'M-53 -64H55L34 -39H-31Z', '#b7b0ab')
  path(c, 'M-169 -112H167L173 -106H-174Z', '#fff9e9')
  box(c, -172, -103, 342, 2, '#a9a2a4')
  box(c, -173, -65, 345, 2, '#f5dec1')
  for (const x of [-169, -108, -55, 54, 157]) {
    box(c, x, -102, 1.6, 53, '#706b71')
    box(c, x + 2, -101, 1, 51, '#f4eadd')
    for (const y of [-99, -70, -58]) box(c, x - 1, y, 3, 4, steel)
  }
  glass(c, -151, -95, 28, 23)
  glass(c, -39, -94, 65, 24)
  glass(c, 73, -94, 57, 24)
  grille(c, -94, -86, 24, 13)
  box(c, 33, -59, 14, 12, '#989197', 1, '#756c72')
  for (const x of [-184, 174]) box(c, x, -100, 9, 51, steel, 2, ink, 2)
  marker(c, -180, -95, true)
  marker(c, 179, -95)
  marker(c, 179, -57)
  bolts(c, -35, -52, 6, 10)
  stencil(c, -92, -53, 'N–02', 8)
}
function platform(c: Ctx) {
  box(c, -151, -55, 302, 15, steel, 2, ink, 2)
  box(c, -149, -54, 298, 4, '#b5afab')
  for (const x of [-146, -93, -40, 13, 66, 119]) {
    box(c, x, -50, 25, 8, '#df7731')
    for (let k = 0; k < 3; k++) c.fillRect(x + 2 + k * 8, -49, 1, 4)
    path(c, 'M' + (x + 2) + ' -42l5 -8h5l-5 8Zm11 0l5 -8h5l-5 8Z', '#423941')
  }
  box(c, -142, -74, 37, 18, steel, 2, ink, 2)
  box(c, -144, -76, 40, 4, '#9d9694', 1, ink)
  box(c, -128, -73, 5, 17, ink)
  box(c, -105, -65, 60, 10, steel, 2, ink, 2)
  box(c, -96, -72, 42, 8, '#7b635a', 2, ink, 2)
  box(c, -22, -66, 40, 10, ink, 2)
  bolts(c, -19, -63, 5, 7)
  // Tie-down eye for the stowed hook.
  path(c, 'M3 -66V-73L6 -78H12L15 -73V-66', null, ink, 3)
  box(c, 4, -71, 10, 4, steel)
  box(c, 127, -71, 14, 14, steel, 1, ink, 2)
  marker(c, 147, -47)
}
function tyre(c: Ctx) {
  oval(c, 0, 0, 20, 20, '#1a1c29')
  for (let i = 0; i < 24; i++) {
    box(c, -1.9, -21, 3.8, 4, '#222331', 0.6)
    c.rotate(Math.PI / 12)
  }
  oval(c, 0, 0, 17.7, 17.7, '#373645', '#474552')
  oval(c, 0, 0, 11, 11, '#837b7b', '#232230', 2)
  oval(c, 0, 0, 7.5, 7.5, '#494754', '#b1a69d', 1.2)
  for (let i = 0; i < 6; i++) {
    oval(c, 0, 6, 1, 1, '#c0af9b')
    c.rotate(Math.PI / 3)
  }
  oval(c, 0, 0, 3.6, 3.6, '#8e8382', ink)
  box(c, -1, -17, 2, 4, '#77717a')
}
export const sections = [
  { x: 0, w: 300, paint: platform, rear: { x: -151, y: -47 } },
  { x: 361, w: 366, paint: habitat, rear: { x: -180, y: -57 } },
  { x: 716, w: 284, paint: tractor, rear: { x: -142, y: -68 } },
]
export function sprites() {
  return {
    lights: lighting(),
    bodies: sections.map(({ paint, w, rear }) =>
      layer(
        440,
        204,
        (c) => {
          c.translate(220, 184)
          frame(c, w)
          paint(c)
          box(c, rear.x - 4, rear.y - 6, 8, 12, ink, 2)
          box(c, rear.x - 3, rear.y - 5, 6, 10, '#ac3028', 1)
          halo(c, rear.x, rear.y, 13, '#ff321680')
          box(c, rear.x - 2, rear.y - 4, 4, 5, '#ff9561', 1)
        },
        2,
      ),
    ),
    tyre: layer(
      46,
      46,
      (c) => {
        c.translate(23, 23)
        tyre(c)
      },
      2,
    ),
  }
}
export type Sprites = ReturnType<typeof sprites>
