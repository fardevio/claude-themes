// The two buildings, as pixel art.
//
// Left: a gray prefab panel block, its seams patched with black mastic, a stairwell of
// glass blocks, balconies each glazed or cluttered in its own way, and a yellow gas pipe.
// Right: a Brezhnev-era tower of white silicate brick, its recessed loggias faced in
// blue mosaic, with a rain pipe and a corner shop.
//
// Both are taller than any window, so they run off the top of the screen. Floors are
// 20 art pixels and bays 24, on a grid that starts at the origin, so the repeating tiles
// (SVG patterns) line up with the cells drawn over them. A cell's own life (lit windows,
// curtains, laundry, a man smoking) is drawn over its column's tile.

import { PAL } from './palette'
import { scrawl, word } from './letters'
import { cellRect, colorRect, fillRect, pattern, pick, Pix, seeded } from './pixel'

export const FH = 20
export const BW = 24
const TOP = -1240
/** Floors above this keep the plain tile: they are only seen in very tall windows. */
const DETAIL = 22

const floorY = (j: number) => -40 - FH * j

type Glass = 'lit-w' | 'lit-y' | 'lit-c' | 'lit-tv'
type Curtain = 'none' | 'tul' | 'red' | 'green' | 'beige' | 'half' | 'closed' | 'plant'

const CURTAIN_IDS: Record<Exclude<Curtain, 'none'>, readonly [unlit: string, lit: string]> = {
  tul: ['t-ct', 't-ctl'],
  red: ['t-cr', 't-crl'],
  green: ['t-cg', 't-cgl'],
  beige: ['t-cb', 't-cbl'],
  half: ['t-ch', 't-chl'],
  closed: ['t-cd', 't-cdl'],
  // plants look the same lit or not
  plant: ['t-cp', 't-cp'],
}

// ---------- shared tiles ----------

function glassRows(p: Pix, x0: number, x1: number, y0: number, y1: number): void {
  for (let y = y0; y <= y1; y++) {
    const color = y <= y0 + 1 ? 'gl0' : y >= y1 - 1 ? 'gl2' : 'gl1'
    p.rect(x0, y, x1 - x0 + 1, 1, color)
  }
}

function outline(p: Pix, x: number, y: number, w: number, h: number, color: string): void {
  p.rect(x, y, w, 1, color).rect(x, y + h - 1, w, 1, color).rect(x, y, 1, h, color).rect(x + w - 1, y, 1, h, color)
}

/** Curtains sit over the glass, which every window keeps at x 6..17, y 5..14. */
function curtain(kind: Exclude<Curtain, 'none'>, lit: boolean): Pix {
  const p = new Pix()
  const tul = lit ? 'tul-l' : 'tul'
  const tulle = () => {
    for (let y = 5; y <= 9; y++) {
      for (let x = 6; x <= 17; x++) {
        if ((x + y) % 2 === 0) {
          p.set(x, y, tul)
        }
      }
    }

    for (let x = 6; x <= 17; x += 3) {
      p.set(x, 10, tul)
    }
  }
  const drapes = (color: string) => {
    p.rect(6, 5, 12, 1, color).rect(6, 6, 2, 9, color).rect(16, 6, 2, 9, color)
    p.rect(8, 6, 1, 3, color).rect(15, 6, 1, 3, color)
  }

  if (kind === 'tul') {
    tulle()
  } else if (kind === 'half') {
    // one curtain pulled aside and tied back
    const c = lit ? 'cur-bl' : 'cur-b'
    p.rect(6, 5, 12, 1, c).rect(6, 6, 5, 4, c).rect(6, 10, 3, 5, c).set(9, 10, c)
  } else if (kind === 'closed') {
    // drapes drawn shut, a gap of light between them
    const c = lit ? 'cur-rl' : 'cur-r'
    p.rect(6, 5, 5, 10, c).rect(13, 5, 5, 10, c).rect(11, 5, 2, 2, c)

    for (const x of [8, 15]) {
      p.rect(x, 7, 1, 8, lit ? 'cur-r' : 'cur-rd')
    }
  } else if (kind === 'plant') {
    // geraniums and an aloe on the sill
    p.rect(7, 13, 3, 2, 'pot').rect(13, 13, 3, 2, 'pot')
    p.rect(6, 11, 5, 2, 'leaf').set(8, 10, 'geranium').set(7, 11, 'geranium').set(9, 11, 'geranium')
    p.rect(14, 9, 1, 4, 'leaf').set(13, 10, 'leaf').set(15, 10, 'leaf').set(12, 11, 'leaf').set(16, 11, 'leaf')
  } else {
    const color = ({ red: 'cur-r', green: 'cur-g', beige: 'cur-b' } as const)[kind]

    if (kind !== 'green') {
      tulle()
    }

    drapes(lit ? `${color}l` : color)
  }

  return p
}

