// A tiny isometric voxel renderer that writes SVG.
//
// The world is made of axis-aligned boxes in voxel units. The viewer looks from +x, +y, +z,
// so each box shows three faces: its top, its front (the +y face, lower left on screen) and
// its side (the +x face, lower right). Boxes are drawn back to front, and each vertical face
// can carry art drawn in that face's own flat coordinates (u across, t down from the top),
// which a matrix skews onto the face. That keeps windows, arches and tile bands cheap: one
// rect or pattern per face instead of one polygon per voxel.

/** Screen units per voxel edge. Even, so every corner lands on a whole unit. */
export const A = 8

export type Shade = 'f' | 's'

/** Every tone a face can take: the box shades, plus a highlight and a deep shade for round shapes. */
export type Tone = 't' | Shade | 'h' | 'd'

/**
 * A round solid turned around the box's vertical center line, drawn as flat-shaded facets
 * instead of boxes. Each profile point is [radius, height above the box bottom, material of the
 * band above it]; the profile must stay convex so the facets never overlap. `rib` strokes the
 * facet edges in that class, for a ribbed or latticed dome.
 */
export type Lathe = {
  n: number
  profile: readonly (readonly [r: number, z: number, c: string])[]
  rib?: string
  /** A window on every facet of the first, upright band, from height z0 to z1, `gap` of each facet's width in from either side. */
  panes?: { c: string; z0: number; z1: number; gap: number }
  /** Small flecks scattered over the visible facets of material `on`: `n` of class `c`, each `size` screen units across, on bands `from` up. */
  specks?: { on: string; seed: number; scatter: readonly { c: string; n: number; size: number; from?: number }[] }
}

export type Box = {
  x: number
  y: number
  z: number
  w: number
  d: number
  h: number
  /** Material key: the renderer asks `classOf` for each face's class. */
  c: string
  /** Palette key for the top face, where it differs. */
  top?: string
  /** Art for a vertical face, in face units: u from 0 to len across, t from 0 to h down. */
  art?: (face: Shade, len: number, h: number) => string
  /** Art for the top face, in top units: u along x from 0 to w, v along y from 0 to d. */
  topArt?: string
  /** Extra classes on every face, such as a night-only or animated group. */
  extra?: string
  /** Draw a round solid filling this box instead of its faces. */
  lathe?: Lathe
}

const fmt = (n: number): string => String(Math.round(n * 100) / 100)

export function project(x: number, y: number, z: number): [number, number] {
  return [(x - y) * A, ((x + y) * A) / 2 - z * A]
}

export type Bounds = { minX: number; maxX: number; minY: number; maxY: number }

