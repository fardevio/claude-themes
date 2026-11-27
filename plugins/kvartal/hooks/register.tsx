import type { Register } from 'claude-code'

import { COLOR_PROBLEMS, LOOK, SCENE_NAME } from './look'
import { SCENE, SCENE_ALT } from './scene'

const PLUGIN = 'kvartal'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // The one contrast problem that makes Desktop ignore the whole palette.
    const unpainted = COLOR_PROBLEMS.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    const set = await $.theme.set(LOOK)

    if (!set.isDrawn) {
      $.ui.log(`kvartal: theme not drawn here: ${set.reason}`)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    if (e.props.plugin !== PLUGIN || e.props.scene !== SCENE_NAME) {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt={SCENE_ALT} isInteractive />
  })
}
