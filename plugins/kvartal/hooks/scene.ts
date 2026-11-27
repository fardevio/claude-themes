// Kvartal: the yard of a Soviet residential block, the chat hanging in the gap between two buildings.
//
// The whole scene is pixel art at a whole-number scale: 3 screen pixels to an art pixel,
// 2 in small windows and 4 or 5 in very large ones, so every pixel stays square. The root
// has no viewBox. Each layer is a nested svg pinned to an edge or the middle of the
// window, and a CSS scale draws it at the current size. The buildings sit on the left and
// right edges and run off the top. The gap between them holds a low sky, wires with
// crows, the town and a power-plant chimney far off, and the yard at the foot.
//
// Light mode is a flat November afternoon. Dark mode is the same yard at night, under a
// sodium-lit sky, with a few windows still on. Everything that moves rests in place in the
// plain markup, so the scene is finished with motion off. Nothing changes faster than
// once a second, except a crow's wingbeat.

import { BLOCK_DEFS, brickTower, panelBlock } from './blocks'
import { park } from './cars'
import { word, wordWidth } from './letters'
import { offsetCss, startAt } from './motion'
import { PAL } from './palette'
import { colorRect, fillRect, pattern, Pix, seeded } from './pixel'
import { SNOW_BACK_LEFT, SNOW_BACK_RIGHT, SNOW_DEFS, SNOW_LEFT, SNOW_MOTION, SNOW_RIGHT } from './snow'

const cls = (name: string) => PAL.cls(name)

// ---------- sky ----------

function checker(id: string, a: string, b: string): string {
  return pattern(id, 2, 2, new Pix().set(0, 0, a).set(1, 1, a).set(1, 0, b).set(0, 1, b).svg(PAL))
}

const BANDS = [
  ['sky0', -1600, -430],
  ['sky1', -430, -310],
  ['sky2', -310, -205],
  ['sky3', -205, -115],
  ['sky4', -115, 0],
] as const

function sky(): string {
  const rects = BANDS.map(([color, top, bottom]) => colorRect(PAL, color, -20, top, 1700, bottom - top)).join('')
  const dither = BANDS.slice(1)
    .map(([, top], i) => fillRect(-20, top - 2, 1700, 4, `t-d${i}`))
    .join('')
  const r = seeded(31)
  const streaks = new Pix()

  for (let i = 0; i < 46; i++) {
    const y = -440 + Math.floor(r() * 320)
    const x = Math.floor(r() * 1600)
    const len = 30 + Math.floor(r() * 170)
    const color = y < -260 ? 'streak' : 'streak2'
    streaks.rect(x, y, len, 1, color)

    if (r() < 0.4) {
      streaks.rect(x + 10, y + 1, Math.floor(len * 0.6), 1, color)
    }
  }

  return rects + dither + streaks.svg(PAL)
}

const SKY_DEFS = BANDS.slice(1)
  .map(([color], i) => checker(`t-d${i}`, (BANDS[i] as readonly [string, number, number])[0], color))
  .join('')

// ---------- the town beyond ----------

const TOWN_DEFS =
  pattern('t-fw', 3, 4, new Pix().set(1, 1, 'far-win').svg(PAL)) +
  pattern('t-mw', 4, 5, new Pix().rect(1, 2, 2, 1, 'mid-win').svg(PAL))

const HORIZON = -16

function town(): string {
  const r = seeded(77)
  const lit = new Pix()
  let far = ''
  let mid = ''

  for (let x = -460; x < 460; ) {
    const w = 14 + Math.floor(r() * 26)
    const h = 22 + Math.floor(r() * 40)
    const top = HORIZON - h
    far += colorRect(PAL, 'far', x, top, w, h) + fillRect(x + 1, top + 2, w - 2, h - 4, 't-fw')

    if (r() < 0.4) {
      far += colorRect(PAL, 'far', x + 2 + Math.floor(r() * (w - 6)), top - 3, 3, 3)
    }

    for (let k = 0; k < 3; k++) {
      const gx = x + 1 + Math.floor(r() * (w - 3))
      const gy = top + 2 + Math.floor(r() * (h - 6))
      lit.set(gx - (((gx % 3) + 3) % 3) + 1, gy - (((gy % 4) + 4) % 4) + 1, 'far-lit')
    }

    x += w + 2 + Math.floor(r() * 14)
  }

  for (const [x0, x1] of [[-440, -150], [150, 440]] as const) {
    for (let x = x0; x < x1; ) {
      const w = 22 + Math.floor(r() * 24)
      const h = 18 + Math.floor(r() * 26)
      const top = HORIZON - h
      mid += colorRect(PAL, 'mid', x, top, w, h) + fillRect(x + 2, top + 3, w - 4, h - 5, 't-mw')

      for (let k = 0; k < 2; k++) {
        const gx = x + 2 + Math.floor(r() * (w - 6))
        const gy = top + 3 + Math.floor(r() * (h - 8))
        lit.rect(gx - (((gx % 4) + 4) % 4) + 1, gy - (((gy % 5) + 5) % 5) + 2, 2, 1, 'mid-lit')
      }

      x += w + 8 + Math.floor(r() * 24)
    }
  }

  // bare trees at the edge of the yard
  const trees = new Pix()

  for (const tx of [-150, -96, -40, 30, 88, 140]) {
    const h = 16 + Math.floor(r() * 12)
    trees.rect(tx, HORIZON - h, 1, h, 'tree-far')

    for (let k = 0; k < 4; k++) {
      const by = HORIZON - h + 2 + k * 3
      const dir = r() < 0.5 ? 1 : -1
      trees.line(tx, by + 3, tx + dir * (2 + Math.floor(r() * 4)), by, 'tree-far')
    }
  }

  return far + lit.svg(PAL) + colorRect(PAL, 'fog', -500, -120, 1000, 104) + mid + colorRect(PAL, 'fog2', -500, -40, 1000, 24) + trees.svg(PAL)
}

