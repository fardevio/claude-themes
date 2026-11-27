// Tashkent as voxel art: two floating dioramas in the bottom corners, the chat column clear.
// Left: Hotel Uzbekistan with its arched sunscreen grid, and Chorsu Bazaar's blue dome
// ringed by arches, with market stalls and poplars. Right: a madrasa in the manner of
// Kukeldash, its tiled portal, blue domes and minarets, and the TV Tower behind it.
// Light mode is a clear autumn day, dark mode the same city at night, windows lit.
//
// Every moving part rests in place in the plain markup, so the scene is finished with
// motion off, and nothing changes faster than once every few seconds.

import { A, arch, boundsOf, castShadows, domeProfile, polygon, project, rect, render, ring, seeded, turned, type Box, type ClassOf, type Shade, type Tone } from './voxel'

type Paint = readonly [day: string, night: string]

// Voxel materials: each gets a top, front and side shade, by day and by night.
export const MATERIALS: Record<string, Paint> = {
  hotel: ['#ece5d6', '#4a5174'],
  'hotel-niche': ['#a3957c', '#1d2135'],
  concrete: ['#d9d1c1', '#454b6a'],
  glass: ['#86a7bd', '#ffd27a'],
  'glass-dim': ['#86a7bd', '#3f4a6e'],
  lit: ['#93abbd', '#ffcf73'],
  dome2: ['#46a6de', '#296c9e'],
  drum: ['#f5f2ea', '#666d8e'],
  brick: ['#ddb98e', '#7b6172'],
  'brick-dark': ['#c09670', '#5c4a5e'],
  'tile-blue': ['#2a7fc1', '#1e5888'],
  'tile-teal': ['#1ea5a2', '#177578'],
  niche: ['#1d4778', '#111a39'],
  door: ['#7a5434', '#ffcf78'],
  tower: ['#eef2f6', '#7d89a6'],
  'tower-band': ['#7d97b0', '#55688a'],
  pod: ['#5b9bcb', '#3b78a9'],
  // Soviet panel slabs, cream
  'fill-a': ['#e0d2b6', '#3e4467'],
  'fill-a2': ['#d8c8aa', '#3b4262'],
  'fill-a3': ['#e7dcc7', '#41476a'],
  // Tashkent-modernism concrete with a sunscreen grille
  'fill-b': ['#d9d1c1', '#3b4060'],
  // brick apartment blocks, terracotta
  'fill-c': ['#cda893', '#573c48'],
  // panel slabs with a mosaic on the gable end
  'fill-d': ['#ddd0b4', '#3e4262'],
  'roof-b': ['#d0c3a9', '#262b45'],
  'roof-red': ['#bc8b78', '#4a2e36'],
  roof: ['#d8cdb6', '#2e3353'],
  'pod-lit': ['#8fb4cf', '#ffd27a'],
  chorsu: ['#5cbcb0', '#2f7f88'],
  'chorsu-rib': ['#eef6f4', '#8aa1ab'],
  'tv-blue': ['#2f6fb5', '#2a5590'],
  'base-dark': ['#4a4f63', '#1a1d2c'],
  chime: ['#eadfc8', '#5b5774'],
  circus: ['#2f8fdc', '#22568c'],
  'circus-wall': ['#f3f0e8', '#5c6283'],
  'city-glass': ['#6aa2cc', '#2a4870'],
  'chime-trim': ['#cdbb9b', '#433f58'],
  clock: ['#fbf7ee', '#ffe6a3'],
  adobe: ['#eee2c9', '#5f5266'],
  'adobe-trim': ['#d8c6a4', '#4a3f52'],
  wood: ['#8a5a36', '#4a3530'],
  lamp: ['#f3ead0', '#ffd27a'],
  'flag-blue': ['#1eb5e4', '#17769a'],
  'flag-green': ['#1eb53a', '#147a29'],
  marble: ['#f5f2ec', '#6c7396'],
  'marble-niche': ['#b8b1a3', '#7d6655'],
  granite: ['#9b5c4b', '#4f3137'],
  bronze: ['#71603f', '#4d4436'],
  beacon: ['#e8402f', '#ff5242'],
  // the plov kazan: black iron, a worn rim, golden rice with carrot, and the fire under it
  iron: ['#3d3836', '#25222f'],
  'iron-rim': ['#5c5450', '#36313f'],
  plov: ['#dc9e3e', '#86663a'],
  carrot: ['#e8702a', '#8e4c33'],
  'carrot-y': ['#f2c449', '#8e7a3a'],
  meat: ['#7a482c', '#3f2a2a'],
  garlic: ['#f3ecdc', '#8a8698'],
  fire: ['#5c3b2f', '#ff9a3c'],
  gold: ['#e9b949', '#ffcf5a'],
  leaf: ['#5c9a3a', '#2a4a38'],
  'leaf-light': ['#7cb84c', '#365c43'],
  poplar: ['#4f8a36', '#264534'],
  trunk: ['#7a5a3a', '#3a2c2a'],
  'awning-r': ['#d9503b', '#8a3a3a'],
  'awning-w': ['#f6efdf', '#6e6880'],
}

// Short class names keep the SVG under the engine's size limit: each material is one letter,
// so `hotel` becomes `A`, and its top, front and side shades `At`, `Af` and `As`. Past the
// last letter, codes are `k` and a letter.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijlmnpqruvwxyz'
const CODES = new Map(
  Object.keys(MATERIALS).map((key, i) => {
    const letter = LETTERS[i] ?? (LETTERS[i - LETTERS.length] === undefined ? undefined : `k${LETTERS[i - LETTERS.length]}`)

    if (letter === undefined) {
      throw new Error(`tashkent scene: more materials than short codes; "${key}" has none`)
    }

    return [key, letter]
  }),
)

function code(key: string): string {
  const found = CODES.get(key)

  if (found === undefined) {
    throw new Error(`tashkent scene: no material named "${key}"`)
  }

  return found
}

const cl = (key: string, shade: Tone) => `${code(key)}${shade}`

// Flat colors for the ground, the windows and the clouds, by day and by night.
const SKY: Record<string, Paint> = {
  street: ['#dcc7a6', '#241f38'],
  blk: ['#f4ecdc', '#2c2945'],
  park: ['#bcd88f', '#203a39'],
  plaza: ['#ecd9b8', '#35304f'],
  bank: ['#a8cf7e', '#1d3537'],
  water: ['#8cc4e4', '#173b64'],
  fw: ['#bdbcb6', '#232842'],
  fwl: ['#bdbcb6', '#ffd27a'],
  cloud: ['#ffffff', '#2c3868'],
  'cloud-shade': ['#dbe8f3', '#222c56'],
  cshadow: ['#2a3a56', '#000000'],
  shadow: ['#3a4a66', '#000000'],
}

function mix(hex: string, toward: number, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16)
  const channel = (shift: number) => {
    const v = (n >> shift) & 255

    return Math.round(v + (toward - v) * amount)
  }

  return `#${[16, 8, 0].map(s => channel(s).toString(16).padStart(2, '0')).join('')}`
}

/** Materials used by round solids, which take two extra tones: a highlight and a deep shade. */
const ROUND = new Set(['chorsu', 'chorsu-rib', 'drum', 'marble', 'tile-blue', 'tile-teal', 'brick', 'glass', 'circus', 'circus-wall', 'pod', 'pod-lit', 'iron', 'iron-rim', 'plov', 'carrot', 'carrot-y', 'meat', 'garlic', 'fire'])

function paintCss(): string {
  // The sun sits to the upper right: tops brightest, sides (+x) facing it, fronts (+y) in shade.
  const shades = (key: string, base: string, night: boolean) => {
    const top = mix(base, 255, night ? 0.1 : 0.16)
    const side = night ? mix(base, 0, 0.12) : base
    const front = mix(base, 0, night ? 0.3 : 0.16)
    const c = code(key)

    const round = ROUND.has(key) ? `.${c}h{fill:${mix(base, 255, night ? 0.2 : 0.34)}}.${c}d{fill:${mix(base, 0, night ? 0.45 : 0.3)}}` : ''

    return `.${c}f{fill:${front}}.${c}t{fill:${top}}.${c}s{fill:${side}}${round}`
  }
  const flat = (key: string, color: string) => `.${key}{fill:${color};stop-color:${color}}`
  const mode = (index: 0 | 1) =>
    Object.entries(MATERIALS)
      .map(([key, paint]) => shades(key, paint[index], index === 1))
      .join('') + Object.entries(SKY).map(([key, paint]) => flat(key, paint[index])).join('')

  return (
    // a soft outline on the edges of each shape, darker at night. The stroke is painted under the
    // fill, so the fill hides the seams between faces of the same color and only outer edges show.
    `${mode(0)}.k>path{stroke:#2d2640;stroke-opacity:.28;stroke-width:1;stroke-linejoin:round;paint-order:stroke}` + `.k>.w,${['roof','roof-b','roof-red','fill-a','fill-a2','fill-a3','fill-b','fill-c','fill-d'].map(k => `.k>.${code(k)}t`).join(',')}{stroke-opacity:.1}` + `.k>.rib{fill:none;stroke:#eef6f4;stroke-opacity:.85;stroke-width:.7;paint-order:normal}.k>.shadow{stroke:none;opacity:.2}.cshadow{opacity:.1}.night{opacity:0}` +
    `@media (prefers-color-scheme: dark){${mode(1)}.k>path{stroke:#05070f;stroke-opacity:.5}.k>.rib{stroke:#8aa1ab;stroke-opacity:.7}.k>.shadow{opacity:.1}.night{opacity:1}.day{opacity:0}}`
  )
}