/** A closed path through screen points. */
export function polygon(points: readonly [number, number][]): string {
  return `${points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${Math.round(x)} ${Math.round(y)}`).join('')}z`
}

/** The convex hull of screen points, always wound the same way. */
function hull(points: [number, number][]): [number, number][] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: [number, number][]) => {
    const out: [number, number][] = []

    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2] as [number, number], out[out.length - 1] as [number, number], p) <= 0) {
        out.pop()
      }
      out.push(p)
    }
    out.pop()

    return out
  }

  return [...half(sorted), ...half([...sorted].reverse())]
}

/**
 * The shadows groups of boxes cast on the ground (z = 0) for light coming from `toward` the
 * sun: one hull per group, all in one path, so overlapping shadows merge instead of darkening.
 */
export function castShadows(groups: readonly (readonly Box[])[], toward: readonly [number, number, number]): string {
  const [lx, ly, lz] = toward

  return groups
    .map(group => {
      const corners: [number, number][] = []

      const cast = (x: number, y: number, z: number) => corners.push(project(x - (z * lx) / lz, y - (z * ly) / lz, 0))

      for (const b of group) {
        // a round solid casts a round shadow: its profile rings, not its box's corners
        if (b.lathe) {
          const cx = b.x + b.w / 2
          const cy = b.y + b.d / 2

          for (const [r, z] of b.lathe.profile) {
            for (let i = 0; i < 16; i++) {
              cast(cx + r * Math.cos((i * Math.PI) / 8), cy + r * Math.sin((i * Math.PI) / 8), b.z + z)
            }
          }
          continue
        }
        for (const x of [b.x, b.x + b.w]) {
          for (const y of [b.y, b.y + b.d]) {
            for (const z of [b.z, b.z + b.h]) {
              cast(x, y, z)
            }
          }
        }
      }

      return polygon(hull(corners))
    })
    .join('')
}

function screenBounds(b: Box): Bounds {
  return {
    minX: (b.x - b.y - b.d) * A,
    maxX: (b.x + b.w - b.y) * A,
    minY: ((b.x + b.y) * A) / 2 - (b.z + b.h) * A,
    maxY: ((b.x + b.w + b.y + b.d) * A) / 2 - b.z * A,
  }
}

/** The screen rectangle that holds all these boxes. */
export function boundsOf(boxes: readonly Box[]): Bounds {
  const all = boxes.map(screenBounds)

  return {
    minX: Math.min(...all.map(b => b.minX)),
    maxX: Math.max(...all.map(b => b.maxX)),
    minY: Math.min(...all.map(b => b.minY)),
    maxY: Math.max(...all.map(b => b.maxY)),
  }
}

function overlaps(a: Bounds, b: Bounds): boolean {
  return a.minX < b.maxX - 0.01 && b.minX < a.maxX - 0.01 && a.minY < b.maxY - 0.01 && b.minY < a.maxY - 0.01
}

/** Whether `a` lies wholly on the far side of `b` along some axis. */
function farSide(a: Box, b: Box): boolean {
  return a.x + a.w <= b.x || a.y + a.d <= b.y || a.z + a.h <= b.z
}

/** Back to front: a box is drawn after every overlapping box that lies behind it. */
function paintOrder(boxes: readonly Box[]): Box[] {
  const bounds = boxes.map(screenBounds)
  const behind: number[][] = boxes.map(() => [])

  for (let i = 0; i < boxes.length; i++) {
    for (let j = 0; j < boxes.length; j++) {
      const a = boxes[i] as Box
      const b = boxes[j] as Box

      if (i === j || !overlaps(bounds[i] as Bounds, bounds[j] as Bounds)) {
        continue
      }
      if (farSide(a, b) && !farSide(b, a)) {
        ;(behind[j] as number[]).push(i)
      }
    }
  }

  const out: Box[] = []
  const seen = new Uint8Array(boxes.length)
  const visit = (k: number) => {
    if (seen[k] === 1) {
      return
    }
    seen[k] = 1
    for (const b of behind[k] as number[]) {
      visit(b)
    }
    out.push(boxes[k] as Box)
  }

  boxes.forEach((_, k) => visit(k))

  return out
}

/** A whole screen unit: rounding moves an edge by at most half a unit and saves the decimals. */
const unit = (n: number): number => Math.round(n)

/** A face as a short path: rounded corners first, then relative steps between them. */
function quad(points: [number, number][]): string {
  const [first, ...rest] = points.map(([x, y]) => [unit(x), unit(y)]) as [[number, number], ...[number, number][]]
  let [px, py] = first
  const steps = rest.map(([x, y]) => {
    const step = `${x - px} ${y - py}`

    px = x
    py = y

    return step
  })

  return `M${first[0]} ${first[1]}l${steps.join(' ')}z`
}

/** The screen rectangle of a face, for deciding which faces may share a path. */
function areaOf(points: [number, number][]): Bounds {
  return {
    minX: Math.min(...points.map(p => p[0])),
    maxX: Math.max(...points.map(p => p[0])),
    minY: Math.min(...points.map(p => p[1])),
    maxY: Math.max(...points.map(p => p[1])),
  }
}

type Item = { cls: string; d: string; raw: string; areas: Bounds[] }

/**
 * Collects faces in paint order and packs them into as few paths as it can. A face joins an
 * earlier path of its class when nothing drawn after that path overlaps it on screen, so moving
 * it earlier changes nothing you can see. Face art stays an item of its own, after its face.
 * The search looks back a bounded number of items, which keeps big scenes fast. A class
 * starting with `#` is a pattern: the path is filled with `url(#…)` and gets the class `w`.
 */
class Canvas {
  private items: Item[] = []

  face(cls: string, d: string, area: Bounds) {
    for (let i = this.items.length - 1; i >= Math.max(0, this.items.length - 120); i--) {
      const item = this.items[i] as Item

      if (item.cls === cls) {
        item.d += d
        item.areas.push(area)
        return
      }
      if (item.areas.some(other => overlaps(other, area))) {
        break
      }
    }
    this.items.push({ cls, d, raw: '', areas: [area] })
  }

  raw(markup: string, area: Bounds) {
    this.items.push({ cls: '', d: '', raw: markup, areas: [area] })
  }

  done(): string {
    return this.items
      .map(item => {
        if (item.raw !== '') {
          return item.raw
        }

        return item.cls.startsWith('#') ? `<path class="w" fill="url(${item.cls})" d="${item.d}"/>` : `<path class="${item.cls}" d="${item.d}"/>`
      })
      .join('')
  }
}