/**
 * Two striped chimneys of the heating plant far off, their steam leaning east. Pinned
 * just past the tower's corner, so the chat never hides them, and faded for distance.
 */
function chimneys(): string {
  let out = ''
  let lights = ''
  let steam = ''

  for (const [x, w, h] of [[-158, 4, 118], [-146, 3, 100]] as const) {
    const top = HORIZON - h

    for (let y = top, i = 0; y < HORIZON; y += 10, i++) {
      out += colorRect(PAL, i % 2 === 0 ? 'chim-r' : 'chim-w', x, y, w, Math.min(10, HORIZON - y))
    }

    lights += colorRect(PAL, 'avia', x, top + 1, w, 1) + colorRect(PAL, 'avia', x, top + Math.round(h / 2), w, 1)

    // puffs along the plume, leaning east and growing as they rise
    for (let i = 0; i < 5; i++) {
      const cx = x + Math.floor(w / 2) + i * 6
      const cy = top - 4 - i * 6
      const rr = 2 + i
      const puff = new Pix().disc(cx, cy, rr, 'steam').disc(cx + rr, cy + 1, rr - 1, 'steam').disc(cx - rr + 1, cy + 1, Math.max(1, rr - 2), 'steam')
      steam += puff.svg(PAL)
    }
  }

  return steam + out + lights
}

// ---------- wires and crows ----------

// Wires run from bracket to bracket between the two buildings. Each half droops away
// from its wall, then runs flat, and the flat halves meet somewhere in the middle at any
// window width. Pinned to the top, with the buildings' sideways shift, and each half
// clipped at the middle so neither runs past the other.

/** Height below the top where a wire leaves the wall, and how far it droops. */
const WIRES: readonly (readonly [number, number])[] = [
  [50, 14],
  [68, 16],
  [124, 12],
]

/** Pixels from the wall to where a wire runs flat. */
const DROOP = 150

/** The wall's edge: the panel block's right side, the tower's left side, as each group draws it. */
const WALL = 128

function wireY(wire: number, out: number): number {
  const [y0, sag] = WIRES[wire] ?? [0, 0]
  const u = Math.min(1, out / DROOP)

  return y0 + Math.round(sag * (2 * u - u * u))
}

function wires(side: 'l' | 'r'): string {
  const p = new Pix()
  const dir = side === 'l' ? 1 : -1

  WIRES.forEach((_, w) => {
    for (let out = 0; out < 2600; out++) {
      p.set(dir * (WALL + out), wireY(w, out), 'wire')
    }

    p.rect(side === 'l' ? WALL - 2 : -WALL, wireY(w, 0) - 1, 2, 3, 'wire')
  })

  return p.svg(PAL)
}

// Crows sit on the wires near the walls, where the chat leaves the sky open. A crow faces
// left or right and now and then glances back for a few seconds. All share one cycle,
// each glancing at its own moment, at least 5 seconds from any other's, so no two ever
// turn together, and the uneven gaps hide the rhythm. The body is drawn once; only the
// beak moves, from the front of the head to the back.
//
// The crows stop after about 15 minutes, like the snow, so the scene goes still. A running
// animation makes the browser draw a new frame every refresh, even when nothing on screen
// changes between steps, and that kept the GPU busy for as long as the app stayed open.
// Each animation ends on a cycle boundary, where every crow is back in its resting pose.
const CROW_CYCLE = 48

/** How long the crows move after a session starts, in seconds, before they settle. */
const CROWS_FOR = 900

/** How many full cycles of `seconds` fit in the crows' time. */
const loops = (seconds: number) => Math.max(1, Math.round(CROWS_FOR / seconds))

/** Where in the cycle a glance starts, so it lasts the cycle's last 3 seconds. */
const GLANCE_AT = (((CROW_CYCLE - 3) / CROW_CYCLE) * 100).toFixed(3)

