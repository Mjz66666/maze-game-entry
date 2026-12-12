# Underweir

[![make.fun maze game competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![Competition rank](https://make.fun/badge/best-maze-game-20261212-1200/Mjz66666/maze-game-entry/rank.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![Competition reward](https://make.fun/badge/best-maze-game-20261212-1200/Mjz66666/maze-game-entry/reward.svg)](https://make.fun/c/best-maze-game-20261212-1200)

Dive through three sectors of a submerged aqueduct and reach each golden sluice before your air runs out. Larger sectors have fewer cross-passages and more pressure vents. Vents cost nine seconds of air per crossing, and canisters restore fourteen seconds. Air and tools refill between sectors. Finishing with more air and fewer steps earns a higher score.

Run `node serve.ts` with Node 22 or later and open [localhost:8080](http://localhost:8080) in desktop Chrome. Press Enter or click **Begin dive**. The game runs from local static files. Add `?seed=1` to play a reproducible layout.

| Control | Action |
| --- | --- |
| WASD or arrows | Swim and face a direction |
| Left click on a lit corridor | Follow a charted route |
| E | Cut a thin wall with a passage beyond it. Three charges per sector |
| Q | Extend sonar range for seven seconds. Two pulses per sector |
| P or Esc | Pause or resume |
| R | Restart the run with the same seed |
| M | Toggle sound |
| Enter | Start, continue or retry |

Capture the four deterministic browser views with `node scripts/screenshot.mjs` using Playwright and Chromium. Set `PLAYWRIGHT_MODULE` to the path of an installed Playwright module when it is outside the repository.
