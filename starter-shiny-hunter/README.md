# Starter Shiny Hunter

A browser DevTools snippet that automates the soft-reset loop for shiny starter hunting on [pokelike.xyz](https://pokelike.xyz).

## What it does

The game offers a 1-2% chance per attempt (2% with the Shiny Charm, 1% without it) that a given starter rolls shiny on the selection screen. Hunting for a shiny manually means clicking "Normal Mode," checking the starters, picking one or reloading the page — over and over.

This snippet automates that loop. You run it once on the starter screen, then enter `shinyHunt('PokemonName')` in the inspector window console, and it calls the game's internal `showStarterSelect()` function repeatedly until the target starter rolls shiny, then clicks the card to select it.

At 2% odds, expected attempts ≈ 50. At 1%, expected attempts ≈ 100. However, as each roll is independent, even with 2% odds, you can run well over 100 attempts before hitting one. The script runs the loop at native JS speed, so a successful hunt typically completes in under a second.

## How to use

1. Open pokelike.xyz, choose either Gen I or Gen II, and click "Normal Mode" to reach the starter selection screen.
2. Open Chrome/Edge DevTools (F12 or Ctrl+Shift+I (Windows) or Cmd+Opt+I (Mac)) and go to the **Sources** panel.
3. Find the **Snippets** tab in the left sidebar (under the `>>` overflow menu if not visible).
4. Click **New snippet**. Name it `starter-shiny-hunter`.
5. Paste the contents of [`shiny-hunter.js`](./shiny-hunter.js) into the snippet editor.
6. Press **Ctrl+Enter** (Cmd+Enter on Mac) or click **Run** to load the helpers into the page.
7. Switch to the **Console** panel and run `shinyHunt('PokemonName')` — `'Bulbasaur'`, `'Charmander'`, or `'Squirtle'` for Gen I; `'Chikorita'`, `'Cyndaquil'`, or `'Totodile'` for Gen II.
8. Watch the console for progress logs. The script selects the shiny when found.

Snippets persist across browser sessions, so steps 2–5 are one-time setup. After that, the workflow is: land on the starter screen, run the snippet, call `shinyHunt(...)` from the console.

## How it works

The full source is in [`shiny-hunter.js`](./shiny-hunter.js). The high-level approach:

- The game exposes `showStarterSelect()` on `window`. Each call re-renders the starter screen with a fresh shiny roll, no page reload needed.
- A `for` loop (capped at 1000 iterations as a safety guard) calls this repeatedly.
- After each render, the script queries the DOM for the target starter's card and checks whether its sprite URL contains `/shiny/` — the game uses different PokéAPI sprite paths for shiny variants.
- On a match, `card.click()` triggers the game's own click handler, which selects the starter and starts the run.

The script intentionally clicks the DOM element rather than calling `selectStarter()` directly, so the game's own state-setup logic runs with the exact Pokémon instance the card represents.

## Files

- `shiny-hunter.js` — readable source, paste into a DevTools snippet.