/** A rug on the far wall and a lampshade: what a lit room shows when the curtains are open. */
function rug(): Pix {
  const p = new Pix().rect(8, 7, 8, 6, 'carpet-in')
  outline(p, 8, 7, 8, 6, 'rug-p')
  p.set(11, 9, 'rug-p').set(12, 10, 'rug-p').set(11, 10, 'rug-p').set(12, 9, 'rug-p')

  return p.rect(12, 5, 1, 1, 'cord').rect(10, 6, 5, 1, 'shade')
}

function snowCap(p: Pix, x0: number, x1: number, y: number, r: () => number): void {
  for (let x = x0; x <= x1; x++) {
    if (r() > 0.18) {
      p.set(x, y, 'snow')
    }
  }
}

// ---------- the panel block's tiles ----------

function panel(p: Pix): void {
  p.rect(0, 0, 24, 20, 'pa').rect(0, 0, 23, 1, 'pb').rect(0, 1, 1, 18, 'pb')
  p.rect(23, 0, 1, 20, 'ps').rect(0, 19, 24, 1, 'ps')
}

function woodFrame(p: Pix, light: string, dark: string): void {
  outline(p, 5, 4, 14, 12, light)
  p.rect(11, 5, 1, 10, light).rect(12, 5, 1, 10, dark).rect(13, 8, 5, 1, light)
}

function panelWindow(): Pix {
  const p = new Pix()
  panel(p)
  p.rect(4, 3, 16, 1, 'pd').rect(4, 4, 1, 12, 'pd')
  glassRows(p, 6, 17, 5, 14)
  p.line(6, 12, 9, 9, 'gl0')
  woodFrame(p, 'frame', 'frame-s')
  p.rect(4, 16, 16, 1, 'snow').rect(4, 17, 16, 1, 'sill-s')

  return p
}

function panelBalcony(): Pix {
  const p = new Pix().rect(0, 0, 24, 18, 'pd').rect(0, 0, 24, 2, 'ps')
  // the balcony door and the window beside it, in the slab's shadow
  p.rect(3, 2, 7, 8, 'frame-s').rect(4, 3, 5, 4, 'gl1').rect(4, 7, 5, 3, 'frame')
  p.rect(12, 2, 9, 7, 'frame-s').rect(13, 3, 7, 5, 'gl1').rect(13, 3, 7, 1, 'gl0').rect(16, 3, 1, 5, 'frame-s')
  p.rect(12, 9, 9, 1, 'sill')
  // the ribbed parapet with snow on its cap, then the slab
  p.rect(0, 11, 24, 7, 'bc')

  for (let x = 2; x < 24; x += 3) {
    p.rect(x, 11, 1, 7, 'bcr')
  }

  snowCap(p, 0, 23, 10, seeded(7))

  return p.rect(0, 18, 24, 1, 'slab').rect(0, 19, 24, 1, 'slab-s')
}

function glazing(kind: 'wood' | 'cor', withGlass: boolean, x0: number, x1: number, bars: number[]): Pix {
  const p = new Pix()
  const light = kind === 'wood' ? 'frame' : 'brown'
  const dark = kind === 'wood' ? 'frame-s' : 'brown-s'

  if (withGlass) {
    glassRows(p, x0, x1, 1, 9)
  }

  p.rect(x0, 1, x1 - x0 + 1, 1, light).rect(x0, 9, x1 - x0 + 1, 1, light)

  p.rect(x0, 4, x1 - x0 + 1, 1, dark)

  for (const x of bars) {
    p.rect(x, 1, 1, 9, light)
  }

  return p
}

function cladding(p: Pix, kind: 'cor' | 'cor-g' | 'board', x0: number, x1: number): Pix {
  for (let y = 11; y <= 17; y++) {
    for (let x = x0; x <= x1; x++) {
      if (kind === 'board') {
        // upright boards, painted long ago, a dark seam between each
        p.set(x, y, (x - x0) % 3 === 2 ? 'board-d' : 'board')
      } else {
        const stripe = Math.floor(x / 2) % 2 === 0
        p.set(x, y, kind === 'cor' ? (stripe ? 'cor' : 'cor-l') : stripe ? 'cor-g' : 'cor-gl')
      }
    }
  }

  return p
}

function stairTile(): Pix {
  const p = new Pix()
  panel(p)
  p.rect(4, 9, 16, 9, 'pd')
  p.rect(5, 10, 14, 7, 'gb')

  for (const x of [8, 12, 16]) {
    p.rect(x, 10, 1, 7, 'gbg')
  }

  return p.rect(5, 13, 14, 1, 'gbg').rect(4, 17, 16, 1, 'snow')
}

function stairGrid(): Pix {
  const p = new Pix()

  for (const x of [8, 12, 16]) {
    p.rect(x, 10, 1, 7, 'gblg')
  }

  return p.rect(5, 13, 14, 1, 'gblg')
}

function drips(): Pix {
  const p = new Pix()

  for (const [x, h] of [[6, 3], [8, 2], [12, 4], [15, 2], [17, 3]] as const) {
    p.rect(x, 17, 1, h, 'stain')
  }

  return p
}

