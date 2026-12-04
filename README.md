# VELA DRIFT — Deep-Space Prospecting

[![make.fun](https://make.fun/badge.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An original space exploration game, entered in the [make.fun bounty "Make the best space exploration game"](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Pilot the survey skiff **SS Lumen** between the six worlds of Vela Prime. Survey each
world, mine its ore, dodge the asteroid belt and solar flares, and sell at Waystation
Kestrel. Complete the Atlas (6/6) or bank 600 credits to finish your charter.

## Play

Serve `game/` with any static server (e.g. `node serve.ts`) and open
http://localhost:8080 in a desktop browser. Keyboard + mouse, no network requests.

- **WASD / arrows** — thrust
- **Click** — set course (autopilot)
- **E** (hold near a world) — survey, then mine; **E** at the station — dock, sell, refuel, repair
- **Space** — deep scan (5 fuel), plots a course to the nearest unsurveyed world
- **P** — pause · **M** — sound · **R** — fly again after the run ends

## The game

- A seeded star system: Vela Prime, six original worlds (Cinder, Thale, Kestrel-3, Mire,
  Halcyon, the wreck of the Meridian), Waystation Kestrel, an asteroid belt, drifting
  salvage pods, and a solar-flare cycle.
- HUD with credits, ore hold, fuel, hull, Atlas progress and the current objective;
  a ship's log records every survey, sale, salvage and warning.
- Win states (Atlas complete / 600 credits banked) and loss states (hull lost / stranded).
- All art is drawn in code and all sound is synthesized with WebAudio — no assets,
  no network, no libraries.

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