// Motion, after the Kvartal theme: the clouds drift for the first 6 to 8 minutes of a session,
// the beacon and the windows for about a quarter hour, and then everything rests where it started, so the scene costs nothing once it goes still.
// Each part's last frame matches its plain markup, so nothing jumps when it stops. Offsets
// are classes, not inline styles, which the app's sanitizer may strip.
const MOTION_CSS = [
  // each cloud's loop is in cloudCss(): it drifts off to the right, comes straight back in
  // from the left and stops where it began
  // the beacon breathes between two close reds, 150 breaths, and ends lit
  '@keyframes tk-glow{0%,100%{opacity:1}50%{opacity:.78}}',
  '.tk-beacon{animation:tk-glow 6s ease-in-out 150}',
  // a few hotel windows switch off and on again, a whole step at a time, and end on
  '@keyframes tk-window{0%,55%,100%{opacity:1}65%,88%{opacity:.2}}',
  '.tk-window{animation:tk-window 40s steps(1) 22}',
  '.tk-w0{animation-delay:-7s}.tk-w1{animation-delay:-19s}',
  // with Reduce Motion on, everything holds still from the start
  '@media (prefers-reduced-motion: reduce){.tk-cloud,.tk-beacon,.tk-window{animation:none}}',
].join('')

// ---------- trees ----------

function poplar(x: number, y: number, h: number): Box[] {
  return [
    { x, y, z: 0, w: 1, d: 1, h: 2, c: 'trunk' },
    { x: x - 0.5, y: y - 0.5, z: 2, w: 2, d: 2, h: h - 3, c: 'poplar' },
    { x, y, z: h - 1, w: 1, d: 1, h: 1, c: 'poplar' },
  ]
}

function roundTree(x: number, y: number): Box[] {
  return [
    { x, y, z: 0, w: 1, d: 1, h: 2, c: 'trunk' },
    { x: x - 1, y: y - 1, z: 2, w: 3, d: 3, h: 2, c: 'leaf', topArt: rect(cl('leaf-light', 't'), 0.5, 0.5, 1, 1) },
    { x: x - 0.5, y: y - 0.5, z: 4, w: 2, d: 2, h: 1, c: 'leaf-light' },
  ]
}

/** A plane tree (chinar), Tashkent's shade tree: a short trunk and a wide crown in three tiers. */
function planeTree(x: number, y: number): Box[] {
  return [
    { x: x - 0.3, y: y - 0.3, z: 0, w: 0.6, d: 0.6, h: 2.5, c: 'trunk' },
    { x: x - 2, y: y - 2, z: 2.5, w: 4, d: 4, h: 1.3, c: 'leaf' },
    { x: x - 1.6, y: y - 1.6, z: 3.8, w: 3.2, d: 3.2, h: 1.1, c: 'leaf-light' },
    { x: x - 1, y: y - 1, z: 4.9, w: 2, d: 2, h: 0.8, c: 'leaf' },
  ]
}

// ---------- left: the State Museum of History, Hotel Uzbekistan, Chorsu Bazaar ----------

/**
 * Hotel Uzbekistan: a wide 17-story slab opened toward Amir Timur Square like a book, its two
 * wings stepping back to the middle, every face covered in a fine grid of concrete sunscreen
 * cells with a pointed niche in each.
 */
function hotelUzbekistan(): Box[] {
  const rand = seeded(19)
  // at night some cells are lit: warm and white windows, and a few that fade
  const facade = (face: Shade, len: number, h: number) => {
    const paths = { lit: '', gold: '', blink: '' }
    const rows = Math.floor(h / 1.3)

    for (let i = 0; i < (len * h) / 24; i++) {
      const u = Math.floor(rand() * len)
      const t = Math.floor(rand() * rows) * 1.3
      const cell = `M${u + 0.3} ${Math.round((t + 0.5) * 10) / 10}h.4v.7h-.4z`

      if (i % 5 === 0) {
        paths.blink += cell
      } else if (i % 3 === 0) {
        paths.gold += cell
      } else {
        paths.lit += cell
      }
    }

    return (
      `<rect width="${len}" height="${h}" fill="url(#tk-grid-${face})"/>` +
      rect(cl('concrete', face), 0, 0, len, 0.6) +
      `<g class="night"><path class="${cl('lit', face)}" d="${paths.lit}"/><path class="${cl('gold', face)}" d="${paths.gold}"/>` +
      `<path class="${cl('lit', face)} tk-window tk-w${face === 'f' ? 0 : 1}" d="${paths.blink}"/></g>`
    )
  }
  // seven bays of five, the slab 4 deep; the ends come forward, so the front opens like a book
  const fronts = [10, 9.2, 8.4, 7.6, 8.4, 9.2, 10]

  return [
    ...fronts.map((front, i) => ({ x: i * 5, y: front - 4, z: 0, w: 5, d: 4, h: 22, c: 'hotel', top: 'concrete', art: facade })),
    // a low entrance block and canopy at the middle, and a little roof plant
    { x: 13, y: 7.6, z: 0, w: 9, d: 3, h: 2.5, c: 'concrete', art: (face: Shade, len: number) => rect(cl('glass', face), 0.5, 0.8, len - 1, 1.2) },
    { x: 14, y: 3.8, z: 22, w: 3, d: 2.2, h: 1.4, c: 'concrete' },
    { x: 19.5, y: 3.8, z: 22, w: 2, d: 2, h: 1, c: 'tower-band' },
  ]
}

/**
 * The State Museum of History: a white box floating over a dark recessed base, its walls a
 * screen of vertical fins with a diamond relief, lit warm from inside at night.
 */
function historyMuseum(x: number, y: number): Box[] {
  const rand = seeded(x * 11 + y)
  // at night the recesses glow dimly, and a few bays are lit brighter
  const fins = (face: Shade, len: number, h: number) => {
    let lit = ''

    for (let u = 0; u < len; u++) {
      for (let t = 0.6; t + 2.6 < h; t += 3) {
        if (rand() < 0.3) {
          lit += `M${u + 0.72} ${t}h.26v2.4h-.26zM${u + 0.02} ${t}h.26v2.4h-.26z`
        }
      }
    }

    return (
      `<rect width="${len}" height="${h}" fill="url(#tk-fins-${face})"/>` +
      rect(cl('marble', face), 0, 0, len, 0.5) +
      rect(cl('marble', face), 0, h - 0.5, len, 0.5) +
      `<path class="${cl('lit', face)} night" d="${lit}"/>`
    )
  }

  return [
    { x, y, z: 0, w: 11, d: 11, h: 0.5, c: 'concrete' },
    { x: x + 2.5, y: y + 2.5, z: 0.5, w: 6, d: 6, h: 2, c: 'base-dark' },
    { x: x + 0.5, y: y + 0.5, z: 2.5, w: 10, d: 10, h: 7, c: 'marble', art: fins },
    // a wide stair down the front
    { x: x + 3, y: y + 11, z: 0, w: 5, d: 1, h: 0.35, c: 'concrete' },
    { x: x + 3, y: y + 12, z: 0, w: 5, d: 1, h: 0.18, c: 'concrete' },
  ]
}

/**
 * Chorsu Bazaar: a low, wide dome of turquoise glass in a triangular lattice, on a ring of
 * big white arches, glowing from inside at night.
 */
function chorsu(cx: number, cy: number): Box[] {
  const out: Box[] = []
  const R = 9.5

  for (const cell of ring(cx, cy, R)) {
    const t = ((cell.angle + Math.PI) / (2 * Math.PI)) * 16

    // the back half of the ring sits behind the front half and the dome, so it is never seen
    if (cell.x + 0.5 - cx + (cell.y + 0.5 - cy) < -3) {
      continue
    }

    if (t - Math.floor(t) < 0.3) {
      out.push({ ...cell, z: 0, w: 1, d: 1, h: 5, c: 'drum' })
    } else {
      // every third arch stays dark at night, so the ring glows unevenly
      out.push({ ...cell, z: 0, w: 1, d: 1, h: 3.5, c: Math.floor(t) % 3 === 0 ? 'glass-dim' : 'glass' })
      out.push({ ...cell, z: 3.5, w: 1, d: 1, h: 1.5, c: 'drum' })
    }
  }

  // the dome: a white rim, then turquoise glass in a lattice of white ribs, and a small lantern
  out.push(turned(cx, cy, 5, { n: 24, profile: domeProfile(R, 4.6, 5, k => (k === 0 ? 'chorsu-rib' : 'chorsu')), rib: 'rib' }))
  out.push(turned(cx, cy, 9.6, { n: 12, profile: [[1.5, 0, 'drum'], ...domeProfile(1.5, 1.5, 3, () => 'chorsu', 1.2)] }))
  out.push({ x: cx - 0.25, y: cy - 0.25, z: 12.3, w: 0.5, d: 0.5, h: 1, c: 'gold' })

  return out
}

