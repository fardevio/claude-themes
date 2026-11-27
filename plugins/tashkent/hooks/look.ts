import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Sand-brick paper by day, deep indigo by night. The accent is Chorsu's tile blue,
// warning is the gold of a madrasa's finials, danger stays a brick red.
const { theme, problems } = makeColors({
  label: 'Tashkent',
  roles: { accent: '#1f8fbf', danger: '#c0392b', success: '#3f8f4e', warning: '#c98a1a', pro: '#7a5ca8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#efe8dc',
        'surface-1': '#f4eee5',
        'surface-2': '#faf6f0',
        'text-primary': '#1f2a33',
        'text-secondary': '#43505a',
        'text-muted': '#5b6670',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d1428',
        'surface-1': '#121a31',
        'surface-2': '#18213a',
        'surface-3': '#1d2640',
        'text-primary': '#eef1f8',
        'text-secondary': '#c9cfe0',
        'text-muted': '#a6aec4',
      },
    },
  },
})

export const SCENE_NAME = 'tashkent'

export const COLOR_PROBLEMS: readonly string[] = problems

export const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 14, opacity: 0.8 } },
}
