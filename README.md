# claude-themes

Two themes for the Claude Code desktop app. Each one draws a city behind the chat, with colors to match, and follows your system’s light or dark mode.

| Theme | What you see |
| --- | --- |
| [Kvartal](#kvartal) | A snowy Soviet courtyard in pixel art |
| [Tashkent](#tashkent) | Landmarks of Tashkent in voxel art |

## Kvartal

The chat hangs in the yard of a Soviet residential block in the 1980s, between a gray panel block and a white-brick tower. There’s a playground, a Союзпечать kiosk, a Zhiguli, a Zaporozhets and a Volga, crows on the wires and a New Year fir by the bench. By day it’s a flat November afternoon. At night the windows, the street light and the podyezd doors glow orange.

![Kvartal by day](screenshots/kvartal-day.png)

![Kvartal at night](screenshots/kvartal-night.png)

Snow falls for about the first 4 minutes of a session, then the flakes stop where they are. For about the first 15 minutes the crows stay busy: now and then one glances back, hops, or flies to another wire. Then they settle too, and the yard sits still, so the theme stops costing GPU time.

## Tashkent

The chat floats over an isometric voxel map of the city, with poplars along the Ankhor canal and quiet districts of panel blocks, brick blocks and mahalla courtyards. On the left are the State Museum of History, Hotel Uzbekistan, the Tashkent City tower, Chorsu Bazaar and the Minor Mosque. On the right are Amir Timur Square, the Chimes, the TV Tower with a giant kazan of plov from the Plov Center at its foot, the Kukeldash Madrasa and the State Circus. By day it’s a clear autumn afternoon, and at night the windows light up.

![Tashkent by day](screenshots/tashkent-day.png)

![Tashkent at night](screenshots/tashkent-night.png)

Clouds drift over the map for the first 6 to 8 minutes of a session. The TV Tower’s beacon and some hotel windows keep slowly changing for about 15 minutes, and then the map sits still. The two halves of the map are pinned to the window’s edges, so a narrower window gives up the parks under the chat before it hides any landmarks.

## Install

Pick one theme. At the prompt of a Claude Code terminal session:

```
/plugin install kvartal --marketplace fardevio/claude-themes
```

```
/plugin install tashkent --marketplace fardevio/claude-themes
```

Answer `y` to add the marketplace, then pick a scope. User scope applies the theme in every project.

From a shell (use `tashkent` in place of `kvartal` for Tashkent):

```bash
claude plugin install kvartal --marketplace fardevio/claude-themes
```

In the desktop app, where `/plugin` doesn’t run, add the marketplace first:

1. Open Settings, then Plugins, and click Add, then Add marketplace. (Clicking + next to the prompt box, then Plugins, gets you to the same place.)
2. Enter `fardevio/claude-themes`.
3. Find Kvartal or Tashkent in the list and add it.

The plugin search only covers marketplaces you’ve already added, so searching for “kvartal” before step 2 finds nothing.

After installing, start a new session in the desktop app, because the theme applies when a session starts.

A session has one theme, so install one at a time. To switch, disable one and enable the other:

```bash
claude plugin disable kvartal
claude plugin enable tashkent
```

## License

MIT, see [LICENSE](LICENSE). The one exception is `make-colors.js` in each theme’s `hooks` folder, a helper copied unchanged from Claude Code’s plugin-authoring skill, which stays under its own terms.