function stall(x: number, y: number): Box[] {
  const stripes = `<path class="${cl('awning-r', 't')}" d="M0 0h.75v2.5H0zM1.5 0h.75v2.5H1.5zM3 0h.5v2.5H3z"/>`

  return [
    { x, y, z: 0, w: 3, d: 2, h: 1, c: 'trunk' },
    { x: x + 0.25, y: y + 0.25, z: 1, w: 0.5, d: 0.5, h: 1, c: 'trunk' },
    { x: x - 0.25, y: y - 0.25, z: 2, w: 3.5, d: 2.5, h: 0.5, c: 'awning-w', topArt: stripes },
  ]
}

// ---------- street life: lamps, benches, a flag, bushes, people ----------

/** A street lamp: a slim pole and a lantern that glows at night. */
function lamp(x: number, y: number): Box[] {
  return [
    { x, y, z: 0, w: 0.4, d: 0.4, h: 4.5, c: 'tower-band' },
    { x: x - 0.3, y: y - 0.3, z: 4.5, w: 1, d: 1, h: 0.9, c: 'lamp' },
    { x: x - 0.2, y: y - 0.2, z: 5.4, w: 0.8, d: 0.8, h: 0.25, c: 'tower-band' },
  ]
}

function bench(x: number, y: number): Box[] {
  return [{ x, y, z: 0, w: 2.6, d: 0.9, h: 0.7, c: 'wood' }]
}

/** The flag of Uzbekistan on a pole: blue, white and green bands parted by thin red lines. */
function flag(x: number, y: number): Box[] {
  // Uzbekistan's flag: blue, white and green with thin red stripes between, in proportion to the cloth
  const bands = (face: Shade, len: number, h: number) =>
    rect(cl('flag-blue', face), 0, 0, len, h * 0.32) +
    rect(cl('beacon', face), 0, h * 0.32, len, h * 0.045) +
    rect(cl('beacon', face), 0, h * 0.635, len, h * 0.045) +
    rect(cl('flag-green', face), 0, h * 0.68, len, h * 0.32)

  return [
    { x, y, z: 0, w: 0.5, d: 0.5, h: 14.5, c: 'tower' },
    { x: x + 0.5, y: y + 0.15, z: 10.6, w: 5.4, d: 0.2, h: 3.6, c: 'marble', art: bands },
  ]
}

/** Raises boxes by dz, to stand something on a low plinth or lawn. */
function lift(boxes: Box[], dz: number): Box[] {
  return boxes.map(b => ({ ...b, z: b.z + dz }))
}

/**
 * The Minor Mosque: a white marble prayer hall with tall arched windows and a portal, a
 * turquoise dome on a drum, and one slender white minaret with a balcony.
 */
function minorMosque(x: number, y: number): Box[] {
  const windows = (face: Shade, len: number) => {
    let out = rect(cl('marble-niche', face), 0, 0.35, len, 0.25)

    for (let u = 0.7; u + 0.9 <= len - 0.4; u += 1.8) {
      out += arch(cl('glass', face), u, 1.2, 0.9, 3.6)
    }

    return out
  }
  const portal = (face: Shade, len: number, h: number) =>
    face === 'f' ? arch(cl('tile-teal', face), 0.4, 1, len - 0.8, h) + arch(cl('glass', face), 0.8, 1.8, len - 1.6, h) : ''
  const cx = x + 4
  const cy = y + 4
  const mx = x - 1.2
  const my = y + 6.8

  return [
    { x, y, z: 0, w: 8, d: 8, h: 4.5, c: 'marble', art: windows },
    { x: x + 0.25, y: y + 0.25, z: 4.5, w: 7.5, d: 7.5, h: 0.4, c: 'marble' },
    { x: x + 2.5, y: y + 8, z: 0, w: 3, d: 0.6, h: 5.4, c: 'marble', art: portal },
    turned(cx, cy, 4.9, { n: 16, profile: [[2.7, 0, 'marble'], ...domeProfile(2.7, 3.3, 4, () => 'chorsu', 1)] }),
    { x: cx - 0.2, y: cy - 0.2, z: 9.2, w: 0.4, d: 0.4, h: 1, c: 'gold' },
    turned(mx, my, 0, { n: 10, profile: [[0.8, 0, 'marble'], [0.8, 13, 'marble']] }),
    turned(mx, my, 13, { n: 12, profile: [[1.2, 0, 'marble'], [1.2, 0.5, 'marble']] }),
    turned(mx, my, 13.5, { n: 10, profile: [[0.7, 0, 'marble'], [0.7, 2, 'marble']] }),
    turned(mx, my, 15.5, { n: 10, profile: domeProfile(0.85, 1.4, 2, () => 'chorsu') }),
    { x: mx - 0.15, y: my - 0.15, z: 16.9, w: 0.3, d: 0.3, h: 0.9, c: 'gold' },
  ]
}

// ---------- right: Kukeldash Madrasa, Amir Timur and the TV Tower ----------

/** A round corner tower (guldasta) with tile bands, a lantern and a small blue cap. */
function cornerTower(cx: number, cy: number, h: number): Box[] {
  // tile bands 3, 7.5 and 11 below the top, each 0.6 tall
  const shaft: [number, number, string][] = [[1.4, 0, 'brick']]

  for (const [t, c] of [[11, 'tile-teal'], [7.5, 'tile-blue'], [3, 'tile-teal']] as const) {
    shaft.push([1.4, h - t - 0.6, c], [1.4, h - t, 'brick'])
  }
  shaft.push([1.4, h, 'brick'])

  return [
    turned(cx, cy, 0, { n: 12, profile: shaft }),
    turned(cx, cy, h, { n: 12, profile: [[1.75, 0, 'brick'], [1.75, 1.5, 'brick']], panes: { c: 'niche', z0: 0.3, z1: 1.2, gap: 0.3 } }),
    turned(cx, cy, h + 1.5, { n: 12, profile: domeProfile(1.75, 1.9, 3, () => 'tile-blue') }),
    { x: cx - 0.25, y: cy - 0.25, z: h + 3.4, w: 0.5, d: 0.5, h: 0.9, c: 'gold' },
  ]
}

/**
 * Kukeldash Madrasa: a sand-brick range with two tiers of arched cells, a tall portal with a
 * deep blue-tiled arch, and round towers at the corners.
 */
function madrasa(): Box[] {
  const cells = (face: Shade, len: number) =>
    `<rect width="${len}" height="0.75" fill="url(#tk-tile-${face})"/><rect y="0.75" width="${len}" height="7.25" fill="url(#tk-cells-${face})"/>`

  const portal = (face: Shade, len: number, h: number) => {
    if (face === 's') {
      return rect(cl('tile-teal', face), 0.35, 0.5, len - 0.7, h - 0.5)
    }

    return (
      rect(cl('tile-blue', face), 0.4, 0.4, len - 0.8, h - 0.4) +
      rect(cl('brick', face), 0.9, 0.9, len - 1.8, h - 0.9) +
      `<rect x="1.2" y="1.2" width="${len - 2.4}" height="1.8" fill="url(#tk-tile-f)"/>` +
      arch(cl('tile-teal', face), 1.8, 3.6, len - 3.6, h) +
      arch(cl('tile-blue', face), 2.3, 4.3, len - 4.6, h) +
      arch(cl('niche', face), 3, 5.4, len - 6, h) +
      rect(cl('tile-teal', face), 3, 9.4, len - 6, 0.4) +
      arch(cl('door', face), len / 2 - 0.8, 11.8, 1.6, h)
    )
  }

  return [
    { x: 4, y: 11, z: 0, w: 22, d: 5, h: 6, c: 'brick-dark' },
    { x: 2, y: 16, z: 0, w: 26, d: 5, h: 8, c: 'brick', art: cells },
    { x: 10, y: 21, z: 0, w: 10, d: 2, h: 16, c: 'brick', art: portal },
    { x: 10, y: 21, z: 16, w: 10, d: 2, h: 0.6, c: 'tile-teal' },
  ]
}

/**
 * The TV Tower: three long white legs leaning in to a plain white shaft with a few blue bands,
 * a big round observation pod with a lit band, a smaller pod above, and a slim mast.
 */
