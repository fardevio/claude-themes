// A tiny pixel-art toolkit that writes SVG.
//
// Colors are CSS classes with a day and a night value, so one SVG serves both modes.
// A Pix is a sparse grid of colored pixels. It writes each color as one stroked path of
// horizontal runs, one art pixel tall, which keeps the markup small. Art pixels are
// whole user units, so the scene scales them by whole numbers and every pixel stays square.

export type Paint = readonly [day: string, night: string]

export class Palette {
  readonly #codes = new Map<string, string>()
  readonly #entries: readonly (readonly [string, Paint])[]

  constructor(paints: Record<string, Paint>) {
    this.#entries = Object.entries(paints)
    // `q` is a prefix no other class in the scene uses, so a color never picks up an animation
    this.#entries.forEach(([name], i) => this.#codes.set(name, `q${i.toString(36)}`))
  }

  cls(name: string): string {
    const code = this.#codes.get(name)

    if (code === undefined) {
      throw new Error(`kvartal scene: no color named "${name}"`)
    }

    return code
  }

  /**
   * Day rules, then the night rules that differ, under the dark-mode query. A class sets
   * `color`, and the scene's stylesheet paints runs and rects with `currentColor`.
   */
  css(): string {
    const rule = (name: string, color: string) => `.${this.cls(name)}{color:${color}}`
    const day = this.#entries.map(([name, [color]]) => rule(name, color)).join('')
    const night = this.#entries
      .filter(([, [d, n]]) => d !== n)
      .map(([name, [, color]]) => rule(name, color))
      .join('')

    return `${day}@media (prefers-color-scheme: dark){${night}}`
  }
}

/** A deterministic random source, so the scene is the same on every load. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0

  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Picks from weighted choices with a random number in [0, 1). */
export function pick<T>(r: number, choices: readonly (readonly [T, number])[]): T {
  const total = choices.reduce((sum, [, w]) => sum + w, 0)
  let at = r * total

  for (const [value, weight] of choices) {
    at -= weight

    if (at < 0) {
      return value
    }
  }

  const last = choices[choices.length - 1]

  if (last === undefined) {
    throw new Error('kvartal scene: pick() needs at least one choice')
  }

  return last[0]
}

const SPAN = 1 << 13
const HALF = SPAN >> 1

export class Pix {
  readonly #cells = new Map<number, string>()

  set(x: number, y: number, color: string): this {
    if (!Number.isInteger(x) || !Number.isInteger(y)) {
      throw new Error(`kvartal scene: pixel at ${x},${y} is off the grid`)
    }

    this.#cells.set((y + HALF) * SPAN + (x + HALF), color)

    return this
  }

  rect(x: number, y: number, w: number, h: number, color: string): this {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        this.set(x + i, y + j, color)
      }
    }

    return this
  }

  /** Bresenham line, one pixel wide. */
  line(x0: number, y0: number, x1: number, y1: number, color: string): this {
    const dx = Math.abs(x1 - x0)
    const dy = -Math.abs(y1 - y0)
    const sx = x0 < x1 ? 1 : -1
    const sy = y0 < y1 ? 1 : -1
    let err = dx + dy
    let x = x0
    let y = y0

    for (;;) {
      this.set(x, y, color)

      if (x === x1 && y === y1) {
        return this
      }

      const e2 = 2 * err

      if (e2 >= dy) {
        err += dy
        x += sx
      }

      if (e2 <= dx) {
        err += dx
        y += sy
      }
    }
  }

  disc(cx: number, cy: number, r: number, color: string): this {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r + r * 0.6) {
          this.set(cx + x, cy + y, color)
        }
      }
    }

    return this
  }

  /**
   * Stamps an ASCII sprite. Each character names a color through the legend; a `.` or
   * a space is clear. `flip` mirrors it left to right.
   */
  sprite(rows: readonly string[], legend: Record<string, string>, x: number, y: number, flip = false): this {
    rows.forEach((row, j) => {
      const width = row.length

      for (let i = 0; i < width; i++) {
        const ch = row[i] ?? '.'

        if (ch === '.' || ch === ' ') {
          continue
        }

        const color = legend[ch]

        if (color === undefined) {
          throw new Error(`kvartal scene: sprite character "${ch}" has no color`)
        }

        this.set(x + (flip ? width - 1 - i : i), y + j, color)
      }
    })

    return this
  }

  get size(): number {
    return this.#cells.size
  }

  /** One `<path>` per color, each a list of one-pixel-tall runs. */
  svg(pal: Palette): string {
    const keys = [...this.#cells.keys()].sort((a, b) => a - b)
    const runs = new Map<string, [number, number, number][]>()
    let i = 0

    while (i < keys.length) {
      const key = keys[i] as number
      const color = this.#cells.get(key) as string
      let n = 1

      while (i + n < keys.length && keys[i + n] === key + n && this.#cells.get(key + n) === color) {
        n++
      }

      const x = (key % SPAN) - HALF
      const y = Math.floor(key / SPAN) - HALF
      const list = runs.get(color) ?? []
      list.push([x, y, n])
      runs.set(color, list)
      i += n
    }

    return [...runs].map(([color, list]) => `<path class="${pal.cls(color)}" d="${runPath(list)}"/>`).join('')
  }
}

/**
 * Runs as one path: an absolute move to the first, then relative moves from the end of
 * each run to the start of the next, which keeps the numbers short. Strokes sit half a
 * pixel down so a one-unit stroke fills its pixel row exactly.
 */
function runPath(list: readonly (readonly [number, number, number])[]): string {
  let d = ''
  let px = 0
  let py = 0

  list.forEach(([x, y, n], i) => {
    d += i === 0 ? `M${x} ${num(y + 0.5)}` : `m${x - px}${y - py < 0 ? '' : ' '}${y - py}`
    d += `h${n}`
    px = x + n
    py = y
  })

  return d
}

/** Shortest decimal form: `0.5` as `.5`, `-0.5` as `-.5`. */
export function num(n: number): string {
  return String(n).replace(/^(-?)0\./, '$1.')
}

/** A tile that repeats from the user-space origin, so cells on its grid line up with it. */
export function pattern(id: string, w: number, h: number, body: string): string {
  return `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${body}</pattern>`
}

export function fillRect(x: number, y: number, w: number, h: number, fill: string, extra = ''): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${fill})"${extra}/>`
}

/** One 24 by 20 cell of a building, sized by the `.k` rule in the scene's stylesheet. */
export function cellRect(x: number, y: number, fill: string): string {
  return `<rect class="k" x="${x}" y="${y}" fill="url(#${fill})"/>`
}

export function colorRect(pal: Palette, color: string, x: number, y: number, w: number, h: number, extra = ''): string {
  return `<rect class="${pal.cls(color)}" x="${x}" y="${y}" width="${w}" height="${h}"${extra}/>`
}
