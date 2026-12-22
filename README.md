# JK NEXUS v1.0

**SOXTA GROUPS · R&D portfolio · AI-assisted local game prototype**

JK NEXUS is an original sci-fi exploration and puzzle game. An outpost has lost its signal, and your mission is to explore its corridors, restore three relays, manage limited energy and reach extraction. It uses a responsive, dark console interface, original text puzzles, and CSS-only artwork.

## Play

Open **index.html** in a modern browser. The entire game is one file containing its markup, styles and JavaScript. No installation, account, server, downloads beyond that file, or internet access is needed. If a phone's file viewer doesn't run local HTML, open it in a browser that supports local webpages or serve the file through a local static server.

Desktop keyboard controls: arrow keys or W/A/S/D. Touch controls: on-screen direction buttons or adjacent map tiles. Solve puzzles by selecting an answer. The restart button starts a fresh mission at any time.

## Mission rules

| Symbol | Meaning |
|---|---|
| S | Docking bay, your starting point |
| A, B, D | Three relay chambers; decode one puzzle in each |
| C | One single-use recharge cell |
| E | Extraction gate |
| . | Corridor |
| # | Wall |
| ● | Your current location |

Start with 16 energy. Each legal move costs one energy, and an incorrect puzzle answer costs two. Bumping into a wall does not cost energy. The recharge cell adds up to 10 energy, capped at 22, so plan its timing. A relay cannot be restored twice. Reach the extraction gate only after all three relays are restored. If energy reaches zero before successful extraction, the mission ends; restart and try a different route.

The exploration log displays recent events and the map marks visited rooms and restored relays. Try planning your route around the recharge cell before solving the puzzles.

## Test and architecture

The game has no runtime dependencies. Node.js is needed only for tests:

```bash
node --test test_entry.js
```

The test harness evaluates the exact inline game entry script using a lightweight DOM model and simulates keyboard, map, directional-control, puzzle, recharge, and reset events. Tests cover a complete winning route, losing by energy depletion, locked extraction, blocked paths and single-use state. This harness validates logic and UI event bindings but does not render a browser layout.

Optional real-browser tests are provided in `test_browser.js`. These require Node.js, Playwright and a functioning Chromium browser. If Playwright and its browser are available, run:

```bash
node --test test_browser.js
```

Set `CHROMIUM_PATH` to a compatible installed Chromium executable if not using Playwright's managed browser. See TEST-RESULTS.txt: the development environment's Chromium binary was missing, so real-browser and mobile emulation tests could not be completed here. Responsive CSS, labeled controls, live status and visible keyboard focus are implemented, but mobile visual appearance, cross-browser behavior and screen-reader usability are not verified.

## Scope

Single-player offline prototype, one fixed map with three puzzles. Progress stays in memory until restart or page reload. No tracking, remote services, user accounts, multiplayer, combat mechanics or external media. Created with AI assistance for SOXTA GROUPS R&D; this is a portfolio project, not a professionally certified or commercial game release.