const PERCH = ['.cc.....', '.ccc....', '.cccc...', '.ccccc..', '..cccccc', '...cc...', '...l.l..']

/** Side, wire, pixels out from the wall, facing right, second of the cycle it glances. */
const CROWS: readonly (readonly ['l' | 'r', number, number, boolean, number])[] = [
  ['l', 2, 14, true, 0],
  ['r', 1, 12, false, 23],
]

function crows(side: 'l' | 'r'): string {
  return CROWS.filter(([s]) => s === side)
    .map(([, wire, out, right, at]) => {
      const x = (side === 'l' ? WALL + out : -WALL - out) - 4
      const y = wireY(wire, out) - 7
      const body = new Pix().sprite(PERCH, { c: 'crow', l: 'crow-l' }, x, y, right).svg(PAL)
      const front = right ? x + 7 : x
      const back = right ? x + 3 : x + 4
      const offset = startAt((CROW_CYCLE - at) % CROW_CYCLE)

      const beaks = `<g class="ca ${offset}">${colorRect(PAL, 'crow-l', front, y + 1, 1, 1)}</g><g class="cb ${offset}">${colorRect(PAL, 'crow-l', back, y + 1, 1, 1)}</g>`

      // the whole crow hops once a cycle, half a minute before its glance
      return `<g class="hp ${offset}">${body}${beaks}</g>`
    })
    .join('')
}

// One crow, on the left, now and then flies to another wire and, later, back: it takes off,
// flaps along an arc for a few seconds, and lands facing the way it came.
const FLY_UP = ['c.......c', '.cc...cc.', '..ccccc..', '...ccc...']
const FLY_DOWN = ['.........', '..ccccc..', '.cc.c.cc.', 'c...c...c']

/** Seconds for one round trip, and for each flight within it. */
const TRIP = 70
const FLIGHT = 3.5

type Perch = readonly [wire: number, out: number]

const TRAVELERS: Partial<Record<'l' | 'r', readonly [from: Perch, to: Perch, startsAt: number]>> = {
  l: [[1, 10], [0, 22], 12],
}

const pct = (seconds: number) => ((seconds / TRIP) * 100).toFixed(3)

/** Keyframes that show a wing frame on alternate quarter seconds of each flight. */
function flapFrames(name: string, parity: number, flights: readonly number[]): string {
  const frames = ['0%{opacity:0}']

  for (const start of flights) {
    for (let t = 0, k = 0; t < FLIGHT; t += 0.25, k++) {
      frames.push(`${pct(start + t)}%{opacity:${k % 2 === parity ? 1 : 0}}`)
    }

    frames.push(`${pct(start + FLIGHT)}%{opacity:0}`)
  }

  return `@keyframes ${name}{${frames.join('')}}`
}

/** The traveling crow on one side, if it has one, and the rules that move it. */
function traveler(side: 'l' | 'r'): { markup: string; css: string } {
  const trip = TRAVELERS[side]

  if (trip === undefined) {
    return { markup: '', css: '' }
  }

  const [from, to, startsAt] = trip
  const at = ([wire, out]: Perch) => ({ x: (side === 'l' ? WALL + out : -WALL - out) - 4, y: wireY(wire, out) - 7 })
  const a = at(from)
  const b = at(to)
  const legend = { c: 'crow', l: 'crow-l' }
  const towardB = b.x > a.x
  const perchA = new Pix().sprite(PERCH, legend, a.x, a.y, towardB).set(towardB ? a.x + 7 : a.x, a.y + 1, 'crow-l').svg(PAL)
  const perchB = new Pix().sprite(PERCH, legend, b.x, b.y, !towardB).set(!towardB ? b.x + 7 : b.x, b.y + 1, 'crow-l').svg(PAL)
  const up = new Pix().sprite(FLY_UP, { c: 'crow' }, a.x, a.y + 2).svg(PAL)
  const down = new Pix().sprite(FLY_DOWN, { c: 'crow' }, a.x, a.y + 2).svg(PAL)
  const n = `t${side}`
  const go = TRIP / 2 - FLIGHT
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lift = Math.min(a.y, b.y) - a.y - 12
  const css =
    `.${n}a{animation:${n}a ${TRIP}s steps(1) -${startsAt}s ${loops(TRIP)}}` +
    `@keyframes ${n}a{0%{opacity:1}${pct(go)}%{opacity:0}${pct(TRIP - FLIGHT)}%{opacity:0}100%{opacity:1}}` +
    `.${n}b{opacity:0;animation:${n}b ${TRIP}s steps(1) -${startsAt}s ${loops(TRIP)}}` +
    `@keyframes ${n}b{0%{opacity:0}${pct(go + FLIGHT)}%{opacity:1}${pct(TRIP - FLIGHT)}%{opacity:0}}` +
    `.${n}m{animation:${n}m ${TRIP}s ease-in-out -${startsAt}s ${loops(TRIP)}}` +
    `@keyframes ${n}m{0%,${pct(go)}%{transform:none}${pct(go + FLIGHT / 2)}%{transform:translate(${dx / 2}px,${lift}px)}` +
    `${pct(go + FLIGHT)}%,${pct(TRIP - FLIGHT)}%{transform:translate(${dx}px,${dy}px)}` +
    `${pct(TRIP - FLIGHT / 2)}%{transform:translate(${dx / 2}px,${lift}px)}100%{transform:none}}` +
    `.${n}u{opacity:0;animation:${n}u ${TRIP}s steps(1) -${startsAt}s ${loops(TRIP)}}` +
    `.${n}d{opacity:0;animation:${n}d ${TRIP}s steps(1) -${startsAt}s ${loops(TRIP)}}` +
    flapFrames(`${n}u`, 0, [go, TRIP - FLIGHT]) +
    flapFrames(`${n}d`, 1, [go, TRIP - FLIGHT])
  const markup =
    `<g class="${n}a">${perchA}</g><g class="${n}b">${perchB}</g>` +
    `<g class="${n}m"><g class="${n}u">${up}</g><g class="${n}d">${down}</g></g>`

  return { markup, css }
}

