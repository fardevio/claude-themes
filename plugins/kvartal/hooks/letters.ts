// A five-pixel-tall Cyrillic alphabet, only the letters the signs need.

import type { Pix } from './pixel'

const GLYPHS: Record<string, readonly string[]> = {
  А: ['.##.', '#..#', '####', '#..#', '#..#'],
  Д: ['.###.', '.#.#.', '.#.#.', '#####', '#...#'],
  Е: ['####', '#...', '###.', '#...', '####'],
  З: ['###.', '...#', '.##.', '...#', '###.'],
  К: ['#..#', '#.#.', '##..', '#.#.', '#..#'],
  О: ['.##.', '#..#', '#..#', '#..#', '.##.'],
  П: ['####', '#..#', '#..#', '#..#', '#..#'],
  Р: ['###.', '#..#', '###.', '#...', '#...'],
  С: ['.###', '#...', '#...', '#...', '.###'],
  Т: ['###', '.#.', '.#.', '.#.', '.#.'],
  У: ['#..#', '#..#', '.###', '...#', '.##.'],
  Ч: ['#..#', '#..#', '.###', '...#', '...#'],
  Ы: ['#...#', '#...#', '###.#', '#.#.#', '###.#'],
  Ь: ['#...', '#...', '###.', '#..#', '###.'],
  Ю: ['#..#.', '#.#.#', '###.#', '#.#.#', '#..#.'],
}

function glyph(ch: string): readonly string[] {
  const found = GLYPHS[ch]

  if (found === undefined) {
    throw new Error(`kvartal scene: no glyph for "${ch}"`)
  }

  return found
}

/** Width of a word in pixels, with a pixel between letters. */
export function wordWidth(text: string): number {
  return [...text].reduce((sum, ch) => sum + (glyph(ch)[0] ?? '').length + 1, -1)
}

export function word(p: Pix, text: string, x: number, y: number, color: string): void {
  let at = x

  for (const ch of text) {
    const rows = glyph(ch)
    p.sprite(rows, { '#': color }, at, y)
    at += (rows[0] ?? '').length + 1
  }
}

// A four-pixel scrawl, for chalk on the plinth.
const SCRAWL: Record<string, readonly string[]> = {
  А: ['.#.', '#.#', '###', '#.#'],
  Б: ['###', '##.', '#.#', '##.'],
  Д: ['.##', '#.#', '#.#', '###'],
  Е: ['###', '##.', '#..', '###'],
  З: ['###', '..#', '.##', '###'],
  Л: ['.##', '#.#', '#.#', '#.#'],
  Р: ['##.', '#.#', '##.', '#..'],
  С: ['.##', '#..', '#..', '.##'],
  Ф: ['.###.', '#.#.#', '.###.', '..#..'],
  Ы: ['#..#', '##.#', '#.##', '##.#'],
  Ь: ['#..', '##.', '#.#', '##.'],
}

/** Writes a word in the four-pixel scrawl, a pixel between letters. */
export function scrawl(p: Pix, text: string, x: number, y: number, color: string): void {
  let at = x

  for (const ch of text) {
    const rows = SCRAWL[ch]

    if (rows === undefined) {
      throw new Error(`kvartal scene: no scrawl glyph for "${ch}"`)
    }

    p.sprite(rows, { '#': color }, at, y)
    at += (rows[0] ?? '').length + 1
  }
}