const FLAKE = ['#.#.#', '.###.', '##.##', '.###.', '#.#.#']

/** Snowflakes cut from napkins and stuck to the glass for New Year. */
function paperFlakes(): Pix {
  return new Pix().sprite(FLAKE, { '#': 'pflake' }, 12, 6)
}

/** A string of bulbs that sags between two points, lit steady, never blinking. */
function garland(y: number, x0: number, x1: number): Pix {
  const p = new Pix()
  const colors = ['g1', 'g2', 'g3', 'g4']
  const mid = (x0 + x1) / 2

  for (let x = x0, i = 0; x <= x1; x += 2, i++) {
    const sag = Math.round(1.5 * (1 - ((x - mid) / (mid - x0)) ** 2))
    p.set(x, y + sag, colors[i % colors.length] ?? 'g1')
  }

  return p
}

function stairWindow(): Pix {
  const p = new Pix().rect(5, 10, 14, 7, 'gl1').rect(5, 10, 14, 1, 'gl0')
  outline(p, 4, 9, 16, 9, 'frame-s')

  return p.rect(11, 10, 1, 7, 'frame-s').line(6, 15, 8, 13, 'gl0')
}

function endWall(light: string, dark: string): Pix {
  return new Pix().rect(0, 0, 8, 20, light).rect(0, 0, 1, 20, dark).rect(0, 19, 8, 1, dark)
}

// ---------- the brick tower's tiles ----------

function brick(base: string, dark: string, light: string, mortar: string): Pix {
  const p = new Pix().rect(0, 0, 12, 6, mortar)
  p.rect(0, 0, 5, 2, base).rect(6, 0, 5, 2, dark)
  p.rect(0, 3, 2, 2, light).rect(3, 3, 5, 2, base).rect(9, 3, 3, 2, base)

  return p
}

function brickWindow(): Pix {
  const p = new Pix()
  p.rect(3, 1, 18, 1, 'lintel').rect(3, 2, 18, 1, 'lintel-s')
  p.rect(4, 3, 16, 1, 'br-e').rect(4, 3, 1, 13, 'br-e')
  glassRows(p, 6, 17, 5, 14)
  p.line(6, 12, 8, 10, 'gl0')
  brickFrame(p, 'frame', 'frame-s')

  return p.rect(4, 16, 16, 1, 'snow').rect(5, 17, 14, 1, 'sill-s')
}

function brickFrame(p: Pix, light: string, dark: string): void {
  outline(p, 5, 4, 14, 12, light)
  p.rect(9, 5, 1, 10, light).rect(14, 5, 1, 10, dark).rect(15, 8, 3, 1, light)
}

function loggia(): Pix {
  const p = new Pix().rect(2, 0, 20, 18, 'recess').rect(2, 0, 20, 2, 'recess-d')
  p.rect(4, 2, 6, 16, 'frame-s').rect(5, 3, 4, 6, 'gl1').rect(5, 10, 4, 7, 'recess-d')
  p.rect(12, 2, 8, 8, 'frame-s').rect(13, 3, 6, 6, 'gl1').rect(13, 3, 6, 1, 'gl0').rect(16, 3, 1, 6, 'frame-s')
  // the parapet, faced in small blue tiles
  p.rect(2, 11, 20, 7, 'mosaic')

  for (let y = 11; y < 18; y++) {
    for (let x = 2; x < 22; x++) {
      if ((x % 3 === 1 && y % 2 === 0) || y === 14) {
        p.set(x, y, 'mosaic-d')
      }
    }
  }

  snowCap(p, 2, 21, 10, seeded(11))

  return p.rect(0, 18, 24, 1, 'slab').rect(0, 19, 24, 1, 'slab-s')
}

function rainPipe(): Pix {
  return new Pix().rect(0, 0, 1, 20, 'pipe-l').rect(1, 0, 1, 20, 'pipe').rect(0, 0, 3, 1, 'pipe').rect(0, 1, 3, 1, 'pipe-l')
}

// ---------- defs ----------

const tile = (id: string, w: number, h: number, p: Pix) => pattern(id, w, h, p.svg(PAL))