const TRAVEL = { l: traveler('l'), r: traveler('r') }

// ---------- the yard ----------

/**
 * The yard floor: snow banked against the buildings, then a drive of packed snow with
 * two wavering tyre ruts, old asphalt showing through in patches, puddles in the ruts.
 * No curb and no street: cars park wherever the snow lets them.
 */
function ground(): string {
  const p = new Pix()
  const r = seeded(5)
  const wave = (x: number, k: number) => Math.round(Math.sin(x / (23 + k)) + 0.6 * Math.sin(x / (9 + k) + k))

  for (let x = -20; x < 1700; x++) {
    const top = -18 + Math.max(0, Math.min(3, Math.round(1.5 + 1.2 * Math.sin(x / 9) + 0.8 * Math.sin(x / 23 + 1))))
    p.rect(x, top, 1, -top, 'snow').set(x, -14, 'snow-s')

    // the packed drive, its edges wandering
    const upper = -11 + (Math.sin(x / 11) + Math.sin(x / 29 + 2) > 1 ? 1 : 0)
    const lower = -4 - (Math.sin(x / 13 + 1) + Math.sin(x / 31) > 1 ? 1 : 0)
    p.rect(x, upper, 1, lower - upper, 'snow-d')

    // two ruts, broken where fresh snow has drifted in
    for (const [y, k] of [[-9, 0], [-6, 4]] as const) {
      if (Math.sin(x / 7.3 + k) + Math.sin(x / 19.7 + k * 2) > -1.2) {
        p.set(x, y + wave(x, k), 'asph')
      }
    }

    if (Math.sin(x / 5.9) + Math.sin(x / 14.3 + 3) > 1.6) {
      p.set(x, -2, 'snow-s')
    }
  }

  for (let i = 0; i < 18; i++) {
    const x = Math.floor(r() * 1600)
    p.rect(x, -8 + Math.floor(r() * 2), 3 + Math.floor(r() * 7), 1, 'asph-l')
  }

  for (let i = 0; i < 10; i++) {
    const x = 120 + Math.floor(r() * 1400)
    const w = 5 + Math.floor(r() * 8)
    const y = i % 2 === 0 ? -9 : -6
    p.rect(x, y + wave(x, i % 2 === 0 ? 0 : 4), w, 1, 'puddle').set(x + 1, y + wave(x + 1, i % 2 === 0 ? 0 : 4), 'puddle-l')
  }

  return p.svg(PAL)
}

function shrubs(p: Pix, x0: number, x1: number, r: () => number): void {
  for (let x = x0; x < x1; x++) {
    const h = 3 + Math.round(2 * Math.sin(x / 4) + 1.5 * Math.sin(x / 9 + 1) + r())
    p.rect(x, -16 - h, 1, h, 'shrub').set(x, -17 - h, 'snow')

    if (r() < 0.5) {
      p.set(x, -16 - h, 'snow')
    }
  }
}

const BENCH = [
  '.LLLLLLLLLLLLLLLL.',
  '.bbbbbbbbbbbbbbbb.',
  '..g............g..',
  'LLLLLLLLLLLLLLLLLL',
  'bbbbbbbbbbbbbbbbbb',
  '.gg............gg.',
  '.gg............gg.',
]

const CAT = ['d.d...', 'cecc..', 'cccccd']

const BABUSHKA = ['.sss.', 'sfffs', '.ccc.', 'ccccc', 'ccccc', 'ccccc', 'ccccc', '.c.c.', '.c.c.']

