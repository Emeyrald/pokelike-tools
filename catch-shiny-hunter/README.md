# Catch Shiny Hunter

A browser bookmarklet that automates the reroll loop for shiny catch hunting on [pokelike.xyz](https://pokelike.xyz).

## What it does

Catch nodes in the game display 3 randomly selected Pokémon from the current area, each with a 1-2% chance to roll shiny (2% with the Shiny Charm, 1% without it). Hunting for a shiny at a catch node manually isn't really possible in normal mode — refreshing the page counts the node as having been skipped.

This bookmarklet works around that by nulling `state.savedCatch` between iterations and calling the game's internal `doCatchNode()` function repeatedly until either any shiny appears (default) or a specific species rolls shiny. When found, it clicks the card to catch it.

At 2% per Pokémon × 3 Pokémon per node, expected attempts for any-shiny ≈ 17. For a specific species, the expected count depends on how often that species appears in the node's pool. The script runs the loop at native JS speed, so a successful hunt typically completes in under a second.

## How to use

1. Add the contents of [`bookmarklet.txt`](./bookmarklet.txt) as a new bookmark in your browser. The URL field should start with `javascript:`. (If your browser strips this prefix on save, re-add it manually by editing the bookmark.)
2. Visit pokelike.xyz and navigate a run until you land on a catch node (the catch screen must be the active screen).
3. Click the bookmark. This loads the helper functions into the page.
4. Open the browser console and run either:
   - `catchShinyHunt()` to catch any shiny that appears
   - `catchShinyHunt({ species: 'PokemonName' })` to hunt for a specific species
5. Watch the console for progress logs. The script catches the shiny when found.

## How it works

The full source is in [`catch-shiny-hunter.js`](./catch-shiny-hunter.js). The high-level approach:

- The game exposes `doCatchNode(node)` on `window` and stores the active node on `state.currentNode`. Unlike the starter screen, the catch screen persists its rolled instances to `state.savedCatch` and saves them to storage immediately, so a fresh call alone wouldn't re-roll.
- Each loop iteration sets `state.savedCatch = null` first, forcing `doCatchNode` to take the generation branch instead of restoring the saved instances. A fresh shiny roll happens for each of the 3 displayed Pokémon.
- `window.saveRun` is stubbed out for the duration of the loop to avoid spamming 1000 localStorage writes. The original is restored and called once in a `finally` block so the final state is properly persisted.
- After each render, the script queries `#catch-choices .poke-card` and checks each card's sprite URL for `shiny` — same approach as the starter hunter, since the catch screen reuses the game's shared `renderPokemonCard` helper.
- On a match, `card.click()` triggers the game's own catch handler, which adds the Pokémon to the team.

## Notes

Unlike the starter hunter, this bookmarklet does **not** use an IIFE wrapper. Something in `doCatchNode`'s call chain breaks when invoked from inside a closure-scoped function — the exact cause wasn't pinned down, but skipping the IIFE and assigning helpers directly to `window` avoids the issue.

If the target species isn't in the catch node's eligible pool (which depends on map index and gen settings), `catchShinyHunt({ species: 'Name' })` will run all 1000 iterations without finding a match. Use the no-argument form for any-shiny hunting if you don't care which Pokémon you get.

## Files

- `catch-shiny-hunter.js` — readable source, what you'd write or edit.
- `bookmarklet.txt` — single-line `javascript:`-prefixed string, ready to paste into a bookmark.