export const BLOCK_DEFS =
  tile('t-lw', BW, FH, panelWindow()) +
  tile('t-lb', BW, FH, panelBalcony()) +
  tile('t-ls', BW, FH, stairTile()) +
  tile('t-sg', BW, FH, stairGrid()) +
  tile('t-le', 8, FH, endWall('pe', 'pes')) +
  tile('t-bk', 12, 6, brick('br', 'br-d', 'br-l', 'br-m')) +
  tile('t-be', 12, 6, brick('br-e', 'br-e', 'br-d', 'br-em')) +
  tile('t-rw', BW, FH, brickWindow()) +
  tile('t-rl', BW, FH, loggia()) +
  tile('t-pp', 3, FH, rainPipe()) +
  tile('t-lfw', BW, FH, (() => { const p = new Pix(); woodFrame(p, 'frame', 'frame-s'); return p })()) +
  tile('t-lfb', BW, FH, (() => { const p = new Pix(); woodFrame(p, 'brown', 'brown-s'); return p })()) +
  tile('t-rfw', BW, FH, (() => { const p = new Pix(); brickFrame(p, 'frame', 'frame-s'); return p })()) +
  tile('t-rfb', BW, FH, (() => { const p = new Pix(); brickFrame(p, 'brown', 'brown-s'); return p })()) +
  tile('t-rg', BW, FH, rug()) +
  Object.entries(CURTAIN_IDS)
    .map(([kind, [unlit, lit]]) => {
      const k = kind as Exclude<Curtain, 'none'>

      return tile(unlit, BW, FH, curtain(k, false)) + (lit === unlit ? '' : tile(lit, BW, FH, curtain(k, true)))
    })
    .join('') +
  tile('t-s1', BW, FH, drips()) +
  tile('t-s2', BW, FH, new Pix().rect(20, 0, 1, 20, 'stain').rect(21, 3, 1, 17, 'stain')) +
  tile('t-sw', BW, FH, stairWindow()) +
  tile('t-pf', BW, FH, paperFlakes()) +
  tile('t-pg', BW, FH, garland(5, 6, 17)) +
  tile('t-bg2', BW, FH, garland(9, 1, 22)) +
  // balcony glazing on the panel block: with glass, and frames alone over a lit pane
  tile('t-bw', BW, FH, glazing('wood', true, 0, 23, [0, 6, 12, 18, 23])) +
  tile('t-bwo', BW, FH, glazing('wood', false, 0, 23, [0, 6, 12, 18, 23])) +
  tile('t-bd', BW, FH, cladding(glazing('wood', true, 0, 23, [0, 6, 12, 18, 23]), 'board', 0, 23)) +
  tile('t-bdo', BW, FH, cladding(glazing('wood', false, 0, 23, [0, 6, 12, 18, 23]), 'board', 0, 23)) +
  tile('t-bc', BW, FH, cladding(glazing('cor', true, 0, 23, [0, 5, 11, 17, 23]), 'cor', 0, 23)) +
  tile('t-bco', BW, FH, cladding(glazing('cor', false, 0, 23, [0, 5, 11, 17, 23]), 'cor', 0, 23)) +
  tile('t-bg', BW, FH, cladding(new Pix(), 'cor-g', 0, 23)) +
  // the same for the tower's loggias, which sit between brick piers
  tile('t-gw', BW, FH, glazing('wood', true, 2, 21, [2, 7, 12, 17, 21])) +
  tile('t-gwo', BW, FH, glazing('wood', false, 2, 21, [2, 7, 12, 17, 21])) +
  tile('t-gd', BW, FH, cladding(glazing('wood', true, 2, 21, [2, 7, 12, 17, 21]), 'board', 2, 21)) +
  tile('t-gdo', BW, FH, cladding(glazing('wood', false, 2, 21, [2, 7, 12, 17, 21]), 'board', 2, 21)) +
  tile('t-gc', BW, FH, cladding(new Pix(), 'cor', 2, 21))

// ---------- what happens in each cell ----------

const LAUNDRY: readonly (readonly string[])[] = [
  ['aaa', 'aaa', 'aaa', 'aaa'],
  ['aaaaa', 'aaaaa', '.aaa.', '.aaa.'],
  ['a', 'a', 'a'],
  ['aaaaaa', 'aaaaaa', 'aaaaaa', 'aaaaaa', 'aaaaaa'],
]

const SMOKER = ['.f.', 'fff', 'ccc', 'cccc', 'ccc', 'ccc']

type Cell = { x: number; y: number; r: () => number; night: number }

/** A window: maybe lit at night, maybe a new frame, maybe curtains. */
function windowCell(c: Cell, building: 'l' | 'r', out: Out): void {
  const { x, y, r } = c
  // the draws keep their old odds so every window keeps its look; what was a plastic frame
  // or a blind before the scene went Soviet is now painted wood and tulle
  const drawnFrame = pick(r(), [['wood', 64], ['plastic', 18], ['brown', 18]] as const)
  const frame = drawnFrame === 'plastic' ? 'wood' : drawnFrame
  const drawnDrape = pick(r(), [['none', 18], ['tul', 10], ['red', 9], ['green', 10], ['beige', 10], ['blind', 9], ['half', 10], ['closed', 8], ['plant', 12]] as const)
  const drape = drawnDrape === 'blind' ? 'tul' : drawnDrape
  const lit = r() < c.night
  const glass = pick(r(), [['lit-w', 50], ['lit-y', 24], ['lit-c', 16], ['lit-tv', 10]] as const) as Glass
  // draws once used for windows that went dark; kept so every window keeps its look
  if (lit && drawnFrame === 'wood' && r() < 0.22) {
    r()
  }
  const parts: string[] = []
  const frameId = frame === 'brown' ? `t-${building}fb` : lit ? `t-${building}fw` : ''

  if (lit) {
    parts.push(colorRect(PAL, glass, x + 6, y + 5, 12, 10))

    if ((drape === 'none' || drape === 'tul' || drape === 'half') && r() < 0.6) {
      parts.push(cellRect(x, y, 't-rg'))
    }
  }

  if (frameId !== '') {
    parts.push(cellRect(x, y, frameId))
  }

  if (drape !== 'none') {
    parts.push(cellRect(x, y, CURTAIN_IDS[drape][lit ? 1 : 0]))
  }

  const body = parts.join('')
  out.cells.push(body)

  if (!lit && drawnFrame === 'wood' && r() < 0.12) {
    // the little top pane left open
    out.pix.rect(x + 13, y + 5, 5, 3, 'recess-d')
  }

  // two draws once spent on air conditioners and satellite dishes, which the Soviet yard
  // never had
  r()
  r()
}