/** A weeping birch: white bark with black marks, branches reaching up, twigs hanging down. */
function birch(p: Pix, x: number, base: number, r: () => number): void {
  const top = base - 170
  const lean = (y: number) => Math.round(((base - y) / 170) * -3)

  for (let y = top; y <= base; y++) {
    const w = y > base - 90 ? 3 : y > base - 135 ? 2 : 1
    const tx = x + lean(y)
    p.rect(tx, y, w, 1, 'birch')

    if (r() < 0.18) {
      p.rect(tx + Math.floor(r() * w), y, Math.min(w, 1 + Math.floor(r() * 2)), 1, 'birch-k')
    }
  }

  const branch = (sx: number, sy: number, dir: number, len: number, rise: number, depth: number): void => {
    const ex = sx + dir * len
    const ey = sy - rise
    p.line(sx, sy, ex, ey, depth === 0 ? 'twig-l' : 'twig')

    const hangs = Math.max(2, Math.floor(len / 4))

    for (let t = 1; t <= hangs; t++) {
      const hx = Math.round(sx + ((ex - sx) * t) / hangs)
      const hy = Math.round(sy + ((ey - sy) * t) / hangs)
      p.line(hx, hy, hx + dir * Math.floor(r() * 2), hy + 5 + Math.floor(r() * (8 + len / 2)), 'twig')
    }

    if (depth === 0 && len > 10) {
      branch(Math.round((sx + ex) / 2), Math.round((sy + ey) / 2), dir, Math.floor(len * 0.5), Math.floor(rise * 0.7), 1)
    }
  }

  for (let k = 0; k < 14; k++) {
    const by = base - 62 - Math.floor(r() * 105)
    const dir = r() < 0.5 ? 1 : -1
    const height = (base - by) / 170
    const len = Math.round(8 + r() * 16 * (1.3 - height))
    branch(x + 1 + lean(by), by, dir, len, 6 + Math.floor(r() * 10), 0)
  }
}

function glowDiscs(cx: number, cy: number, radii: readonly number[], color: string): string {
  return radii.map(rr => new Pix().disc(cx, cy, rr, color).svg(PAL)).join('')
}

/** A cone of light from a lamp down to the ground, widening row by row. */
function cone(cx: number, top: number, bottom: number, from: number, to: number, color: string): string {
  const p = new Pix()

  for (let y = top; y <= bottom; y++) {
    const half = Math.round(from + ((to - from) * (y - top)) / (bottom - top))
    p.rect(cx - half, y, half * 2 + 1, 1, color)
  }

  return p.svg(PAL)
}

function pool(cx: number, cy: number, rx: number, color: string): string {
  const p = new Pix()

  for (let dy = -2; dy <= 2; dy++) {
    const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / 9))
    p.rect(cx - half, cy + dy, half * 2, 1, color)
  }

  return p.svg(PAL)
}

/** The bulb over a podyezd door at night: a halo, a narrow cone onto the steps, a pool. */
function porchLight(cx: number, bulbY: number): string {
  return (
    glowDiscs(cx, bulbY, [7, 4, 2], 'glow-door') +
    cone(cx, bulbY + 1, -8, 2, 11, 'glow-door') +
    cone(cx, bulbY + 1, -8, 1, 6, 'glow-door') +
    pool(cx, -8, 15, 'glow-door') +
    pool(cx, -8, 8, 'glow-door')
  )
}

function leftFront(): string {
  const r = seeded(19)
  const p = new Pix()
  p.rect(76, -20, 16, 2, 'canopy').rect(74, -18, 20, 2, 'curb')
  // the playground, in front of the panel block where the chat leaves it in view
  const seat = swing(p, 2)
  mushroom(p, 31, -7)
  const rocketRails = rocket(p, 56, -7, r)
  // the kiosk stands at the panel block's inner corner, where the chat never covers it
  kiosk(p, 97, -7, r)
  birch(p, 154, -6, r)
  snowman(p, 166, -7)
  // the street light stands behind the kiosk, its arm reaching out toward the yard, clear
  // of the birch
  const lx = 132
  const hx = lx + 13
  const lamp =
    colorRect(PAL, 'post', lx, -118, 1, 112) +
    colorRect(PAL, 'post-s', lx + 1, -118, 1, 112) +
    new Pix()
      .line(lx + 1, -118, lx + 5, -122, 'post')
      .rect(lx + 5, -123, 6, 1, 'post')
      .rect(hx - 3, -124, 7, 2, 'lamp-head')
      .rect(hx - 2, -122, 5, 1, 'lamp-on')
      .rect(hx - 3, -125, 7, 1, 'snow')
      .svg(PAL)
  // the light stands behind the kiosk, so its cone falls behind it too, and the kiosk
  // shows dark against it
  const streetGlow =
    cone(hx, -121, -8, 3, 24, 'glow') +
    cone(hx, -121, -8, 2, 12, 'glow') +
    glowDiscs(hx, -122, [3], 'glow') +
    pool(hx, -9, 26, 'glow') +
    pool(hx, -9, 13, 'glow')

  return lamp + `<g class="nt">${streetGlow}</g>` + rocketRails + p.svg(PAL) + seat
}