function tvTower(cx: number, cy: number): Box[][] {
  const parts: Box[][] = []
  const joint = 18
  const bands = (face: Shade, len: number, h: number) => [0.25, 0.6].map(f => rect(cl('tv-blue', face), 0, h * f, len, 0.6)).join('')

  for (const [fx, fy] of [
    [cx - 8, cy + 1],
    [cx + 4, cy - 6],
    [cx + 4, cy + 6],
  ] as const) {
    const leg: Box[] = []

    for (let z = 0; z < joint; z += 2) {
      const f = ((z + 1) / joint) ** 0.8

      leg.push({ x: Math.round((fx + (cx - 0.5 - fx) * f) * 2) / 2, y: Math.round((fy + (cy - 0.5 - fy) * f) * 2) / 2, z, w: 1, d: 1, h: 2, c: 'tower' })
    }
    parts.push(leg)
  }

  // each part casts its own shadow: one merged shape for the whole tower would be far too wide
  parts.push(
    [{ x: cx - 1, y: cy - 1, z: 0, w: 2, d: 2, h: 37.6, c: 'tower', art: bands }],
    [turned(cx, cy, 37.6, { n: 20, profile: pod(3.6, 2, 1.2, 2.2) })],
    [{ x: cx - 1, y: cy - 1, z: 43, w: 2, d: 2, h: 7.6, c: 'tower' }],
    [turned(cx, cy, 50.6, { n: 14, profile: pod(2, 1.2, 0, 1.4) })],
    [
      { x: cx - 0.5, y: cy - 0.5, z: 53.2, w: 1, d: 1, h: 14.2, c: 'tower' },
      { x: cx - 0.25, y: cy - 0.25, z: 67.4, w: 0.5, d: 0.5, h: 4, c: 'tower-band' },
      { x: cx - 0.5, y: cy - 0.5, z: 71.4, w: 1, d: 1, h: 1, c: 'beacon', extra: 'tk-beacon' },
    ],
  )

  return parts
}

/** A round pod: a lower half `below` tall, a lit band, and an upper half `above` tall. */
function pod(r: number, below: number, band: number, above: number): [number, number, string][] {
  const lower = Array.from({ length: 3 }, (_, k) => {
    const angle = -Math.PI / 2 + (k / 2) * (Math.PI / 2)

    return [k === 0 ? 0 : r * Math.cos(angle), below * (1 + Math.sin(angle)), 'pod'] as [number, number, string]
  })
  const lit: [number, number, string][] = band > 0 ? [[r, below, 'pod-lit']] : []

  return [...lower.slice(0, -1), ...lit, ...domeProfile(r, above, 3, () => 'pod', below + band)]
}

/**
 * The Tashkent Chimes: a slender cream clock tower with arched windows, a clock face on each
 * side under an open belfry, and a stepped green-tiled roof with a gold spike.
 */
function chimesTower(cx: number, cy: number): Box[] {
  const windows = (face: Shade, len: number) =>
    [3, 8, 13].map(t => arch(cl('niche', face), len / 2 - 0.35, t, 0.7, t + 2.2)).join('') + rect(cl('chime-trim', face), 0, 0, len, 0.4)
  const clock = (face: Shade, len: number) =>
    rect(cl('clock', face), 0.55, 0.4, len - 1.1, 2.2) +
    rect(cl('niche', face), len / 2 - 0.08, 0.75, 0.16, 0.8) +
    rect(cl('niche', face), len / 2 - 0.08, 1.45, 0.75, 0.16)
  const belfry = (face: Shade, len: number) => arch(cl('niche', face), 0.5, 0.3, len - 1, 2)

  return [
    { x: cx - 2, y: cy - 2, z: 0, w: 4, d: 4, h: 1.5, c: 'chime-trim' },
    { x: cx - 1.5, y: cy - 1.5, z: 1.5, w: 3, d: 3, h: 17, c: 'chime', art: windows },
    { x: cx - 1.8, y: cy - 1.8, z: 18.5, w: 3.6, d: 3.6, h: 3, c: 'chime', art: clock },
    { x: cx - 1.6, y: cy - 1.6, z: 21.5, w: 3.2, d: 3.2, h: 2.4, c: 'chime', art: belfry },
    { x: cx - 1.9, y: cy - 1.9, z: 23.9, w: 3.8, d: 3.8, h: 0.5, c: 'chime-trim' },
    { x: cx - 1.4, y: cy - 1.4, z: 24.4, w: 2.8, d: 2.8, h: 1, c: 'tile-teal' },
    { x: cx - 0.9, y: cy - 0.9, z: 25.4, w: 1.8, d: 1.8, h: 1, c: 'tile-teal' },
    { x: cx - 0.45, y: cy - 0.45, z: 26.4, w: 0.9, d: 0.9, h: 0.8, c: 'tile-teal' },
    { x: cx - 0.15, y: cy - 0.15, z: 27.2, w: 0.3, d: 0.3, h: 1.4, c: 'gold' },
  ]
}

/**
 * The Central Asian Plov Center, beside the TV Tower: one giant kazan, drawn far bigger than
 * life so it reads at map scale, heaped with golden rice and carrot on a brick hearth whose
 * fire mouths glow at night, in front of a low plain pavilion.
 */
function plovCenter(cx: number, cy: number): Box[][] {
  const glassBand = (face: Shade, len: number) => rect(cl('glass', face), 0.6, 1, len - 1.2, 2.2)

  // each part casts its own shadow, as the TV Tower's do: one hull round all three is far too wide
  return [
    [{ x: cx - 7, y: cy - 14, z: 0, w: 14, d: 6, h: 4.5, c: 'concrete', art: glassBand }],
    [turned(cx, cy, 0, { n: 12, profile: [[3.4, 0, 'brick'], [3.4, 1.2, 'brick']], panes: { c: 'fire', z0: 0.2, z1: 0.95, gap: 0.3 } })],
    // steep black iron sides, a wide flat rim, and the rice heaped inside it, strewn with yellow
    // and orange carrot, chunks of meat and whole heads of garlic. The rim's step inward is the
    // profile's one concave turn; the rice is drawn after the rim, so its far side stays hidden.
    [turned(cx, cy, 1.2, {
      n: 28,
      profile: [[3.5, 0, 'iron'], [4.4, 0.85, 'iron'], [4.8, 1.85, 'iron-rim'], [4.8, 2.4, 'iron-rim'], ...domeProfile(4.2, 2.1, 5, () => 'plov', 2.4)],
      // the rim is band 3 and the rice starts at band 4, so meat and garlic sit on the top two bands
      specks: {
        on: 'plov',
        seed: 7,
        scatter: [
          { c: 'carrot', n: 44, size: 3.5 },
          { c: 'carrot-y', n: 30, size: 3.5 },
          { c: 'meat', n: 7, size: 6, from: 6 },
          { c: 'garlic', n: 3, size: 5, from: 7 },
        ],
      },
    })],
  ]
}

/**
 * The State Circus: a round white drum ringed with tall windows under a big bright-blue dome,
 * with a white rim and a small lantern on top.
 */
function stateCircus(cx: number, cy: number): Box[] {
  return [
    turned(cx, cy, 0, { n: 32, profile: [[6.5, 0, 'circus-wall'], [6.5, 4, 'circus-wall']], panes: { c: 'glass', z0: 0.4, z1: 3, gap: 0.25 } }),
    turned(cx, cy, 4, { n: 32, profile: [[7, 0, 'circus-wall'], [7, 0.6, 'circus-wall']] }),
    turned(cx, cy, 4.6, { n: 24, profile: domeProfile(6.4, 4.3, 5, () => 'circus') }),
    turned(cx, cy, 8.9, { n: 10, profile: [[1.2, 0, 'circus-wall'], [1.2, 1, 'circus-wall']] }),
    { x: cx - 0.25, y: cy - 0.25, z: 9.9, w: 0.5, d: 0.5, h: 1, c: 'gold' },
  ]
}

/**
 * A Tashkent City glass tower: a slim blue-glass slab with a lighter crown and a few lit
 * floors at night, standing back as the modern city behind the old one.
 */
function cityTower(x: number, y: number): Box[] {
  const rand = seeded(x * 7 + 3)
  // at night, uneven groups of lit windows on a few floors, never whole stripes
  const glass = (face: Shade, len: number, h: number) => {
    let lit = ''

    for (let t = 4; t < h - 2; t += 3) {
      for (let u = 0; u < len; u++) {
        if (rand() < 0.28) {
          lit += `M${u + 0.15} ${t}h.7v.7h-.7z`
        }
      }
    }

    return `<rect width="${len}" height="${h}" fill="url(#tk-glass-${face})"/><path class="${cl('lit', face)} night" d="${lit}"/>`
  }

  return [
    { x, y, z: 0, w: 6, d: 5, h: 2, c: 'concrete' },
    { x: x + 0.5, y: y + 0.5, z: 2, w: 5, d: 4, h: 30, c: 'city-glass', art: glass },
    { x: x + 0.75, y: y + 0.75, z: 32, w: 4.5, d: 3.5, h: 1.5, c: 'tower' },
    { x: x + 1.5, y: y + 1.5, z: 33.5, w: 3, d: 2, h: 1, c: 'tower' },
    { x: x + 2.8, y: y + 2.3, z: 34.5, w: 0.4, d: 0.4, h: 4, c: 'tower-band' },
    { x: x + 2.75, y: y + 2.25, z: 38.5, w: 0.5, d: 0.5, h: 0.5, c: 'beacon' },
  ]
}