type OpenGlass = { door: readonly [number, number, number, number]; panes: readonly (readonly [number, number, number, number])[] }

const PANEL_OPEN: OpenGlass = { door: [4, 3, 5, 4], panes: [[13, 3, 3, 5], [17, 3, 3, 5]] }
const LOGGIA_OPEN: OpenGlass = { door: [5, 3, 4, 6], panes: [[13, 3, 3, 6], [17, 3, 2, 6]] }

/** A balcony or loggia: glazed one of three ways, or open with whatever lives there. */
function balconyCell(c: Cell, kind: 'b' | 'g', out: Out): void {
  const { x, y, r } = c
  const style = pick(r(), [['open', 34], ['wood', 26], ['plastic', 20], ['cor', kind === 'b' ? 12 : 0], ['green', 8]] as const)
  const lit = r() < c.night + 0.05
  const glass = pick(r(), [['lit-w', 60], ['lit-y', 30], ['lit-c', 10]] as const)
  const parts: string[] = []
  const x0 = kind === 'b' ? 0 : 2
  const width = kind === 'b' ? 24 : 20

  if (style === 'wood' || style === 'plastic' || style === 'cor') {
    // plastic glazing came after the Soviet years: those balconies are glazed in wood over
    // a parapet of painted boards
    const id = `t-${kind}${style === 'cor' ? 'c' : style === 'plastic' ? 'd' : 'w'}`

    if (lit) {
      parts.push(colorRect(PAL, glass, x + x0, y + 2, width, 7), cellRect(x, y, `${id}o`))
    } else {
      parts.push(cellRect(x, y, id))
    }

    out.cells.push(parts.join(''))

    return
  }

  const open = kind === 'b' ? PANEL_OPEN : LOGGIA_OPEN

  if (lit) {
    for (const [gx, gy, gw, gh] of [open.door, ...open.panes]) {
      parts.push(colorRect(PAL, glass, x + gx, y + gy, gw, gh))
    }
  }

  if (style === 'green') {
    parts.push(cellRect(x, y, kind === 'b' ? 't-bg' : 't-gc'))
  }

  out.cells.push(parts.join(''))

  // what lives on an open balcony
  const thing = pick(r(), [['laundry', 30], ['jars', 12], ['plants', 14], ['skis', 10], ['rug', 10], ['boxes', 10], ['smoker', lit ? 14 : 0], ['bare', 10]] as const)
  const p = out.pix

  if (thing === 'laundry') {
    const line = new Pix().rect(x + x0 + 1, y + 3, width - 2, 1, 'line')
    let at = x + x0 + 2

    while (at < x + x0 + width - 4) {
      const item = LAUNDRY[Math.floor(r() * LAUNDRY.length)] as readonly string[]
      const color = pick(r(), [['ln1', 1], ['ln2', 2], ['ln3', 1], ['ln4', 1]] as const)
      const w = (item[0] ?? '').length

      if (at + w > x + x0 + width - 2) {
        break
      }

      line.sprite(item, { a: color }, at, y + 4)
      at += w + 1 + Math.floor(r() * 2)
    }

    out.laundry.push(line.svg(PAL))
  } else if (thing === 'jars') {
    for (let i = 0; i < 4; i++) {
      p.rect(x + x0 + 2 + i * 3, y + 8, 2, 2, 'jar').rect(x + x0 + 2 + i * 3, y + 7, 2, 1, 'lid')
    }
  } else if (thing === 'plants') {
    for (const px of [x + x0 + 3, x + x0 + 9]) {
      p.rect(px, y + 8, 3, 2, 'pot').rect(px - 1, y + 6, 5, 2, 'leaf').set(px + 1, y + 5, 'leaf')
    }
  } else if (thing === 'skis') {
    p.rect(x + x0 + width - 5, y + 1, 1, 9, 'skis').rect(x + x0 + width - 3, y + 1, 1, 9, 'skis').set(x + x0 + width - 6, y + 1, 'skis')
  } else if (thing === 'rug') {
    // a carpet hung over the parapet to air in the frost
    p.rect(x + x0 + 3, y + 9, 13, 9, 'carpet').rect(x + x0 + 4, y + 10, 11, 1, 'carpet-p').rect(x + x0 + 4, y + 16, 11, 1, 'carpet-p')
    p.rect(x + x0 + 8, y + 12, 3, 3, 'carpet-b').set(x + x0 + 9, y + 13, 'carpet-p')
  } else if (thing === 'boxes') {
    p.rect(x + x0 + 2, y + 5, 6, 5, 'box').rect(x + x0 + 3, y + 3, 4, 2, 'box-d').rect(x + x0 + 9, y + 7, 4, 3, 'box-d')
  } else if (thing === 'smoker') {
    p.sprite(SMOKER, { f: 'face', c: 'coat' }, x + 13, y + 4)
    out.embers.push(colorRect(PAL, 'ember', x + 17, y + 7, 1, 1))
  }

  // a draw once spent on a satellite dish
  if (style !== 'green') {
    r()
  }
}