export type Rendered = { svg: string; bounds: Bounds }

/** The CSS class for a material's shade: `t` top, `f` front, `s` side. */
export type ClassOf = (material: string, shade: Tone) => string

type Covered = { top: boolean; front: boolean; side: boolean }

/** Which faces of each box a touching neighbor hides completely. */
function coveredFaces(boxes: readonly Box[]): Covered[] {
  return boxes.map(b => {
    const x1 = b.x + b.w
    const y1 = b.y + b.d
    const z1 = b.z + b.h
    const spansX = (o: Box) => o.x <= b.x && o.x + o.w >= x1
    const spansY = (o: Box) => o.y <= b.y && o.y + o.d >= y1
    const spansZ = (o: Box) => o.z <= b.z && o.z + o.h >= z1

    return {
      // a round solid does not fill its box, so it hides nothing
      top: boxes.some(o => o !== b && !o.lathe && o.z === z1 && spansX(o) && spansY(o)),
      front: boxes.some(o => o !== b && !o.lathe && o.y === y1 && spansX(o) && spansZ(o)),
      side: boxes.some(o => o !== b && !o.lathe && o.x === x1 && spansY(o) && spansZ(o)),
    }
  })
}

export function render(boxes: readonly Box[], classOf: ClassOf): Rendered {
  const canvas = new Canvas()
  const all = boxes.map(screenBounds)
  const bounds: Bounds = {
    minX: Math.min(...all.map(b => b.minX)),
    maxX: Math.max(...all.map(b => b.maxX)),
    minY: Math.min(...all.map(b => b.minY)),
    maxY: Math.max(...all.map(b => b.maxY)),
  }

  const faces = coveredFaces(boxes)
  const covered = new Map(boxes.map((b, i) => [b, faces[i] as Covered]))

  for (const b of paintOrder(boxes)) {
    const x1 = b.x + b.w
    const y1 = b.y + b.d
    const z1 = b.z + b.h
    const hidden = covered.get(b) as Covered
    const extra = b.extra === undefined ? '' : ` ${b.extra}`
    const top = [project(b.x, b.y, z1), project(x1, b.y, z1), project(x1, y1, z1), project(b.x, y1, z1)]

    if (b.lathe) {
      canvas.raw(latheSvg(b, b.lathe, classOf), screenBounds(b))
      continue
    }
    const front = [project(b.x, y1, z1), project(x1, y1, z1), project(x1, y1, b.z), project(b.x, y1, b.z)]
    const side = [project(x1, y1, z1), project(x1, b.y, z1), project(x1, b.y, b.z), project(x1, y1, b.z)]

    if (!hidden.top) {
      canvas.face(`${classOf(b.top ?? b.c, 't')}${extra}`, quad(top), areaOf(top))
    }
    if (!hidden.top && b.topArt !== undefined) {
      const [ox, oy] = top[0] as [number, number]

      canvas.raw(`<g transform="matrix(${A} ${A / 2} ${-A} ${A / 2} ${unit(ox)} ${unit(oy)})">${b.topArt}</g>`, areaOf(top))
    }

    if (!hidden.front) {
      canvas.face(`${classOf(b.c, 'f')}${extra}`, quad(front), areaOf(front))
    }
    if (!hidden.front && b.art !== undefined) {
      const [ox, oy] = front[0] as [number, number]

      canvas.raw(`<g transform="matrix(${A} ${A / 2} 0 ${A} ${unit(ox)} ${unit(oy)})">${b.art('f', b.w, b.h)}</g>`, areaOf(front))
    }

    if (!hidden.side) {
      canvas.face(`${classOf(b.c, 's')}${extra}`, quad(side), areaOf(side))
    }
    if (!hidden.side && b.art !== undefined) {
      const [ox, oy] = side[0] as [number, number]

      canvas.raw(`<g transform="matrix(${A} ${-A / 2} 0 ${A} ${unit(ox)} ${unit(oy)})">${b.art('s', b.d, b.h)}</g>`, areaOf(side))
    }
  }

  return { svg: canvas.done(), bounds }
}

/** Light for round solids, matching the box shades: tops brightest, +x sides lit, +y fronts in shade. */
const LIGHT = (() => {
  const v = [0.35, -0.35, 1]
  const n = Math.hypot(...v)

  return v.map(c => c / n) as [number, number, number]
})()

function toneOf(normal: [number, number, number]): Tone {
  const lit = normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]

  return lit > 0.97 ? 'h' : lit > 0.7 ? 't' : lit > 0.33 ? 's' : lit > 0 ? 'f' : 'd'
}

