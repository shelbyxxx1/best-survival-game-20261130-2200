# TIDEKEEPER

[![Competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200) [![Rank](https://make.fun/badge/best-survival-game-20261130-2200/shelbyxxx1/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200) [![Reward](https://make.fun/badge/best-survival-game-20261130-2200/shelbyxxx1/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

TIDEKEEPER is an original, code-drawn 2D survival adventure on a seeded drowned island. Gather from the pine forest and tide pools, craft warmth and shelter, fend off wolves after dark, and carry a lantern to the broken north-cliff beacon. Once it is lit, survive the final night to see dawn.

## Run

```text
node serve.ts
```

Open `http://localhost:8080` in a browser. The game uses no external assets or network requests; every illustration is rendered on the canvas and sound is synthesized in the browser.

## Controls

- `WASD` / arrow keys: move
- `Shift`: sprint, at a hunger cost
- Mouse click: gather nearby resources or strike a wolf
- `1`: campfire, `2`: shelter, `3`: lantern, `4`: cook fish
- `E`: light, sleep, cook, or repair the beacon
- `Q`: eat, `P`: pause, `M`: mute, `H`: field notes
- `R`: restart after victory or defeat

## Goal

Keep health and hunger above zero, collect enough wood and stone to make a lantern, then reach the lighthouse beacon. Repair it with `E`, and live through the final night. Fires provide warmth and light; shelters heal and let you sleep through a night.
