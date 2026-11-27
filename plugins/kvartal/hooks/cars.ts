// Cars parked in the yard, drawn after the cars that filled Soviet yards: the Zhiguli
// (a boxy sedan with chrome sills), the Zaporozhets (a small rear-engined hump-back with
// air intakes like ears on its rear fenders), and the Volga (long and low, a chrome strip
// down its whole side). Shapes only, no badges. Snow lies on whatever faces up.

import { Pix } from './pixel'

// b body, B body shade, t roof color (two-tone), g glass, w tyre, h hub,
// l headlight, r tail light, k chrome, i air intake. All face left.
const SHAPES = {
  zhiguli: [
    '..........bbbbbbbbbbb...........',
    '.........bgggggbbggggbb.........',
    '........bggggggbbgggggbb........',
    '..bbbbbbbbbbbbbbbbbbbbbbbbbbbb..',
    '.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.',
    'lbbbbbbbbBbbbbbbbBbbbbbbbbbbbbbr',
    'kbkkkkkkkkkkkkkkkkkkkkkkkkkkkkbk',
    'kkBBwwwwBBBBBBBBBBBBBBBwwwwBBBkk',
    '....whhw...............whhw.....',
    '....wwww...............wwww.....',
  ],
  zaporozhets: [
    '........bbbbbbbb..........',
    '......bbggggggbggb.bbb....',
    '.....bgggggggbgggbbibb....',
    '...bbbbbbbbbbbbbbbbbbbbb..',
    '..bbbbbbbbbbbbbbbbbbbbbbb.',
    'lbbbbbbbbBbbbbbbbbbbbbbbbr',
    'kbbbbbbbbBbbbbbbbbbbBbBbbk',
    '.kBwwwwBBBBBBBBBBBBwwwwBk.',
    '...whhw............whhw...',
    '...wwww............wwww...',
  ],
  volga: [
    '............bbbbbbbbbbbb............',
    '...........bgggggbbggggggb..........',
    '..........bggggggbbgggggggbb........',
    '...bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.',
    '..bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    'lkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkr',
    'kbbbbbbbbbbbBbbbbbbbbBbbbbbbbbbbbbbk',
    'kkBBBwwwwBBBBBBBBBBBBBBBBBBwwwwBBBkk',
    '.....whhw..................whhw.....',
    '.....wwww..................wwww.....',
  ],
} as const

export type CarShape = keyof typeof SHAPES

export type Car = {
  shape: CarShape
  /** Left end of the car, in art pixels. */
  x: number
  /** Bottom of the tyres. */
  base: number
  body: string
  shade: string
  roof?: string
  facingRight?: boolean
  /** 0 to 1: how much of what faces up carries snow. */
  snow: number
}

export function park(p: Pix, car: Car, r: () => number): void {
  const rows = SHAPES[car.shape]
  const top = car.base - rows.length + 1
  const width = (rows[0] ?? '').length
  const legend = {
    b: car.body,
    B: car.shade,
    t: car.roof ?? car.body,
    g: 'car-glass',
    w: 'wheel',
    h: 'hub',
    l: 'hl',
    r: 'tl',
    k: 'chrome',
    i: 'wheel',
  }

  p.sprite(rows, legend, car.x, top, car.facingRight === true)

  // snow on the topmost pixel of each column, thicker in the middle of a roof or bonnet
  for (let i = 0; i < width; i++) {
    const col = car.facingRight === true ? width - 1 - i : i
    const j = rows.findIndex(row => (row[col] ?? '.') !== '.')

    if (j < 0 || j > 4 || r() > car.snow) {
      continue
    }

    p.set(car.x + i, top + j - 1, 'snow')

    if (r() < car.snow * 0.5) {
      p.set(car.x + i, top + j - 2, 'snow')
    }
  }
}