function stairCell(c: Cell, out: Out): void {
  const lit = c.r() < c.night + 0.18
  const look = c.r()

  if (!lit) {
    if (look < 0.25) {
      // a landing whose glass blocks were swapped for a plain window
      out.cells.push(cellRect(c.x, c.y, 't-sw'))
    } else if (look < 0.5) {
      // a broken block patched with plywood
      out.pix.rect(c.x + 5 + 4 * Math.floor(c.r() * 3), c.y + (c.r() < 0.5 ? 10 : 14), 3, 3, 'ply')
    }

    if (c.r() < 0.15) {
      out.pix.line(c.x + 2, c.y + 4, c.x + 5, c.y + 2, 'scrawl').line(c.x + 5, c.y + 2, c.x + 8, c.y + 5, 'scrawl')
    }

    return
  }

  const body = colorRect(PAL, 'gbl', c.x + 5, c.y + 10, 14, 7) + cellRect(c.x, c.y, 't-sg')
  // draws once used for landings whose light went out; kept so the layout holds
  if (c.r() < 0.3) {
    c.r()
  }
  out.cells.push(body)
}

type Out = { cells: string[]; pix: Pix; laundry: string[]; embers: string[] }

/** How likely a window is lit at night, by floor: lower floors stay up later. */
const nightChance = (j: number) => (j > DETAIL ? 0 : j < 9 ? 0.3 : 0.22)

type Bay = { x: number; kind: 'win' | 'balc' | 'stair' }

function columns(bays: readonly Bay[], tiles: Record<Bay['kind'], string>): string {
  return bays.map(b => fillRect(b.x, TOP, BW, floorY(1) + FH - TOP, tiles[b.kind])).join('')
}

function cellsFor(bays: readonly Bay[], seed: number, building: 'l' | 'r', out: Out): void {
  const r = seeded(seed)
  // decorations draw from their own source, so they never change a window's look
  const deco = seeded(seed + 1231)

  for (let j = 1; j <= DETAIL; j++) {
    for (const b of bays) {
      const c: Cell = { x: b.x, y: floorY(j), r, night: nightChance(j) }

      if (b.kind === 'win') {
        windowCell(c, building, out)
      } else if (b.kind === 'balc') {
        balconyCell(c, building === 'l' ? 'b' : 'g', out)
      } else {
        stairCell(c, out)
      }

      weather(c, building, b.kind, out)
      newYear(c, b.kind, deco, out)
    }
  }
}

/** New Year: paper snowflakes and garlands in some windows, a garland on some balconies. */
function newYear(c: Cell, kind: Bay['kind'], deco: () => number, out: Out): void {
  const roll = deco()

  if (kind === 'win' && roll < 0.05) {
    out.cells.push(cellRect(c.x, c.y, 't-pf'))
  } else if (kind === 'win' && roll < 0.14) {
    out.cells.push(cellRect(c.x, c.y, 't-pg'))
  } else if (kind === 'balc' && roll < 0.1) {
    out.cells.push(cellRect(c.x, c.y, 't-bg2'))
  }
}

/**
 * Years of weather: panels darkened or freshly patched, drips under the sills, rust
 * streaks down from the balconies; on the brick, darker patches and white salt.
 */
