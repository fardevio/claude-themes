import { expect, test } from 'claude-code/testing'

// The backdrop must come through the engine's checks as an Svg on the desktop and mobile apps.
for (const surface of ['desktop', 'mobile'] as const) {
  test(`the ${surface} app gets the city map`, async $ => {
    const ui = await $.ui.mount({
      plugin: 'tashkent',
      surface,
      component: 'Backdrop',
      props: { scene: 'tashkent', plugin: 'tashkent', glass: { blur: 14, opacity: 0.8 } },
    })
    const svg = await ui.find({ type: 'Svg' })

    expect(svg).toBeDefined()
    await ui.unmount()
  })
}