/** Amir Timur on horseback, in bronze, on a red granite pedestal; the horse faces +x. */
function amirTimur(x: number, y: number): Box[] {
  const legs = [
    [-1.1, -0.4],
    [-1.1, 0.1],
    [0.8, -0.4],
    [0.8, 0.1],
  ].map(([dx, dy]) => ({ x: x + (dx as number), y: y + (dy as number), z: 4.75, w: 0.3, d: 0.3, h: 1.2, c: 'bronze' }))

  return [
    { x: x - 2.5, y: y - 2.5, z: 0, w: 5, d: 5, h: 0.75, c: 'granite' },
    { x: x - 1.5, y: y - 1.5, z: 0.75, w: 3, d: 3, h: 4, c: 'granite' },
    ...legs,
    { x: x - 1.3, y: y - 0.4, z: 5.95, w: 2.6, d: 0.8, h: 1, c: 'bronze' },
    { x: x - 1.6, y: y - 0.15, z: 6.1, w: 0.3, d: 0.3, h: 0.7, c: 'bronze' },
    { x: x + 1, y: y - 0.3, z: 6.95, w: 0.6, d: 0.6, h: 0.7, c: 'bronze' },
    { x: x + 1.3, y: y - 0.25, z: 7.4, w: 0.8, d: 0.5, h: 0.5, c: 'bronze' },
    { x: x - 0.4, y: y - 0.3, z: 6.95, w: 0.7, d: 0.6, h: 1.2, c: 'bronze' },
    { x: x - 0.3, y: y - 0.2, z: 8.15, w: 0.5, d: 0.4, h: 0.5, c: 'bronze' },
    { x: x + 0.3, y: y - 0.15, z: 7.7, w: 0.3, d: 0.3, h: 1.1, c: 'bronze' },
  ]
}

// ---------- sky: pixel sun, moon, stars and clouds ----------

const PX = 6

/** Pixels as one path, each row's neighboring cells merged into a single run. */
function pixels(cls: string, cells: [number, number][], ox: number, oy: number, extra = ''): string {
  const sorted = [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0])
  let d = ''

  for (let k = 0; k < sorted.length; ) {
    const [i, j] = sorted[k] as [number, number]
    let n = 1

    while (sorted[k + n]?.[1] === j && sorted[k + n]?.[0] === i + n) {
      n++
    }
    d += `M${ox + i * PX} ${oy + j * PX}h${n * PX}v${PX}h-${n * PX}z`
    k += n
  }

  return `<path class="${cls}${extra}" d="${d}"/>`
}

const CLOUD = ['....XXXX........', '..XXXXXXXX.XXX..', '.XXXXXXXXXXXXXX.', 'XXXXXXXXXXXXXXXX', 'SSSSSSSSSSSSSSSS']

/**
 * A cloud's crossing time follows its size: big clouds drift slower, small ones a little
 * faster. All of them are slow, from about 11 to 17 minutes across.
 */
const crossing = (scale: number) => Math.round(500 + scale * 300)

/**
 * Where a cloud's shadow falls, in the cloud's own units. A cloud CLOUD_HEIGHT voxels up casts
 * its shadow on the ground below it, moved along the buildings' sun direction: so the shadow
 * sits mostly under the cloud and leans the same way as every building shadow.
 */
const CLOUD_HEIGHT = 9

function cloudShadow(): [number, number] {
  const [lx, ly, lz] = SUN
  const [gx, gy] = project((-lx / lz) * CLOUD_HEIGHT, (-ly / lz) * CLOUD_HEIGHT, 0)
  const [cx, cy] = project(0, 0, CLOUD_HEIGHT)

  return [Math.round(gx - cx), Math.round(gy - cy)]
}

/** Where each cloud rests, and its size: bigger clouds drift slower. */
const CLOUDS: readonly (readonly [x: number, y: number, scale: number])[] = [
  [180, 90, 1.4],
  [1340, 220, 1.2],
  [560, 330, 1.6],
  [300, 700, 1.1],
]

/**
 * Each cloud's loop, just wide enough to wrap: from wholly off the left edge of the 1600-wide
 * cloud layer to wholly off the right, its shadow included, so it is out of sight only for the
 * moment it takes to cross its own width. The loop starts where the cloud rests, runs once
 * round and stops there again, so it is on screen from the first frame and rests in place.
 * Speeds keep `crossing`: 3800 units in that many seconds.
 */
function cloudCss(): string {
  return CLOUDS.map(([x, , scale], i) => {
    const from = -Math.round(x + (CLOUD[0] as string).length * PX * scale)
    const to = Math.round(1600 - x - Math.min(0, cloudShadow()[0]) * scale)
    const seconds = Math.round((crossing(scale) * (to - from)) / 3800)
    // the delay that puts the loop where the cloud rests, and a count that ends it there
    const delay = Math.round((-from / (to - from)) * seconds * 10) / 10
    const count = Math.round((1 + delay / seconds) * 10000) / 10000

    return (
      `@keyframes tk-d${i}{from{transform:translateX(${from}px)}to{transform:translateX(${to}px)}}` +
      `.tk-c${i}{animation:tk-d${i} ${seconds}s linear -${delay}s ${count}}`
    )
  }).join('')
}

/** Cloud `index`, resting at (x, y). */
function cloud(index: number, x: number, y: number, scale: number): string {
  const body: [number, number][] = []
  const shade: [number, number][] = []

  CLOUD.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === 'X') {
        body.push([i, j])
      } else if (ch === 'S') {
        shade.push([i, j])
      }
    }),
  )

  return (
    `<g class="tk-cloud tk-c${index}">` +
    `<g transform="translate(${x} ${y}) scale(${scale})">` +
    // its shadow on the city below, cast by the same sun as the buildings' shadows
    `<g transform="translate(${cloudShadow().join(' ')})">${pixels('cshadow', [...body, ...shade], 0, 0)}</g>` +
    pixels('cloud', body, 0, 0) +
    pixels('cloud-shade', shade, 0, 0) +
    '</g></g>'
  )
}

/** The clouds, drifting high over the whole map. */
function clouds(): string {
  return (
    '<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">' +
    CLOUDS.map(([x, y, scale], i) => cloud(i, x, y, scale)).join('') +
    '</svg>'
  )
}


// ---------- the author's name ----------

/** A pixel alphabet six rows tall, with a descender row: only the letters of the name. */
const GLYPHS: Record<string, readonly string[]> = {
  F: ['###', '#..', '##.', '#..', '#..', '...'],
  a: ['...', '...', '.##', '#.#', '.##', '...'],
  r: ['...', '...', '#.#', '##.', '#..', '...'],
  h: ['#..', '#..', '##.', '#.#', '#.#', '...'],
  o: ['...', '...', '.#.', '#.#', '.#.', '...'],
  d: ['..#', '..#', '.##', '#.#', '.##', '...'],
  j: ['.#', '..', '.#', '.#', '.#', '#.'],
  n: ['...', '...', '##.', '#.#', '#.#', '...'],
}

/**
 * The author's name, painted on a rooftop in the top right corner: the way Kvartal chalks ЗДЕСЬ
 * БЫЛ ФАР on its yard wall, but quieter, in that roof's own shaded tone, so it reads like an old
 * rooftop marking to anyone who looks across the map.
 */
const NAME = 'Farhodjon'

function glyph(ch: string): readonly string[] {
  const found = GLYPHS[ch]

  if (found === undefined) {
    throw new Error(`tashkent scene: no glyph for "${ch}"`)
  }

  return found
}

/**
 * Puts the name on a flat roof in the top right corner of the map, out of the chat's way: the
 * rightmost plain gray roof (a brick block's ridge would cover it) near the top, wide and deep
 * enough for the letters and clear of the window's edges.
 */
function signRoof(filler: readonly (readonly Box[])[]): void {
  // the score grows toward the right and toward the top
  let best: { box: Box; score: number } | undefined

  for (const box of filler.flat()) {
    const [sx, sy] = project(box.x + box.w / 2, box.y + box.d / 2, box.z + box.h)
    const flatRoof = box.top === 'roof' || box.top === 'roof-b'
    const inCorner = sx > FLAT + 80 && sx < VIEW.w / 2 - 90 && sy > 70 && sy < 380

    if (flatRoof && box.w >= 11 && box.d >= 5 && inCorner && (best === undefined || sx - sy > best.score)) {
      best = { box, score: sx - sy }
    }
  }
  if (best === undefined) {
    throw new Error('tashkent scene: no rooftop found for the name')
  }
  // the roof's side tone: one step darker than the roof itself, so the letters stay faint
  best.box.topArt = roofName(best.box.w, best.box.d, 0.3, cl(best.box.top as string, 's'))
}