/**
 * The visible facets of a round solid, one path per tone. The solid is convex, so facets never
 * overlap and those of one tone can share a path, which also hides the seams between them.
 */
function latheSvg(b: Box, lathe: Lathe, classOf: ClassOf): string {
  const cx = b.x + b.w / 2
  const cy = b.y + b.d / 2
  const paths = new Map<string, string>()
  const panes = new Map<string, string>()
  const at = (r: number, angle: number, z: number) => project(cx + r * Math.cos(angle), cy + r * Math.sin(angle), b.z + z)
  const add = (into: Map<string, string>, cls: string, points: [number, number][]) => {
    const kept = points.filter((p, i) => i === 0 || unit(p[0]) !== unit((points[i - 1] as [number, number])[0]) || unit(p[1]) !== unit((points[i - 1] as [number, number])[1]))

    into.set(cls, (into.get(cls) ?? '') + quad(kept))
  }
  const step = (2 * Math.PI) / lathe.n
  const bands = lathe.profile.length - 1
  // seen[k][i]: whether facet i of band k faces the viewer, who looks from +x, +y, +z
  const seen: boolean[][] = []

  for (let k = 0; k < bands; k++) {
    const [r0, z0, c] = lathe.profile[k] as readonly [number, number, string]
    const [r1, z1] = lathe.profile[k + 1] as readonly [number, number, string]
    const len = Math.hypot(r1 - r0, z1 - z0)
    const nr = (z1 - z0) / len
    const nz = -(r1 - r0) / len

    seen.push([])
    for (let i = 0; i < lathe.n; i++) {
      const a0 = i * step
      const a1 = a0 + step
      const mid = a0 + step / 2
      const normal: [number, number, number] = [nr * Math.cos(mid), nr * Math.sin(mid), nz]
      const visible = normal[0] + normal[1] + normal[2] > 0.02

      ;(seen[k] as boolean[]).push(visible)
      if (!visible) {
        continue
      }
      const tone = toneOf(normal)

      add(paths, classOf(c, tone), [at(r0, a0, z0), at(r0, a1, z0), at(r1, a1, z1), at(r1, a0, z1)])
      if (k === 0 && lathe.panes !== undefined) {
        const { c: pc, z0: p0, z1: p1, gap } = lathe.panes
        const g0 = a0 + step * gap
        const g1 = a1 - step * gap

        add(panes, classOf(pc, tone), [at(r0, g0, p1), at(r0, g1, p1), at(r0, g1, p0), at(r0, g0, p0)])
      }
    }
  }

  // flecks over the visible facets of one material, shaded like the facet under each
  if (lathe.specks !== undefined) {
    const { on, seed, scatter } = lathe.specks
    const rand = seeded(seed)
    const facets: { k: number; i: number }[] = []

    seen.forEach((row, k) => row.forEach((visible, i) => visible && (lathe.profile[k] as readonly [number, number, string])[2] === on && facets.push({ k, i })))
    for (const { c, n, size, from = 0 } of scatter) {
      const pool = facets.filter(f => f.k >= from)

      for (let j = 0; j < n && pool.length > 0; j++) {
        const { k, i } = pool[Math.floor(rand() * pool.length)] as { k: number; i: number }
        const [r0, z0] = lathe.profile[k] as readonly [number, number, string]
        const [r1, z1] = lathe.profile[k + 1] as readonly [number, number, string]
        const f = 0.15 + rand() * 0.7
        const angle = (i + 0.15 + rand() * 0.7) * step
        const [x, y] = at(r0 + (r1 - r0) * f, angle, z0 + (z1 - z0) * f)
        const len = Math.hypot(r1 - r0, z1 - z0)
        const nr = (z1 - z0) / len
        const tone = toneOf([nr * Math.cos(angle), nr * Math.sin(angle), -(r1 - r0) / len])
        const h = size / 2

        add(panes, classOf(c, tone), [[x - h, y], [x, y - h / 2], [x + h, y], [x, y + h / 2]])
      }
    }
  }

  // a flat top where the profile ends wide, as on a drum or a lantern
  const [rTop, zTop, cTop] = lathe.profile[bands] as readonly [number, number, string]

  if (rTop > 0.01) {
    add(paths, classOf(cTop, toneOf([0, 0, 1])), Array.from({ length: lathe.n }, (_, i) => at(rTop, i * step, zTop)))
  }

  const out = [...paths, ...panes].map(([cls, d]) => `<path class="${cls}" d="${d}"/>`).join('')

  return lathe.rib === undefined ? out : `${out}<path class="${lathe.rib}" d="${ribLines(lathe, seen, at, step)}"/>`
}

