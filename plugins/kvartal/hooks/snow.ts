// Snow, after the way Anthropic's Snow Pines scene does it: few moving parts, each moving
// smoothly. Every moving element costs the browser a layer the size of its box each frame,
// so the snow falls only in narrow bands at the left and right, beside the chat, where it
// is actually seen, six in all:
//
//   - faint far flakes, behind the buildings, a little wider so they show past the walls
//   - a middle layer of dots and a near layer of squares, in front of everything
//
// Each element carries both motions itself: the fall on `transform`, linear, and a slow
// sideways swing on `translate`, eased. The snow falls for the first minutes of a session,
// then settles, and the scene goes still.

import { PAL } from './palette'
import { pattern, Pix, seeded } from './pixel'

/** How long the snow falls after a session starts, in seconds, before it settles. */
const FALLS_FOR = 240

type Flake = 'dim' | 'dot' | 'square'

type Kind = {
  /** Tile side in art pixels; primes, so the kinds never repeat together. */
  tile: number
  /** Art pixels a second. */
  speed: number
  /** Art pixels it swings to each side. */
  sway: number
  flake: Flake
  count: number
}

const KINDS: readonly Kind[] = [
  { tile: 163, speed: 1.5, sway: 3, flake: 'dim', count: 26 },
  { tile: 179, speed: 3, sway: 5, flake: 'dot', count: 18 },
  { tile: 223, speed: 5, sway: 7, flake: 'square', count: 10 },
]

function tile(kind: Kind, seed: number): Pix {
  const r = seeded(seed)
  const p = new Pix()

  for (let i = 0; i < kind.count; i++) {
    const x = 2 + Math.floor(r() * (kind.tile - 4))
    const y = 2 + Math.floor(r() * (kind.tile - 4))

    if (kind.flake === 'dim') {
      p.set(x, y, 'snow-f')
    } else if (kind.flake === 'dot') {
      p.set(x, y, 'snow-n')
    } else {
      p.rect(x, y, 2, 2, 'snow-n')
    }
  }

  return p
}

export const SNOW_DEFS = KINDS.map((kind, i) => pattern(`t-n${i}`, kind.tile, kind.tile, tile(kind, 101 + i).svg(PAL))).join('')

/** The tallest portrait window at its scale, in art pixels. */
const SNOW_H = 900

/** A near band's width, in art pixels from its edge of the window. */
const BAND_W = 125

/** A far band's width: wider, so the far flakes show past the buildings' inner walls. */
const FAR_W = 175

type Mover = { kind: number; x: number; w: number; swayFor: number; offset: number }

// Each moving band: which kind of flake, where the band lies (in the group pinned to its
// side), how long one full swing takes, and how far into its cycle it starts.
const FAR_LEFT: Mover = { kind: 0, x: -10, w: FAR_W, swayFor: 19, offset: 0.2 }
const FAR_RIGHT: Mover = { kind: 0, x: -FAR_W, w: FAR_W + 10, swayFor: 21, offset: 0.65 }
const LEFT: readonly Mover[] = [
  { kind: 1, x: -10, w: BAND_W, swayFor: 14.5, offset: 0.55 },
  { kind: 2, x: -10, w: BAND_W, swayFor: 11.5, offset: 0.1 },
]
const RIGHT: readonly Mover[] = [
  { kind: 1, x: -BAND_W, w: BAND_W + 10, swayFor: 16, offset: 0.3 },
  { kind: 2, x: -BAND_W, w: BAND_W + 10, swayFor: 12.5, offset: 0.8 },
]

const MOVERS: readonly Mover[] = [FAR_LEFT, FAR_RIGHT, ...LEFT, ...RIGHT]

function mover(m: Mover): string {
  const kind = KINDS[m.kind] as Kind
  const i = MOVERS.indexOf(m)

  return `<rect class="m${i}" x="${m.x}" y="-${kind.tile}" width="${m.w}" height="${SNOW_H + kind.tile}" fill="url(#t-n${m.kind})"/>`
}

/** The far bands, for groups pinned to the left and right edges, behind the buildings. */
export const SNOW_BACK_LEFT = mover(FAR_LEFT)
export const SNOW_BACK_RIGHT = mover(FAR_RIGHT)

/** The left band, for a group pinned to the left edge, drawn in front of everything. */
export const SNOW_LEFT = LEFT.map(mover).join('')

/** The right band, for a group pinned to the right edge. */
export const SNOW_RIGHT = RIGHT.map(mover).join('')

/**
 * The fall runs a whole tile per loop, so a loop's end looks like its start, and the
 * swing returns to centre at the end of each cycle: both stop after FALLS_FOR without
 * a jump.
 */
export const SNOW_MOTION =
  MOVERS.map((m, i) => {
    const kind = KINDS[m.kind] as Kind
    const loop = Math.round((kind.tile / kind.speed) * 100) / 100
    const loops = Math.max(1, Math.round(FALLS_FOR / loop))
    const swings = Math.max(1, Math.round(FALLS_FOR / m.swayFor))

    return (
      `.m${i}{animation:t-fall${m.kind} ${loop}s linear -${(loop * m.offset).toFixed(1)}s ${loops},` +
      `t-sway${m.kind} ${m.swayFor}s ease-in-out -${(m.swayFor * m.offset).toFixed(1)}s ${swings}}`
    )
  }).join('') +
  KINDS.map(
    (kind, k) =>
      `@keyframes t-fall${k}{to{transform:translateY(${kind.tile}px)}}` +
      `@keyframes t-sway${k}{25%{translate:${kind.sway}px 0}75%{translate:-${kind.sway}px 0}}`,
  ).join('')