function weather(c: Cell, building: 'l' | 'r', kind: Bay['kind'], out: Out): void {
  const { x, y, r } = c
  const roll = r()

  if (building === 'l') {
    if (roll < 0.14) {
      out.cells.push(`<rect class="k ${PAL.cls('p-dark')}" x="${x}" y="${y}"/>`)
    } else if (roll < 0.22) {
      out.cells.push(`<rect class="k ${PAL.cls('p-light')}" x="${x}" y="${y}"/>`)
    }

    const marks = r()

    if (kind === 'win' && marks < 0.3) {
      out.cells.push(cellRect(x, y, 't-s1'))
    } else if (kind === 'balc' && marks < 0.35) {
      out.cells.push(cellRect(x, y, 't-s2'))
    }

    return
  }

  if (roll < 0.2) {
    const w = 6 + Math.floor(r() * 18)
    const h = 4 + Math.floor(r() * 14)
    out.cells.push(colorRect(PAL, r() < 0.6 ? 'b-dark' : 'b-light', x + Math.floor(r() * (24 - w)), y + Math.floor(r() * (20 - h)), w, h))
  }

  if (kind === 'win' && r() < 0.3) {
    for (let i = 0; i < 3; i++) {
      out.cells.push(colorRect(PAL, 'efflo', x + 6 + Math.floor(r() * 12), y + 18, 1, 3 + Math.floor(r() * 8)))
    }
  }
}

function emit(out: Out): string {
  return (
    out.cells.join('') +
    out.pix.svg(PAL) +
    out.laundry.join('') +
    `<g class="nt">${out.embers.join('')}</g>`
  )
}

// ---------- the panel block, left ----------

const LEFT_BAYS: readonly Bay[] = [
  { x: 96, kind: 'win' },
  { x: 72, kind: 'stair' },
  { x: 48, kind: 'balc' },
  { x: 24, kind: 'win' },
  { x: 0, kind: 'balc' },
]

const BARS = (p: Pix, x: number, y: number) => {
  for (const bx of [7, 10, 13, 16]) {
    p.rect(x + bx, y + 5, 1, 10, 'bars')
  }

  p.rect(x + 6, y + 9, 12, 1, 'bars').set(x + 11, y + 6, 'bars').set(x + 12, y + 6, 'bars')
}

function panelGround(p: Pix, r: () => number): void {
  const y = floorY(0)

  for (const b of LEFT_BAYS) {
    if (b.kind === 'stair') {
      continue
    }

    stampWindow(p, b.x, y, 'l')

    // one ground-floor flat has bars; the rest were bare in Soviet years
    if (b.x === 24) {
      BARS(p, b.x, y)
    }
  }

  // the entrance
  const x = 72
  p.rect(x, y, 24, 20, 'pa').rect(x, y, 23, 1, 'pb').rect(x + 23, y, 1, 20, 'ps')
  p.rect(x + 6, y + 7, 12, 13, 'pd').rect(x + 7, y + 8, 10, 12, 'door')
  p.rect(x + 8, y + 9, 8, 1, 'door-l').rect(x + 8, y + 14, 8, 1, 'door-l').set(x + 15, y + 13, 'door-l')
  p.rect(x + 9, y + 11, 3, 2, 'notice')
  p.rect(x + 3, y + 5, 18, 2, 'canopy').rect(x + 4, y + 7, 16, 1, 'ps')
  snowCap(p, x + 3, x + 20, y + 4, r)
  p.set(x + 11, y + 7, 'bulb').set(x + 12, y + 7, 'bulb')
  p.rect(x + 9, y + 2, 6, 2, 'notice').set(x + 10, y + 2, 'ps').set(x + 13, y + 3, 'ps')
  p.line(x + 1, y + 16, x + 4, y + 13, 'scrawl').line(x + 4, y + 13, x + 5, y + 16, 'scrawl')

  // the gas pipe, with its loop over the door
  const py = y - 2

  for (let gx = -40; gx < 120; gx++) {
    if (gx > x + 2 && gx < x + 21) {
      continue
    }

    p.set(gx, py, 'gas').set(gx, py + 1, 'gas-s')

    if (gx % 12 === 0) {
      p.set(gx, py + 2, 'pd')
    }
  }

  p.rect(x + 1, py - 6, 2, 7, 'gas').rect(x + 21, py - 6, 2, 7, 'gas').rect(x + 1, py - 7, 22, 1, 'gas').rect(x + 1, py - 6, 22, 1, 'gas-s')
  p.rect(x + 2, py - 6, 1, 7, 'gas-s').rect(x + 22, py - 6, 1, 7, 'gas-s')
  p.rect(113, py + 2, 2, 12, 'gas').rect(115, py + 2, 1, 12, 'gas-s').rect(110, y + 12, 6, 6, 'frame-s').rect(111, y + 13, 4, 1, 'pd')

  // the plinth, with a kid's chalk on it, split by the swing's post and the mushroom's stem
  p.rect(-40, -21, 168, 5, 'plinth')
  scrawl(p, 'ЗДЕСЬ', 6, -21, 'chalk')
  scrawl(p, 'БЫЛ', 29, -21, 'chalk')
  scrawl(p, 'ФАР', 44, -21, 'chalk')
}