const CAR = [
  '........SSSSSSSSSSS...........',
  '.......SSSSSSSSSSSSSS.........',
  '......cGGGGGcGGGGGGcc.........',
  '.....cGGGGGGcGGGGGGGcc........',
  'SSSSSSSSSSSSSSSSSSSSSSSSSSSSSS',
  'cccccccccccccccccccccccccccccc',
  'cCcccccccccCccccccccCcccccccCc',
  'cccccccccccccccccccccccccccccc',
  'CCCwwwCCCCCCCCCCCCCCCwwwCCCCCC',
  '...www...............www......',
]

const KIOSK_SIGN = 'СОЮЗПЕЧАТЬ'

/**
 * A Soyuzpechat newspaper kiosk, about two and a half meters tall: a sign board on the
 * roof, a glazed band of papers and magazines with the little serving window, blue
 * panels below. Closed and dark at night.
 */
function kiosk(p: Pix, x: number, base: number, r: () => number): void {
  const w = 52
  const top = base - 21
  const gx = x + 3
  const gw = w - 6
  snowCap(p, x, x + w - 1, top - 1, r)
  p.rect(x, top, w, 7, 'kiosk-b')
  word(p, KIOSK_SIGN, x + Math.floor((w - wordWidth(KIOSK_SIGN)) / 2), top + 1, 'kiosk-t')
  p.rect(x - 1, top + 7, w + 2, 1, 'kiosk-r')

  // the glazed band: one row of panes, papers and magazines behind the glass
  p.rect(gx, top + 8, gw, 7, 'kiosk-f')

  for (let px = gx + 1; px + 5 < gx + gw; px += 6) {
    p.rect(px, top + 9, 5, 5, 'gl1')
    const color = ['ln1', 'ln3', 'ln4', 'cur-g', 'notice', 'notice'][Math.floor(r() * 6)] ?? 'notice'
    p.rect(px + 1, top + 11, 3, 3, color)

    if (color === 'notice') {
      p.rect(px + 1, top + 12, 3, 1, 'ps')
    }
  }

  p.rect(gx + Math.floor(gw / 2) - 3, top + 10, 6, 4, 'recess-d')
  p.rect(gx - 1, top + 15, gw + 2, 1, 'kiosk-f')

  // blue panels to the ground
  p.rect(gx, top + 16, gw, 5, 'kiosk-b')

  for (let px = gx + 11; px < gx + gw; px += 12) {
    p.rect(px, top + 16, 1, 5, 'kiosk-bs')
  }

  p.rect(gx, base, gw, 1, 'kiosk-bs')
}

function snowCap(p: Pix, x0: number, x1: number, y: number, r: () => number): void {
  for (let x = x0; x <= x1; x++) {
    if (r() > 0.15) {
      p.set(x, y, 'snow')
    }

    if (r() > 0.6) {
      p.set(x, y - 1, 'snow')
    }
  }
}

/** The rocket climber: a frame of painted tube with fins, a porthole cabin and a nose cone. */
function rocket(p: Pix, x: number, base: number, r: () => number): string {
  const top = base - 44
  const rails = colorRect(PAL, 'rk-r', x + 4, top + 6, 1, 38) + colorRect(PAL, 'rk-r', x + 12, top + 6, 1, 38)

  for (let y = top + 6; y < base; y += 6) {
    p.rect(x + 4, y, 9, 1, 'rk-r')

    if (r() < 0.7) {
      p.rect(x + 5 + Math.floor(r() * 3), y - 1, 3, 1, 'snow')
    }
  }

  p.rect(x + 5, top + 14, 7, 6, 'rk-b').rect(x + 7, top + 16, 3, 2, 'snow')
  p.line(x + 4, top + 6, x + 8, top, 'rk-y').line(x + 12, top + 6, x + 8, top, 'rk-y').set(x + 8, top - 1, 'rk-r')
  p.line(x + 4, base - 14, x, base - 1, 'rk-y').line(x + 12, base - 14, x + 16, base - 1, 'rk-y')
  p.rect(x, base, 4, 1, 'rk-y').rect(x + 13, base, 4, 1, 'rk-y')

  return rails
}

/** The mushroom over the sandbox: a red cap with white spots, the box full of snow. */
function mushroom(p: Pix, x: number, base: number): void {
  p.rect(x + 10, base - 24, 2, 22, 'bench')
  const cap = [8, 14, 18, 20, 22]
  cap.forEach((w, i) => p.rect(x + 11 - w / 2, base - 30 + i, w, 1, 'mush-r'))
  p.rect(x + 7, base - 31, 8, 1, 'snow').rect(x + 4, base - 30, 3, 1, 'snow').rect(x + 15, base - 30, 3, 1, 'snow')

  for (const [dx, dy] of [[3, 3], [8, 2], [13, 3], [17, 4], [6, 4]] as const) {
    p.set(x + dx, base - 30 + dy, 'snow')
  }

  p.rect(x, base - 3, 23, 1, 'snow').rect(x, base - 2, 23, 3, 'bench').rect(x + 1, base - 2, 21, 1, 'bench-l')
}