/** The name as top art for a roof `w` by `d`, centered, reading along x with tops toward -y. */
function roofName(w: number, d: number, px: number, cls: string): string {
  const width = [...NAME].reduce((n, ch) => n + (glyph(ch)[0] as string).length + 1, -1)
  const u0 = (w - width * px) / 2
  const v0 = (d - 6 * px) / 2
  const r = (n: number) => Math.round(n * 100) / 100
  let d2 = ''
  let col = 0

  for (const ch of NAME) {
    const g = glyph(ch)

    g.forEach((row, j) =>
      [...row].forEach((cell, i) => {
        if (cell === '#') {
          d2 += `M${r(u0 + (col + i) * px)} ${r(v0 + j * px)}h${px}v${px}h-${px}z`
        }
      }),
    )
    col += (g[0] as string).length + 1
  }

  return `<path class="${cls}" d="${d2}"/>`
}

// ---------- shared patterns ----------

// Patterns live in face units: one cell is one voxel wide, skewed onto the face with it.
// The hotel's sunscreen cell is one voxel wide and one floor tall: a pointed niche in a concrete frame.
function grid(face: Shade): string {
  return (
    `<pattern id="tk-grid-${face}" width="1" height="1.3" patternUnits="userSpaceOnUse">` +
    `<rect class="${cl('hotel', face)}" width="1" height="1.3"/>` +
    `<path class="${cl('hotel-niche', face)}" d="M.25 1.2V.55L.5 .3L.75 .55V1.2z"/>` +
    '</pattern>'
  )
}

/** The madrasa's two tiers of arched cells: a teal frame around a deep blue niche, per bay. */
function madrasaCells(face: Shade): string {
  return (
    `<pattern id="tk-cells-${face}" width="2.3" height="8" patternUnits="userSpaceOnUse">` +
    `<rect class="${cl('brick', face)}" width="2.3" height="8"/>` +
    arch(cl('tile-teal', face), 0.45, 1.3, 1.7, 3.9) +
    arch(cl('niche', face), 0.6, 1.5, 1.4, 3.9) +
    arch(cl('tile-teal', face), 0.45, 4.4, 1.7, 7.9) +
    arch(cl('niche', face), 0.6, 4.6, 1.4, 7.9) +
    '</pattern>'
  )
}

function tile(face: Shade): string {
  return (
    `<pattern id="tk-tile-${face}" width="1" height="0.75" patternUnits="userSpaceOnUse">` +
    `<rect class="${cl('tile-teal', face)}" width="1" height="0.75"/>` +
    `<path class="${cl('tile-blue', face)}" d="M.375 0H.625V.25H.875V.5H.625V.75H.375V.5H.125V.25H.375z"/>` +
    '</pattern>'
  )
}

/** The museum's screen: white vertical fins with a diamond bulge, over warm-lit recesses. */
function fins(face: Shade): string {
  return (
    `<pattern id="tk-fins-${face}" width="1" height="3" patternUnits="userSpaceOnUse">` +
    `<rect class="${cl('marble-niche', face)}" width="1" height="3"/>` +
    `<path class="${cl('marble', face)}" d="M.3 0H.7V.7L1 1.5L.7 2.3V3H.3V2.3L0 1.5L.3 .7z"/>` +
    '</pattern>'
  )
}

/** Curtain-wall glass: blue panes with pale mullions every voxel and a floor line. */
function curtainGlass(face: Shade): string {
  return (
    `<pattern id="tk-glass-${face}" width="1" height="1" patternUnits="userSpaceOnUse">` +
    `<rect class="${cl('city-glass', face)}" width="1" height="1"/>` +
    `<path class="${cl('tower', face)}" d="M0 0h1v.14H0zM0 0h.14v1H0z" opacity=".8"/>` +
    '</pattern>'
  )
}

// ---------- the city map ----------

/**
 * The map's frame in screen units. The svg slices it to fill any window: a wide window shows
 * all of its width, a narrow one crops the sides.
 */
const VIEW = { x: -1050, y: 0, w: 2100, h: 1166 }

/** Blocks repeat every 16 voxels: 13 voxels of block, then a 3-voxel street. */
const PITCH = 16
const BLOCK = 13

/** The block row the Ankhor canal runs along, between green banks. */
const CANAL_ROW = 7

/**
 * Screen units either side of the middle kept calm, because the chat sits there: blocks under
 * the chat stay flat (its frosted glass would only blur them), and the edge of that zone low.
 */
const FLAT = 335
const CALM = 415

/** Toward the sun, upper right on screen: shadows fall to the left and a little down. */
const SUN: [number, number, number] = [0.2, -0.6, 3]

type Rect = [x0: number, y0: number, x1: number, y1: number]

/** The ground point under a screen point. */
function toWorld(X: number, Y: number): [number, number] {
  const d = X / A
  const s = (2 * Y) / A

  return [(s + d) / 2, (s - d) / 2]
}

function shiftBoxes(boxes: Box[], dx: number, dy: number): Box[] {
  return boxes.map(b => ({ ...b, x: b.x + dx, y: b.y + dy }))
}

/** A ground rectangle, in world units, as a screen polygon. */
function groundRect([x0, y0, x1, y1]: Rect): string {
  return polygon([project(x0, y0, 0), project(x1, y0, 0), project(x1, y1, 0), project(x0, y1, 0)])
}

/** A ground circle as a screen polygon: an ellipse in this view. */
function groundCircle(cx: number, cy: number, r: number): string {
  const points: [number, number][] = []

  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * 2 * Math.PI

    points.push(project(cx + r * Math.cos(a), cy + r * Math.sin(a), 0))
  }

  return polygon(points)
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
}

/** A small street tree: one leafy block. */
function mapTree(x: number, y: number): Box[] {
  return [{ x, y, z: 0, w: 2, d: 2, h: 2.5, c: 'leaf', top: 'leaf-light' }]
}

/** A small tree for banks and park corners: a slim poplar or a low round crown, picked by `rand`. */
function smallTree(x: number, y: number, rand: () => number): Box[] {
  return rand() < 0.5
    ? [{ x: x + 0.3, y: y + 0.3, z: 0, w: 1, d: 1, h: 4 + Math.floor(rand() * 2), c: 'poplar' }]
    : [{ x, y, z: 0, w: 1.6, d: 1.6, h: 2.2, c: 'leaf', top: 'leaf-light' }]
}

/**
 * `late` marks a landmark added after the city was laid out: its plaza clears the blocks under
 * it without changing the random draws for the rest, so the rest of the city stays as it was.
 */
type Landmark = { at: [number, number]; groups: Box[][]; late?: boolean }

/**
 * The landmarks and the screen point each footprint is centered on: the old city and the
 * bazaar on the left, the madrasa and the towers on the right, the chat's column left calm.
 */
function landmarks(): Landmark[] {
  return [
    // the flag stands at the museum's back corner, clear of it on screen, inside the same plaza
    { at: [-814, 289], groups: [historyMuseum(0, 0), flag(12.5, 0)] },
    { at: [-575, 540], groups: [hotelUzbekistan(), lamp(12, 12.5)] },
    {
      at: [-840, 928],
      groups: [chorsu(0, 0), stall(-14, 4), stall(-13.5, 8.5)],
    },
    { at: [-490, 1068], groups: [minorMosque(0, 0)] },
    { at: [-480, 360], groups: [cityTower(0, 0)] },
    { at: [490, 735], groups: [chimesTower(0, 0)] },
    // the State Circus on its own plaza, clear of the madrasa
    { at: [910, 960], groups: [stateCircus(0, 0), mapTree(-9, -2), mapTree(7, 7)] },
    { at: [840, 665], groups: tvTower(0, 0) },
    // between the TV Tower's plaza and the circus's, with the pavilion straight behind the kazan
    { at: [893, 794], groups: plovCenter(0, 0), late: true },
    {
      at: [656, 998],
      groups: [
        madrasa(),
        cornerTower(0.6, 21, 13),
        cornerTower(29.4, 21, 13),
        bench(10.5, 24.5),
        bench(19, 24.5),
      ],
    },
  ]
}

type Placed = { groups: Box[][]; plaza: Rect; late: boolean }

/** Moves a landmark onto its spot, in whole voxels, and gives it a paved plaza. */
function place(landmark: Landmark): Placed {
  const all = landmark.groups.flat()
  const x0 = Math.min(...all.map(b => b.x))
  const x1 = Math.max(...all.map(b => b.x + b.w))
  const y0 = Math.min(...all.map(b => b.y))
  const y1 = Math.max(...all.map(b => b.y + b.d))
  const [wx, wy] = toWorld(...landmark.at)
  const dx = Math.round(wx - (x0 + x1) / 2)
  const dy = Math.round(wy - (y0 + y1) / 2)

  return { groups: landmark.groups.map(g => shiftBoxes(g, dx, dy)), plaza: [x0 + dx - 2, y0 + dy - 2, x1 + dx + 2, y1 + dy + 2], late: landmark.late === true }
}

