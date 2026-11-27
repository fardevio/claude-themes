import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'

// Concrete-gray paper by day, a sodium-lit night by night. The accent is faded tile
// blue by day and the street lamp's amber at night. Success is stairwell-paint green,
// warning the yellow of the gas pipe, danger brick red.
const { theme, problems } = makeColors({
  label: 'Kvartal',
  roles: { accent: '#4d7590', danger: '#a8473b', success: '#5e7d58', warning: '#9c7622', pro: '#7b6b8e' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e2e3de',
        'surface-1': '#e8e9e4',
        'surface-2': '#eff0eb',
        'text-primary': '#1d2023',
        'text-secondary': '#41464a',
        'text-muted': '#596064',
      },
    },
  },
  dark: {
    roles: { accent: '#d6913f' },
    gray: {
      anchors: {
        'surface-0': '#0f1217',
        'surface-1': '#141820',
        'surface-2': '#1a1f28',
        'surface-3': '#1f2530',
        'text-primary': '#e9e6df',
        'text-secondary': '#c7c3ba',
        'text-muted': '#a39f97',
      },
    },
  },
})

export const COLOR_PROBLEMS: readonly string[] = problems

/**
 * The app redraws a backdrop only when its scene name changes, so the name carries a
 * short hash of the SVG: any edit to the scene redraws it.
 */
function hash(text: string): string {
  let h = 2166136261

  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  }

  return (h >>> 0).toString(36)
}

export const SCENE_NAME = `kvartal-${hash(SCENE)}`

export const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 12, opacity: 0.58 } },
}