/** An empty swing, hanging still; returns the seat and chains, drawn over the frame. */
function swing(p: Pix, x: number): string {
  p.rect(x + 1, -46, 2, 40, 'swing').rect(x + 25, -46, 2, 40, 'swing').rect(x, -47, 28, 2, 'swing').rect(x, -48, 28, 1, 'snow')

  return new Pix().rect(x + 8, -45, 1, 28, 'rack').rect(x + 18, -45, 1, 28, 'rack').rect(x + 6, -17, 14, 2, 'seat').rect(x + 6, -18, 14, 1, 'snow').svg(PAL)
}

/**
 * The middle of the yard, pinned to the center: the Zaporozhets and a car buried in snow.
 * Hidden in narrower windows, where the message box covers this spot and the two side
 * groups would crowd it.
 */
function middleYard(): string {
  const p = new Pix()
  park(p, { shape: 'zaporozhets', x: 10, base: -7, body: 'k4', shade: 'k4s', facingRight: true, snow: 0.5 }, seeded(19))
  p.sprite(CAR, { S: 'snow', G: 'car-glass', c: 'car', C: 'car-s', w: 'wheel' }, 40, -16)

  return p.svg(PAL)
}

/** A snowman: three snowballs, an enamel bucket for a hat, coal eyes, a carrot, twig arms. */
function snowman(p: Pix, cx: number, base: number): void {
  const ball = (cy: number, r: number) => p.disc(cx, cy, r, 'snow-s').disc(cx - 1, cy - 1, r - 1, 'snow')
  ball(base - 3, 3)
  ball(base - 8, 2)
  ball(base - 12, 2)
  p.line(cx - 2, base - 9, cx - 5, base - 12, 'twig').line(cx + 2, base - 9, cx + 5, base - 11, 'twig')
  p.set(cx - 1, base - 13, 'crow').set(cx + 1, base - 13, 'crow').rect(cx, base - 12, 2, 1, 'carrot').set(cx, base - 8, 'crow')
  p.rect(cx - 1, base - 17, 3, 1, 'pail').rect(cx - 2, base - 16, 5, 1, 'pail').rect(cx - 2, base - 15, 5, 1, 'pail-d')
}

/** The yard's New Year fir: three snowy tiers, glass baubles, a red star on top. */
function yolka(p: Pix, cx: number, base: number, r: () => number): void {
  const tiers = [
    [base - 26, 7, 4],
    [base - 20, 8, 6],
    [base - 13, 9, 7],
  ] as const

  for (const [top, rows, widest] of tiers) {
    for (let i = 0; i < rows; i++) {
      const half = Math.max(1, Math.round(((i + 1) / rows) * widest))
      p.rect(cx - half, top + i, half * 2 + 1, 1, 'fir').set(cx + half, top + i, 'fir-d')

      if (i === rows - 1) {
        p.set(cx - half, top + i, 'snow').set(cx + half - 1, top + i, 'snow')
      }
    }

    p.set(cx, top, 'snow')
  }

  p.rect(cx - 1, base - 4, 3, 5, 'bench')
  p.set(cx, base - 29, 'star').rect(cx - 1, base - 28, 3, 1, 'star').set(cx, base - 27, 'star')

  for (let i = 0; i < 14; i++) {
    const tier = tiers[i % 3] ?? tiers[0]
    const row = 2 + Math.floor(r() * (tier[1] - 2))
    const half = Math.round(((row + 1) / tier[1]) * tier[2]) - 1
    p.set(cx - half + Math.floor(r() * (half * 2 + 1)), tier[0] + row, ['g1', 'g2', 'g3', 'g4'][i % 4] ?? 'g1')
  }
}

function rightFront(): string {
  const r = seeded(23)
  const p = new Pix()
  shrubs(p, -126, -60, r)
  // the bench by the tower, with its cat, and a babushka on it by day
  p.sprite(BENCH, { L: 'bench-l', b: 'bench', g: 'bench-leg' }, -46, -13)
  p.sprite(CAT, { c: 'cat', d: 'cat-d', e: 'cat-e' }, -34, -13)
  const babushka = new Pix().sprite(BABUSHKA, { s: 'scarf', f: 'face', c: 'coat' }, -42, -19).svg(PAL)
  park(p, { shape: 'zhiguli', x: -146, base: -7, body: 'k1', shade: 'k1s', snow: 0.85 }, r)
  park(p, { shape: 'volga', x: -84, base: -7, body: 'k5', shade: 'k5s', facingRight: true, snow: 0.3 }, r)
  yolka(p, -19, -7, seeded(31))

  return p.svg(PAL) + `<g class="dy">${babushka}</g>`
}