/** Draws a building's plain window into a Pix, for cells off the column tiles. */
function stampWindow(p: Pix, x: number, y: number, building: 'l' | 'r'): void {
  if (building === 'l') {
    p.rect(x, y, 24, 20, 'pa').rect(x, y, 23, 1, 'pb').rect(x, y + 1, 1, 18, 'pb').rect(x + 23, y, 1, 20, 'ps')
    p.rect(x + 4, y + 3, 16, 1, 'pd').rect(x + 4, y + 4, 1, 12, 'pd')
  } else {
    p.rect(x + 3, y + 1, 18, 1, 'lintel').rect(x + 3, y + 2, 18, 1, 'lintel-s')
    p.rect(x + 4, y + 3, 16, 1, 'br-e').rect(x + 4, y + 3, 1, 13, 'br-e')
  }

  for (let gy = 5; gy <= 14; gy++) {
    p.rect(x + 6, y + gy, 12, 1, gy <= 6 ? 'gl0' : gy >= 13 ? 'gl2' : 'gl1')
  }

  outline(p, x + 5, y + 4, 14, 12, 'frame')
  p.rect(x + 11, y + 5, 1, 10, 'frame').rect(x + 4, y + 16, 16, 1, 'snow').rect(x + 4, y + 17, 16, 1, building === 'l' ? 'pd' : 'sill-s')
}

/** Stray mastic: the black tar that patches the panel seams. */
function mastic(p: Pix, r: () => number): void {
  for (let i = 0; i < 46; i++) {
    const j = 1 + Math.floor(r() * DETAIL)
    const bay = Math.floor(r() * 5)

    if (r() < 0.6) {
      p.rect(bay * BW + Math.floor(r() * 12), floorY(j) + FH - 1, 4 + Math.floor(r() * 9), 1, 'pm')
    } else {
      p.rect(bay * BW + BW - 1, floorY(j) + Math.floor(r() * 10), 1, 3 + Math.floor(r() * 6), 'pm')
    }
  }
}

export function panelBlock(): string {
  const r = seeded(1958)
  const out: Out = { cells: [], pix: new Pix(), laundry: [], embers: [] }
  cellsFor(LEFT_BAYS, 4, 'l', out)
  mastic(out.pix, r)
  panelGround(out.pix, r)

  return (
    fillRect(120, TOP, 8, -20 - TOP, 't-le') +
    columns(LEFT_BAYS, { win: 't-lw', balc: 't-lb', stair: 't-ls' }) +
    emit(out)
  )
}

// ---------- the brick tower, right ----------

const RIGHT_BAYS: readonly Bay[] = [
  { x: -120, kind: 'balc' },
  { x: -96, kind: 'win' },
  { x: -72, kind: 'win' },
  { x: -48, kind: 'balc' },
  { x: -24, kind: 'win' },
]

function brickGround(p: Pix, r: () => number): void {
  const y = floorY(0)

  // the shop: a sign, two windows of shelves, a door under a little canopy
  p.rect(-121, y - 1, 50, 10, 'sign-glow')
  p.rect(-119, y, 46, 8, 'sign')
  word(p, 'ПРОДУКТЫ', -116, y + 1, 'sign-t')

  for (const sx of [-118, -94]) {
    p.rect(sx, y + 9, 19, 10, 'door').rect(sx + 1, y + 10, 17, 8, 'shopwin')

    for (const shelf of [y + 13, y + 16]) {
      p.rect(sx + 1, shelf, 17, 1, 'shelf')

      for (let bx = sx + 2; bx < sx + 17; bx += 2) {
        if (r() > 0.25) {
          p.set(bx, shelf - 1, 'shelf')
        }
      }
    }

    for (let bx = sx + 3; bx < sx + 18; bx += 4) {
      p.rect(bx, y + 10, 1, 8, 'bars')
    }
  }

  p.rect(-67, y + 6, 11, 14, 'br-e').rect(-66, y + 7, 9, 13, 'door').rect(-64, y + 8, 5, 4, 'shopwin')
  p.rect(-70, y + 4, 17, 2, 'canopy')
  p.set(-63, y + 6, 'bulb').set(-62, y + 6, 'bulb')
  snowCap(p, -70, -54, y + 3, r)

  for (const b of RIGHT_BAYS.slice(3)) {
    stampWindow(p, b.x, y, 'r')
  }

  // the rain pipe's foot and the ice under it
  p.rect(-96, y + 14, 2, 4, 'pipe').rect(-99, y + 18, 5, 1, 'pipe').rect(-101, y + 19, 6, 1, 'snow-s')

  p.rect(-128, -20, 168, 4, 'plinth')
}

export function brickTower(): string {
  const r = seeded(1972)
  const out: Out = { cells: [], pix: new Pix(), laundry: [], embers: [] }
  cellsFor(RIGHT_BAYS, 9, 'r', out)
  brickGround(out.pix, r)

  return (
    fillRect(-128, TOP, 8, -20 - TOP, 't-be') +
    fillRect(-120, TOP, 160, -20 - TOP, 't-bk') +
    columns(RIGHT_BAYS, { win: 't-rw', balc: 't-rl', stair: 't-rw' }) +
    fillRect(-96, TOP, 3, floorY(0) - TOP + 14, 't-pp') +
    emit(out)
  )
}