/**
 * Amir Timur Square, on the right beside the chat: a round garden ringed with trees, crossed by
 * two paths, the statue on a paved circle at its heart.
 */
function amirTimurSquare(): { groups: Box[][]; plaza: Rect; ground: string } {
  const [cx, cy] = toWorld(660, 300).map(Math.round) as [number, number]
  const r = 10
  const trees: Box[][] = []

  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 2 * Math.PI + 0.4

    trees.push(mapTree(Math.round(cx + 7.5 * Math.cos(a)) - 1, Math.round(cy + 7.5 * Math.sin(a)) - 1))
  }

  return {
    groups: [amirTimur(cx, cy), ...trees],
    plaza: [cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 3],
    ground:
      `<path class="plaza" d="${groundRect([cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 3])}"/>` +
      `<path class="park" d="${groundCircle(cx, cy, r)}"/>` +
      `<path class="plaza" d="${groundRect([cx - 1.2, cy - r, cx + 1.2, cy + r])}${groundRect([cx - r, cy - 1.2, cx + r, cy + 1.2])}${groundCircle(cx, cy, 4)}"/>`,
  }
}

/** Filler for one city block: pale buildings of a few floors, sometimes a tower or a garden. */
/**
 * Filler for one city block, after the kinds of blocks that fill Tashkent: Soviet panel slabs,
 * concrete blocks behind sunscreen grilles, brick blocks with red hipped roofs, slabs with a
 * mosaic on the gable end, and in places a low mahalla courtyard house around a tree.
 */
type District = 'slabs' | 'brick' | 'old'
const SAND = ['fill-a', 'fill-a2', 'fill-a3'] as const
let lastShade = -1

function fillBlock(bx: number, by: number, rand: () => number, calm: boolean, district: District): Box[][] {
  const height = () => (calm ? 2 + Math.floor(rand() * 2) : district === 'old' ? 2 + Math.floor(rand() * 2) : 3 + Math.floor(rand() * 6))
  const pick = rand()
  const slabAlongX = pick >= 0.5 && rand() < 0.5
  let material: string
  if (district === 'brick' && rand() < 0.7) material = 'fill-c'
  else if (district === 'old' && rand() < 0.5) material = 'fill-b'
  else if (slabAlongX && rand() < 0.15) material = 'fill-d'
  else {
    // a sand shade unlike the last block's
    let shade = Math.floor(rand() * 3)
    if (shade === lastShade) shade = (shade + 1) % 3
    lastShade = shade
    material = SAND[shade] as string
  }
  const brick = material === 'fill-c'
  const roof = brick ? 'roof-red' : rand() < 0.5 ? 'roof' : 'roof-b'
  const building = (x: number, y: number, w: number, d: number, h = height()): Box[] => [
    { x: bx + x, y: by + y, z: 0, w, d, h, c: material, top: roof },
    ...(brick && w >= 5 && d >= 5 ? [{ x: bx + x + 1, y: by + y + 1, z: h, w: w - 2, d: d - 2, h: 1, c: 'roof-red' }] : []),
  ]

  if (!calm && district === 'old' && pick < 0.45) {
    return [
      [
        { x: bx + 1, y: by + 1, z: 0, w: 11, d: 3, h: 2, c: 'adobe', top: 'roof-b' },
        { x: bx + 1, y: by + 4, z: 0, w: 3, d: 8, h: 2, c: 'adobe', top: 'roof-b' },
        { x: bx + 9, y: by + 4, z: 0, w: 3, d: 8, h: 2, c: 'adobe', top: 'roof-b' },
      ],
      mapTree(bx + 5.5, by + 6.5),
    ]
  }
  if (pick < 0.5) {
    const tall = !calm && district === 'slabs' && rand() < 0.2
    return [building(1, 1, 11, 11, tall ? 11 + Math.floor(rand() * 5) : height())]
  }
  return slabAlongX ? [building(1, 1, 11, 5), building(1, 7, 11, 5)] : [building(1, 1, 5, 11), building(7, 1, 5, 11)]
}

/** Districts of about four by four blocks, so each kind of housing comes in a neighborhood. */
function districtOf(i: number, j: number): District {
  const h = Math.abs(Math.imul((i >> 2) * 73856093 ^ (j >> 2) * 19349663, 2654435761)) % 6
  return h === 3 ? 'brick' : h === 4 ? 'old' : 'slabs'
}

function cityMap(): string {
  const placed = landmarks().map(place)

  placed.forEach((a, i) =>
    placed.slice(i + 1).forEach(b => {
      if (rectsOverlap(a.plaza, b.plaza)) {
        throw new Error(`tashkent scene: landmark plazas overlap: [${a.plaza}] and [${b.plaza}]`)
      }
    }),
  )
  const square = amirTimurSquare()
  const taken = [...placed.filter(p => !p.late).map(p => p.plaza), square.plaza]
  const late = placed.filter(p => p.late).map(p => p.plaza)
  const clears = (r: Rect) => late.some(t => rectsOverlap(t, r))
  const rand = seeded(41)
  // extra trees draw from their own sequence, so adding them leaves the blocks as they were
  const treeRand = seeded(83)
  // ground for each half of the window; blocks near the middle go in both, so neither half shows a gap
  const ground = { blk: ['', ''], park: ['', ''] }
  const addGround = (kind: 'blk' | 'park', rect: Rect, center: number) => {
    if (center < 260) ground[kind][0] += groundRect(rect)
    if (center > -260) ground[kind][1] += groundRect(rect)
  }
  const filler: Box[][] = []
  const parkSpots: [number, number][] = [[1, 1], [10.4, 1], [1, 10.4], [10.4, 10.4]]

  for (let j = -8; j < 24; j++) {
    for (let i = -8; i < 24; i++) {
      const rect: Rect = [i * PITCH, j * PITCH, i * PITCH + BLOCK, j * PITCH + BLOCK]
      const corners = [project(rect[0], rect[1], 0), project(rect[2], rect[1], 0), project(rect[2], rect[3], 0), project(rect[0], rect[3], 0)]
      const xs = corners.map(c => c[0])
      const ys = corners.map(c => c[1])
      const visible =
        Math.max(...xs) > VIEW.x - 20 && Math.min(...xs) < VIEW.x + VIEW.w + 20 && Math.max(...ys) > VIEW.y - 20 && Math.min(...ys) < VIEW.y + VIEW.h + 90

      if (!visible || j === CANAL_ROW || taken.some(t => rectsOverlap(t, rect))) {
        continue
      }
      const center = (Math.min(...xs) + Math.max(...xs)) / 2
      const middle = Math.abs(center)
      const flat = middle < FLAT
      const calm = middle < CALM
      // a block under a late plaza draws as before, so the sequence holds, then is dropped
      const cleared = clears(rect)
      const into: Box[][] = cleared ? [] : filler
      const lay = (kind: 'blk' | 'park') => !cleared && addGround(kind, rect, center)

      // under the chat every block is a garden, so no empty lots show through its glass
      if (flat || rand() < (calm ? 0.5 : 0.16)) {
        lay('park')
        if (!flat) {
          into.push(mapTree(rect[0] + 3 + Math.floor(rand() * 6), rect[1] + 3 + Math.floor(rand() * 6)))
          // more trees in the corners, most in the parks beside the canal
          const extra = Math.abs(j - CANAL_ROW) === 1 ? 4 : 1
          const start = Math.floor(treeRand() * 4)

          for (let k = 0; k < extra; k++) {
            const [u, v] = parkSpots[(start + k) % 4] as [number, number]

            into.push(smallTree(rect[0] + u, rect[1] + v, treeRand))
          }
        }
      } else {
        lay('blk')
        if (!flat) {
          into.push(...fillBlock(rect[0], rect[1], rand, calm, districtOf(i, j)))
        }
      }
    }
  }

  // the canal: green banks, water, and a bridge at every other street
  const c0 = CANAL_ROW * PITCH
  let bridges = ''

  for (let i = -8; i < 24; i += 2) {
    bridges += groundRect([i * PITCH + BLOCK, c0, i * PITCH + PITCH, c0 + BLOCK])
  }

  // a row of trees along each bank, clear of the bridges, the plazas and the chat's column
  const onBridge = (x0: number, x1: number) => {
    const i = Math.floor(x0 / PITCH)

    return [i, i + 1].some(k => k % 2 === 0 && x1 > k * PITCH + BLOCK && x0 < k * PITCH + PITCH)
  }

  for (const y of [c0 + 0.2, c0 + BLOCK - 1.8]) {
    for (let x = -200; x < 500; x += 3 + Math.floor(treeRand() * 3)) {
      const [sx, sy] = project(x + 0.8, y + 0.8, 0)
      const inView = sx > VIEW.x + 10 && sx < VIEW.x + VIEW.w - 10 && sy > VIEW.y - 10 && sy < VIEW.y + VIEW.h + 40

      if (inView && Math.abs(sx) > FLAT + 20 && !onBridge(x, x + 1.6) && !taken.some(t => rectsOverlap(t, [x, y, x + 1.6, y + 1.6]))) {
        const tree = smallTree(x, y, treeRand)
        const spot: Rect = [x, y, x + 1.6, y + 1.6]

        if (!clears(spot)) {
          filler.push(tree)
        }
      }
    }
  }

  signRoof(filler)

  // only the landmarks cast shadows: the filler stays plain and cheap
  const landmarkGroups = [...placed.flatMap(p => p.groups), ...square.groups]
  // every group belongs to the half of the window its middle falls in
  const onLeft = (group: readonly Box[]) => {
    const b = boundsOf(group)

    return b.minX + b.maxX < 0
  }
  const half = (side: 0 | 1) => {
    const marks = landmarkGroups.filter(g => onLeft(g) === (side === 0))
    const rest = filler.filter(g => onLeft(g) === (side === 0))
    const drawn = render([...marks, ...rest].flat(), mapClass)

    return (
      `<rect class="street" x="${VIEW.x - 400}" y="${VIEW.y - 400}" width="${VIEW.w + 800}" height="${VIEW.h + 800}"/>` +
      `<path class="blk" d="${ground.blk[side]}"/><path class="park" d="${ground.park[side]}"/>` +
      `<path class="bank" d="${groundRect([-200, c0, 500, c0 + BLOCK])}"/>` +
      `<path class="water" d="${groundRect([-200, c0 + 2, 500, c0 + BLOCK - 2])}"/>` +
      `<path class="street" d="${bridges}"/>` +
      `<path class="plaza" d="${placed.filter(p => onLeft(p.groups.flat()) === (side === 0)).map(p => groundRect(p.plaza)).join('')}"/>` +
      (side === 1 ? square.ground : '') +
      `<g class="k"><path class="shadow" d="${castShadows(marks, SUN)}"/>${drawn.svg}</g>`
    )
  }

  // After the Kvartal theme, each half is pinned to its own edge of the window. In a wide
  // window the halves meet in the middle as one map; in a narrow one they keep the landmarks
  // at the edges and give up the parks in the middle, under the chat, where the seam falls.
  // Each viewBox must start at 0 or more: the desktop app draws nothing for a negative one.
  const pane = (side: 0 | 1) =>
    `<svg${side === 1 ? ' x="50%"' : ''} width="50%" height="100%" viewBox="${side * (VIEW.w / 2)} 0 ${VIEW.w / 2} ${VIEW.h}" ` +
    `preserveAspectRatio="${side === 0 ? 'xMin' : 'xMax'}YMid slice"><g transform="translate(${-VIEW.x} ${-VIEW.y})">${half(side)}</g></svg>`

  return pane(0) + pane(1)
}