// ---------- style ----------

const LAYOUT =
  'path{fill:none;stroke:currentColor;stroke-width:1}rect[class*=q]{fill:currentColor}.k{width:24px;height:20px}' +
  '.s-k{transform:scale(3)}' +
  '@media (max-width:1499px){.s-l{transform:translateX(-32px)}.s-r{transform:translateX(32px)}}' +
  '@media (max-width:1099px){.s-k{transform:scale(2)}}' +
  '@media (max-width:599px){.s-l{transform:translateX(-84px)}.s-r{transform:translateX(84px)}}' +
  '@media (min-width:2100px){.s-k{transform:scale(4)}}' +
  '@media (min-width:2900px){.s-k{transform:scale(5)}}' +
  '.mid{display:none}@media (min-width:1400px){.mid{display:inline}}' +
  '.nt{display:none}' +
  '@media (prefers-color-scheme: dark){.nt{display:inline}.dy{display:none}}'

const MOTION =
  SNOW_MOTION +
  `.ca{animation:t-ca ${CROW_CYCLE}s steps(1) ${loops(CROW_CYCLE)}}@keyframes t-ca{0%{opacity:1}${GLANCE_AT}%{opacity:0}}` +
  `.cb{opacity:0;animation:t-cb ${CROW_CYCLE}s steps(1) ${loops(CROW_CYCLE)}}@keyframes t-cb{0%{opacity:0}${GLANCE_AT}%{opacity:1}}` +
  `.hp{animation:t-hp ${CROW_CYCLE}s steps(1) ${loops(CROW_CYCLE)}}@keyframes t-hp{0%{transform:none}31%{transform:translateY(-2px)}32%{transform:none}}` +
  TRAVEL.l.css +
  TRAVEL.r.css +
  '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'

// ---------- the whole ----------

const pin = (x: string, y: string, body: string) => `<svg x="${x}" y="${y}" width="1" height="1" overflow="visible">${body}</svg>`
const scaled = (body: string, side = '') => `<g class="s-k">${side === '' ? body : `<g class="${side}">${body}</g>`}</g>`

// The body is built first, so every animation offset it uses is registered before the
// stylesheet lists them.
const BODY: string =
  `<rect class="${cls('sky0')}" width="100%" height="100%"/>` +
  pin('0', '100%', scaled(sky())) +
  pin('50%', '100%', scaled(town())) +
  pin('100%', '100%', scaled(`<g opacity=".8">${chimneys()}</g>`, 's-r')) +
  // each half of the wires is clipped at the middle, where the two meet at one height
  `<svg width="50%" height="100%">${pin('0', '0', scaled(wires('l') + crows('l') + TRAVEL.l.markup, 's-l'))}</svg>` +
  `<svg x="50%" width="50%" height="100%">${pin('100%', '0', scaled(wires('r') + crows('r') + TRAVEL.r.markup, 's-r'))}</svg>` +
  pin('0', '0', scaled(SNOW_BACK_LEFT)) +
  pin('100%', '0', scaled(SNOW_BACK_RIGHT)) +
  pin('0', '100%', scaled(panelBlock(), 's-l')) +
  pin('100%', '100%', scaled(brickTower(), 's-r')) +
  pin('0', '100%', scaled(ground())) +
  // the podyezd lights, over the doors and the ground but behind everything in the yard
  pin('0', '100%', scaled(`<g class="nt">${porchLight(84, -33)}</g>`, 's-l')) +
  pin('100%', '100%', scaled(`<g class="nt">${porchLight(-62, -34)}</g>`, 's-r')) +
  pin('0', '100%', scaled(leftFront(), 's-l')) +
  pin('100%', '100%', scaled(rightFront(), 's-r')) +
  pin('50%', '100%', scaled(`<g class="mid">${middleYard()}</g>`)) +
  pin('0', '0', scaled(SNOW_LEFT)) +
  pin('100%', '0', scaled(SNOW_RIGHT))

export const SCENE: string =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" shape-rendering="crispEdges">' +
  `<style>${PAL.css()}${LAYOUT}${MOTION}${offsetCss()}</style>` +
  `<defs>${SKY_DEFS}${TOWN_DEFS}${BLOCK_DEFS}${SNOW_DEFS}</defs>` +
  BODY +
  '</svg>'

export const SCENE_ALT =
  'A snowy courtyard between two Soviet apartment blocks: a gray panel block with patched seams, cluttered balconies and a yellow gas pipe on the left, a white-brick tower with blue mosaic loggias and a corner shop on the right. Wires with crows cross the gap, a heating-plant chimney steams in the distance, and a birch, a sodium lamp and an empty bench stand in the yard.'
