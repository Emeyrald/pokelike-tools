# Catch Shiny Hunter

A browser DevTools snippet that automates the reroll loop for shiny catch hunting on [pokelike.xyz](https://pokelike.xyz).

## What it does

Catch nodes in the game display 3 randomly selected Pokémon from the current area, each with a 1-2% chance to roll shiny (2% with the Shiny Charm, 1% without it). Hunting for a shiny at a catch node manually isn't really possible in normal mode — refreshing the page counts the node as having been skipped.

This snippet works around that by nulling `state.savedCatch` between iterations and calling the game's internal `doCatchNode()` function repeatedly until either any shiny appears (default) or a specific species rolls shiny. When found, it clicks the card to catch it.

At 2% per Pokémon × 3 Pokémon per node, expected attempts for any-shiny ≈ 17. For a specific species, the expected count depends on how often that species appears in the node's pool. The script runs the loop at native JS speed, so a successful hunt typically completes in under a second.

## How to use

1. Open pokelike.xyz and navigate a run until you land on a catch node (the catch screen must be the active screen).
2. Open Chrome/Edge DevTools (F12 or Ctrl+Shift+I (Windows) or Cmd+Opt+I (Mac)) and go to the **Sources** panel.
3. Find the **Snippets** tab in the left sidebar (under the `>>` overflow menu if not visible).
4. Click **New snippet**. Name it `catch-shiny-hunter`.
5. Paste the contents of [`catch-shiny-hunter.js`](./catch-shiny-hunter.js) into the snippet editor.
6. Press **Ctrl+Enter** (Cmd+Enter on Mac) or click **Run** to load the helpers into the page.
7. Switch to the **Console** panel and run either:
   - `catchShinyHunt()` to catch any shiny that appears
   - `catchShinyHunt({ species: 'PokemonName' })` to hunt for a specific species
8. Watch the console for progress logs. The script catches the shiny when found.

Snippets persist across browser sessions, so steps 2–5 are one-time setup. After that, the workflow is: land on a catch node, run the snippet, call `catchShinyHunt()` from the console.

## How it works

The full source is in [`catch-shiny-hunter.js`](./catch-shiny-hunter.js). The high-level approach:

- The game exposes `doCatchNode(node)` on `window` and stores the active node on `state.currentNode`. Unlike the starter screen, the catch screen persists its rolled instances to `state.savedCatch` and saves them to storage immediately, so a fresh call alone wouldn't re-roll.
- Each loop iteration sets `state.savedCatch = null` first, forcing `doCatchNode` to take the generation branch instead of restoring the saved instances. A fresh shiny roll happens for each of the 3 displayed Pokémon.
- `window.saveRun` is stubbed out for the duration of the loop to avoid spamming 1000 localStorage writes. The original is restored and called once in a `finally` block so the final state is properly persisted.
- After each render, the script queries `#catch-choices .poke-card` and checks each card's sprite URL for `shiny` — same approach as the starter hunter, since the catch screen reuses the game's shared `renderPokemonCard` helper.
- On a match, `card.click()` triggers the game's own catch handler, which adds the Pokémon to the team.

## Notes

This script was originally packaged as a bookmarklet (like the starter hunter originally was), but bookmarklet execution would intermittently fail with a `ReferenceError` from inside the game's minified code when calling `doCatchNode` in a loop. The same code, pasted directly into the console or run as a DevTools snippet, works reliably. The exact cause wasn't pinned down — something about the execution context bookmarklets create differs from the console/snippet context in a way that affects `doCatchNode`'s call chain. After hitting this, both tools in this repo were standardized on DevTools snippets for consistency and reliability.

If the target species isn't in the catch node's eligible pool (which depends on map index and gen settings), `catchShinyHunt({ species: 'Name' })` will run all 1000 iterations without finding a match. Use the no-argument form for any-shiny hunting if you don't care which Pokémon you get.

## Files

- `catch-shiny-hunter.js` — readable source, paste into a DevTools snippet.