/** A run of screen points as one line: the first point, then relative steps. */
function polyline(points: [number, number][]): string {
  return points.length < 2 ? '' : quad(points).slice(0, -1)
}

/**
 * The ribs of a round solid as continuous lines: one up each meridian and one around each ring,
 * along the facets that face the viewer.
 */
function ribLines(lathe: Lathe, seen: boolean[][], at: (r: number, angle: number, z: number) => [number, number], step: number): string {
  const point = (k: number, i: number) => {
    const [r, z] = lathe.profile[k] as readonly [number, number, string]

    return at(r, i * step, z)
  }
  let d = ''

  for (let i = 0; i < lathe.n; i++) {
    let run: [number, number][] = []

    for (let k = 0; k <= seen.length; k++) {
      if (k < seen.length && (seen[k] as boolean[])[i]) {
        run.push(point(k, i))
      } else {
        if (run.length > 0) {
          run.push(point(k, i))
        }
        d += polyline(run)
        run = []
      }
    }
  }
  for (let k = 0; k < seen.length; k++) {
    const row = seen[k] as boolean[]
    const start = row.indexOf(false)
    let run: [number, number][] = []

    for (let j = 1; j <= lathe.n; j++) {
      const i = (start + j) % lathe.n

      if (row[i]) {
        if (run.length === 0) {
          run.push(point(k, i))
        }
        run.push(point(k, i + 1))
      } else {
        d += polyline(run)
        run = []
      }
    }
    d += polyline(run)
  }

  return d
}

/** A box sized to hold a round solid centered at (cx, cy) with its base at z. */
export function turned(cx: number, cy: number, z: number, lathe: Lathe): Box {
  const r = Math.max(...lathe.profile.map(p => p[0]))
  const h = Math.max(...lathe.profile.map(p => p[1]))

  return { x: cx - r, y: cy - r, z, w: 2 * r, d: 2 * r, h, c: (lathe.profile[0] as readonly [number, number, string])[2], lathe }
}

/** A dome profile: `rings` bands from radius r at the base up to a point `h` above it. */
export function domeProfile(r: number, h: number, rings: number, c: (band: number) => string, base: number = 0): [number, number, string][] {
  return Array.from({ length: rings + 1 }, (_, k) => {
    const angle = (k / rings) * (Math.PI / 2)

    return [k === rings ? 0 : r * Math.cos(angle), base + h * Math.sin(angle), c(k)] as [number, number, string]
  })
}

// ---------- shapes built from boxes ----------

/** The cells of a ring of radius r around (cx, cy), one voxel thick, with each cell's angle. */
export function ring(cx: number, cy: number, r: number): { x: number; y: number; angle: number }[] {
  const out: { x: number; y: number; angle: number }[] = []

  for (let j = -Math.ceil(r); j < Math.ceil(r); j++) {
    for (let i = -Math.ceil(r); i < Math.ceil(r); i++) {
      const dist = Math.hypot(i + 0.5, j + 0.5)

      if (dist <= r && dist > r - 1.15) {
        out.push({ x: cx + i, y: cy + j, angle: Math.atan2(j + 0.5, i + 0.5) })
      }
    }
  }

  return out
}

// ---------- face art helpers, in face units ----------

export function rect(cls: string, u: number, t: number, w: number, h: number, extra = ''): string {
  return `<rect class="${cls}${extra}" x="${fmt(u)}" y="${fmt(t)}" width="${fmt(w)}" height="${fmt(h)}"/>`
}

/** A pointed arch stepped in quarter-voxel pixels, from `top` down to `bottom`. */
export function arch(cls: string, u: number, top: number, w: number, bottom: number, extra = ''): string {
  const q = 0.25
  const steps = Math.max(1, Math.round(w / 2 / q))
  const spring = top + steps * q
  let left = `M${fmt(u)} ${fmt(bottom)}V${fmt(spring)}`
  let right = ''

  for (let i = 0; i < steps; i++) {
    left += `H${fmt(u + (i + 1) * q)}V${fmt(spring - (i + 1) * q)}`
    right = `V${fmt(spring - i * q)}H${fmt(u + w - i * q)}` + right
  }

  return `<path class="${cls}${extra}" d="${left}H${fmt(u + w - steps * q)}${right}V${fmt(bottom)}z"/>`
}

/** A small deterministic random, so the scene is the same on every load. */
export function seeded(seed: number): () => number {
  let s = seed

  return () => {
    s = (s * 1103515245 + 12345) % 2147483648

    return s / 2147483648
  }
}
