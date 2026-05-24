# starter-shiny-hunter

A browser bookmarklet that automates the soft-reset loop for shiny starter hunting on [pokelike.xyz](https://pokelike.xyz).

## What it does

The game offers a 1-2% chance per attempt (2% with the Shiny Charm, 1% without it) that a given starter rolls shiny on the selection screen. Hunting for a shiny manually means clicking "Normal Mode," checking the starters, picking one or reloading the page — over and over.

This bookmarklet automates that loop. You click it once on the starter screen, then enter `shinyHunt('PokemonName')` in the inspector window console, and it calls the game's internal `showStarterSelect()` function repeatedly until the target starter rolls shiny, then clicks the card to select it.

At 2% odds, expected attempts ≈ 50. At 1%, expected attempts ≈ 100. However, as each roll is independent, even with 2% odds, you can run well over 100 attempts before hitting one. The script runs the loop at native JS speed, so a successful hunt typically completes in under a second.

## How to use

1. Add the contents of [`bookmarklet.txt`](./bookmarklet.txt) as a new bookmark in your browser. The URL field should start with `javascript:`. (If your browser strips this prefix on save, re-add it manually by editing the bookmark.)
2. Visit pokelike.xyz, choose either Gen I or Gen II, and click "Normal Mode" to reach the starter selection screen.
3. Click the bookmark. This loads the helper functions into the page.
4. Open the browser console and run `shinyHunt('PokemonName')` — `'Bulbasaur'`, `'Charmander'`, or `'Squirtle'` for Gen I; `'Chikorita'`, `'Cyndaquil'`, or `'Totodile'` for Gen II.
5. Watch the console for progress logs. The script selects the shiny when found.

## How it works

The full source is in [`shiny-hunter.js`](./shiny-hunter.js). The high-level approach:

- The game exposes `showStarterSelect()` on `window`. Each call re-renders the starter screen with a fresh shiny roll, no page reload needed.
- A `for` loop (capped at 1000 iterations as a safety guard) calls this repeatedly.
- After each render, the script queries the DOM for the target starter's card and checks whether its sprite URL contains `/shiny/` — the game uses different PokéAPI sprite paths for shiny variants.
- On a match, `card.click()` triggers the game's own click handler, which selects the starter and starts the run.

The script intentionally clicks the DOM element rather than calling `selectStarter()` directly, so the game's own state-setup logic runs with the exact Pokémon instance the card represents.

## Files

- `shiny-hunter.js` — readable source, what you'd write or edit.
- `bookmarklet.txt` — single-line `javascript:`-prefixed string, ready to paste into a bookmark.