/** Filler walls are drawn with a window pattern; everything else with its shade class. */
const WALLS = ['fill-a', 'fill-a2', 'fill-a3', 'fill-b', 'fill-c', 'fill-d'] as const
const WALL_PATTERNS = new Set<string>(WALLS)

const mapClass: ClassOf = (material, shade) => (shade !== 't' && WALL_PATTERNS.has(material) ? `#tk-${material}-${shade}` : cl(material, shade))

/**
 * Filler windows, as a pattern laid along the isometric grid so every window lines up with the
 * floors and bays of whichever wall it fills. Each wall style has its own window shape and
 * rhythm; at night the windows in `lit` glow.
 */
type WallStyle = { w: number; h: number; windows: readonly (readonly [u: number, t: number, w: number, h: number])[]; lit: readonly number[] }

const STYLES: Record<string, WallStyle> = {} as Record<string, WallStyle>
Object.assign(STYLES, {
  // panel slab: a window every fourth bay, with wide blank wall between
  'fill-a': {
    w: 8,
    h: 2,
    windows: Array.from({ length: 4 }, (_, i) => [(i % 2) * 4 + 1.2, Math.floor(i / 2) + 0.3, 0.7, 0.5] as const),
    lit: [1],
  },
  // sunscreen grille: pointed openings in a concrete lattice, every third bay
  'fill-b': {
    w: 6,
    h: 2,
    windows: Array.from({ length: 4 }, (_, i) => [(i % 2) * 3 + 0.25, Math.floor(i / 2) + 0.25, 0.6, 0.6] as const),
    lit: [2],
  },
  // brick: tall windows with pale frames, wide brick between
  'fill-c': {
    w: 6,
    h: 2,
    windows: Array.from({ length: 4 }, (_, i) => [(i % 2) * 3 + 0.8, Math.floor(i / 2) + 0.2, 0.4, 0.6] as const),
    lit: [1],
  },
  // mosaic slab, long side: a short ribbon window on every other floor
  'fill-d': {
    w: 6,
    h: 2,
    windows: Array.from({ length: 2 }, (_, i) => [i * 3 + 0.7, 0.4, 1.6, 0.3] as const),
    lit: [1],
  },
})
STYLES['fill-a2'] = STYLES['fill-a'] as WallStyle
STYLES['fill-a3'] = STYLES['fill-a'] as WallStyle

function wallPattern(material: string, face: Shade): string {
  const id = `tk-${material}-${face}`
  const open = `<pattern id="${id}" width="WIDTH" height="HEIGHT" patternUnits="userSpaceOnUse" patternTransform="matrix(${A} ${face === 'f' ? A / 2 : -A / 2} 0 ${A} 0 0)">`

  // the mosaic gable: a blue field with a teal medallion, gold stars and a pale band
  if (material === 'fill-d' && face === 's') {
    return (
      open.replace('WIDTH', '5').replace('HEIGHT', '6') +
      `<rect class="${cl('tile-blue', face)}" width="5" height="6"/>` +
      `<path class="${cl('tile-teal', face)}" d="M2.5 .6L4.4 2.5L2.5 4.4L.6 2.5z"/>` +
      `<path class="${cl('gold', face)}" d="M2.1 2.1h.8v.8h-.8zM.3 5h.6v.6h-.6zM4.1 5h.6v.6h-.6zM.3 .2h.6v.6h-.6zM4.1 .2h.6v.6h-.6z"/>` +
      `<path class="${cl('awning-r', face)}" d="M1.4 5.1h2.2v.4h-2.2z"/></pattern>`
    )
  }
  const style = STYLES[material] as WallStyle
  const pane = ([u, t, w, h]: readonly [number, number, number, number]) => `M${u} ${t}h${w}v${h}h-${w}z`
  // a pointed head over each opening of the sunscreen grille
  const head = ([u, t, w]: readonly [number, number, number, number]) => `M${u} ${t + 0.15}L${u + w / 2} ${t - 0.12}L${u + w} ${t + 0.15}z`
  // pale frames around the brick block's windows
  const frame = ([u, t, w, h]: readonly [number, number, number, number]) => `M${u - 0.07} ${t - 0.07}h${w + 0.14}v${h + 0.14}h-${w + 0.14}z`
  const shiftLit = (i: number) => (face === 'f' ? i : (i + 1) % style.windows.length)
  const isLit = (i: number) => style.lit.map(shiftLit).includes(i)

  return (
    open.replace('WIDTH', String(style.w)).replace('HEIGHT', String(style.h)) +
    `<rect class="${cl(material, face)}" width="${style.w}" height="${style.h}"/>` +
    (material === 'fill-c' ? `<path class="${cl('marble', face)}" d="${style.windows.map(frame).join('')}"/>` : '') +
    `<path class="fw" d="${style.windows.filter((_, i) => !isLit(i)).map(pane).join('')}${material === 'fill-b' ? style.windows.map(head).join('') : ''}"/>` +
    `<path class="fwl" d="${style.windows.filter((_, i) => isLit(i)).map(pane).join('')}"/></pattern>`
  )
}

const WALL_DEFS = WALLS.map(material => wallPattern(material, 'f') + wallPattern(material, 's')).join('')

const DEFS =
  '<defs>' +
  WALL_DEFS +
  grid('f') +
  grid('s') +
  tile('f') +
  tile('s') +
  madrasaCells('f') +
  madrasaCells('s') +
  fins('f') +
  fins('s') +
  curtainGlass('f') +
  curtainGlass('s') +
  '</defs>'

export const SCENE: string =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" shape-rendering="crispEdges">' +
  `<style>${paintCss()}${MOTION_CSS}${cloudCss()}</style>` +
  DEFS +
  cityMap() +
  clouds() +
  '</svg>'

export const SCENE_ALT =
  'An isometric voxel map of Tashkent: streets and parks around Amir Timur Square, the Ankhor canal, the State Museum of History, Hotel Uzbekistan, Chorsu Bazaar and the Minor Mosque on the left, the Tashkent City tower, the Chimes clock tower, the TV Tower and Kukeldash Madrasa with the State Circus on the right, clouds drifting over it'

