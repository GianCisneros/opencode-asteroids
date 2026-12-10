# AGENTS.md

## What this is

A dependency-free HTML5 Canvas Asteroids clone: `index.html` + `game.js` (single file, ~420 lines) + `favicon.svg`. No package manager, no build step, no tests, no linter, no CI. Do not invent tooling commands — none exist.

## Run

Open `index.html` directly in a browser, or `npx serve .` and visit `http://localhost:3000`. There is no watch mode or dev server to start.

## Structure (all logic lives in `game.js`)

- Loaded as a **classic script** (`<script src="game.js">`, not `module`) with `'use strict'` at the top — no `import`/`export` is possible without changing `index.html` to `type="module"`.
- Flow: input handlers → entity classes (`Bullet`, `Asteroid`, `Ship`, `Particle`) → game state globals (`ship`, `bullets`, `asteroids`, `particles`, `score`, `lives`, `level`, `state`) → `update(dt)` / `draw()` → `loop()` via `requestAnimationFrame`.
- Game state is module-scope globals mutated by functions, not a state object. `initGame()` resets everything; `state` is one of `'playing' | 'dead' | 'gameover'`.
- Toroidal world: every entity position wraps via `wrap(v, max)` against `W`/`H` (800×600, also hardcoded in `index.html`'s canvas tag — keep both in sync if resizing).
- Asteroid tuning lives in the lookup arrays `RADII` / `SPEEDS` / `POINTS` (indexed by size 3→2→1). `split()` spawns two children of `size - 1`.

## Gotchas

- `README.md` is partly stale: it mentions power-ups and unique asteroid types (e.g. shooting star) that do not exist in `game.js`. Trust the code.
- `pressed(code)` consumes the edge-triggered `justPressed` flag — calling it twice for the same key in one frame misses the second press.
- `dt` is capped at 0.05s in `loop()`; physics constants (`THRUST`, `DRAG`, `SPEEDS`, etc.) assume seconds-based deltas.
- All in-game text (HUD, overlays) is Spanish (`NIVEL`, `PUNTAJE`, `ESPACIO PARA REINICIAR`) — keep new strings consistent with that.
- Collision radii are tuned by hand (`ship.radius + a.radius * 0.82`); adjust visually, not arithmetically.
