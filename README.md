# Catan Board Generator

Live at https://boardgenerator.com/. Plain HTML, CSS and JavaScript modules. No build step.

- `js/board.js`: tile counts, ports, generation rules and odds. No DOM.
- `js/art.js`: tile, icon and port artwork.
- `js/life.js`: wind and sheep movement shared by both views.
- `js/water.js`: the 2D sea.
- `js/view2d.js`, `js/view3d.js`: the two board views. 3D loads only when opened.
- `js/app.js`: controls, stats, saving and install.
- `mini-games/shared.js`, `mini-games/players.js`: passing cards, timer, saving and names for both games.
- `mini-games/faces.js`: the player portraits.
- `mini-games/imposter/`, `mini-games/mafia/`: `game.js` holds the rules with no DOM, `app.js` the screens.
- `sw.js`: offline support. Add new files to `FILES` and raise the `CACHE` number.
- `vendor/three.min.js`: three.js 0.188.0, trimmed with esbuild. Build it with `--target=ios15`, or 3D breaks on iPhones older than iOS 16.4.

Run it: `python3 -m http.server` then open http://localhost:8000. Test it: `node --test test/*.test.mjs`.

## Pieces

| | Wood | Brick | Wheat | Sheep | Ore | Desert | Ports |
|---|---|---|---|---|---|---|---|
| 3 to 4 players | 4 | 3 | 4 | 4 | 3 | 1 | four 3:1, one 2:1 of each resource |
| 5 to 6 players | 6 | 5 | 6 | 6 | 5 | 2 | five 3:1, one 2:1 of each resource, second sheep |

The 5 to 6 port positions come from a photo of the assembled frame.
