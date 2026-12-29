# PEBBLESTORM CURLING: 8 Ends, 128 Stones, 24 Tactical Puzzles, 6 Ice Conditions

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/jhonkarl436-max/pebblestorm-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/jhonkarl436-max/pebblestorm-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/reward)

## Overview

Pebblestorm Curling is a deep, strategic curling simulation introducing the **Living-Ice Hook** engine. Unlike static sheets, Pebblestorm ice dynamically evolves: every stone thrown cuts microscopic grooves into the pebbled surface, while sweeping friction lanes modify curl trajectory and deceleration in real time. Master 8 regulation ends, deploy 128 stones across matches, solve 24 intricate tactical puzzles, and adapt to 6 distinct ice conditions ranging from frosty dry sheet to humid pond ice.

## Depth & Features

- **Living Ice Physics:** Micro-grooves and swept friction lanes dynamically alter sheet friction and curl trajectory.
- **8 Full Ends:** Authentic regulation curling structure with hammer advantage strategy and scoring logic.
- **128 Stones Simulation:** Full match depth tracking stone placement, guards, hits, and draws.
- **24 Tactical Puzzles:** Handcrafted board states testing takeout precision, raise shots, and promotion takeouts.
- **6 Ice Conditions:** Variable pebble heights, temperatures, and humidity profiles affecting frost and curl magnitude.
- **Precision Aiming & Sweep Control:** Fine-tune release angle, weight/velocity, and active sweeping corridors.

## Controls

- **Mouse / Touch:**
  - Drag to set stone release angle and power/weight.
  - Click/tap and hold during stone travel to sweep ice and extend distance/reduce curl.
- **Keyboard / UI:**
  - Arrow keys or UI buttons for fine adjustment of aim and weight.
  - Spacebar or button prompt to confirm shot and execute sweeping.

## How to Play

1. **Aiming:** Select your delivery line and curl direction based on the ice condition and existing stone positions.
2. **Weight:** Adjust the power meter to deliver the stone precisely to the target house or guard zone.
3. **Sweeping:** Actively sweep ahead of the moving stone to clean debris, heat the pebble surface, reduce friction, and straighten the trajectory.
4. **Scoring:** After 8 ends, the team with the highest total score wins. Scored by counting stones in the house closest to the button compared to the opponent's best stone.

## Game Modes

- **Classic Match:** Play a full 8-end match against AI or local opponent.
- **Tactical Puzzles:** Solve 24 challenging scenario puzzles requiring specific shot execution under pressure.
- **Free Practice / Sandbox:** Test different ice conditions and shot techniques without match pressure.

## Structure of Source Files

- `game/index.html`: Main game container and HTML structure.
- `game/src/main.js`: Core game loop, state management, and screen flow.
- `game/src/world.js`: Physics engine, stone collisions, sheet boundaries, and living-ice micro-groove simulation.
- `game/src/render.js`: Canvas 2D rendering pipeline for sheet markings, stones, sweeping effects, and UI overlays.
- `game/src/input.js`: Mouse, touch, and keyboard event handlers.
- `game/src/shots.js`: Puzzle definitions and shot data management.
- `game/src/config.js`: Game constants, ice condition profiles, and tuning parameters.
- `game/src/random.js`: Seeded pseudo-random number generator for reproducible ice texture and shot outcomes.
