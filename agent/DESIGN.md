# Pokelike Agent — Design Document

## Overview
A browser-based bot that autonomously plays runs on pokelike.xyz by reading game state from both the DOM and the game's global JavaScript runtime, making strategic decisions via heuristics, and interacting with the page through DOM events. Coverage of event types will expand incrementally as the project grows.

## Scope

The v1 bot targets **normal mode only**. Nuzlocke and battle tower modes share most of the same mechanics and are planned future expansions; the design avoids hardcoding "normal mode" assumptions where reasonable to keep that path open.

The bot makes purely strategic decisions, with two adjustments:
- Shinies are preferred when offered (small score bonus). In battle tower mode, shiny Pokémon contribute additional "trait points" toward type-based bonuses, so collecting shiny variants has long-term value beyond aesthetics.
- Pokédex novelty is one factor in catch scoring, weighted against strategic value. The bot will dex-poke (click a catch then "keep team as is") for free dex entries when the team is full and no strategic catch is on offer.

The bot does **not** surrender; it plays runs out even from losing positions, since crits and other variance can produce comebacks.

### Performance budget

A full run consists of roughly 200 events (~22 nodes × 9 areas), each requiring one or more decisions. Each decision is made at human-reaction-time scale, not real-time gameplay scale. This means the bot has effectively unlimited compute budget per decision, which permits expensive operations such as deep map lookahead, simulating multiple candidate paths, or scoring catches and items against every possible team configuration. No part of the design should be constrained by performance concerns at v1 scope.

## Inputs

The bot reads the following information from the running game. Sources are noted where known — some live in DOM, some in `window`-attached globals, some in `localStorage`. Resolving exact sources is part of the implementation work.

### Team state
- Each Pokémon's species, level, current/max HP, and alive/fainted status
- Each Pokémon's types
- Each Pokémon's move (name, type, tier, category — physical or special — power)
- Each Pokémon's stat block (HP, Atk, Def, Sp.Atk, Sp.Def, Speed)
- Each Pokémon's held item

### Screen and event state
- Which screen is currently active
- The current event type (catch, item, trade, move tutor, wild battle, trainer battle, etc.)
- The options the event presents

### Map
- All visible nodes in the current area, including their event types
- Current node and immediate path choices
- Position of the area's boss

### Run context
- Current badge count and area/gym number
- Current Pokédex (which species have been registered as caught)
- Shiny Charm status
- Run mode (assumed normal mode in v1)

### Upcoming threats
- Type of the next gym leader (and ideally any trainer types visible in advance)
- Boss preview info if exposed by the game

## Outputs

The bot performs the following actions, primarily by clicking DOM elements:

### Selection actions
- Select a starter at the start of a run
- Select a catch (three states: take, dex-poke without taking, skip)
- Select an item, or skip
- Accept or skip a trade; if accepting, choose which team member to trade away
- Select which Pokémon to upgrade at a move tutor
- Replace a team member when the team is full and a new catch is being accepted

### Team management
- Reorder the team (especially before gym/boss battles)
- Assign held items to Pokémon, and swap them between Pokémon as the team composition or strategy evolves

### Navigation
- Choose which path to take at a map fork, treated as a graph traversal problem (see Architecture section)
- Continue through battles without surrendering

## Static reference data

The following information does not change during a run and is loaded once at startup rather than read from the game per decision:

- Type effectiveness chart: based on Generation 5 (pre-Fairy mechanics). Fairy type exists in the game's Pokémon roster but is treated as inert — Fairy attacks do neutral damage to everything, and Fairy defense resists nothing. The chart must encode this explicitly rather than using a generic modern Pokémon type chart.
- Item effects database (what each item does, who benefits)
- Move metadata (type and category of each move by name or ID)

This data is treated separately from game state in the architecture to keep concerns clean.

## Out of scope (v1)

- Nuzlocke mode
- Battle tower mode
- Any account-level meta decisions outside individual runs

## Architecture

The bot is organized into layers, each responsible for one kind of work. This separation keeps modules focused and prevents any single module from becoming a "god object" that owns too much of the system. The data the bot operates on is organized by game topic (team, map, events, run), but the *code* is organized by what kind of work it does — observation, evaluation, decision, action, and so on.

### Layers

The system has six layers, each with a clear responsibility:

- **Observation** — reads game state from the running page (DOM, `window` globals, and `localStorage`) and returns clean structured data. Does not interpret, score, or act.
- **Knowledge** — static reference data that does not change during a run (type chart, item effects). Loaded once at startup.
- **Evaluation** — pure functions that take game state plus reference data and produce scores or comparisons. Used by decision modules; produces no side effects of its own.
- **Decision** — given options from the current event (or the current map) plus scores from the evaluation layer, picks what to do. Each kind of decision has its own module or section.
- **Action** — performs DOM interactions to execute the chosen decision (clicks, drags, multi-step interactions). Knows how to click, not why.
- **Orchestration** — runs the main loop: observe the current screen, route to the appropriate decision module, pass the result to the action layer, repeat.

A separate **Infrastructure** category covers cross-cutting concerns (logging, configuration) used by every layer.

### Modules

| Layer | Module | Description |
|-------|--------|-------------|
| Observation | `stateReader` | Reads the current game state from DOM, globals, and localStorage; returns a structured snapshot consumed by the rest of the system. |
| Knowledge | `typeChart` | Static Gen 5 type effectiveness table, with Fairy type treated as inert (does not resist or super-effectively hit anything). |
| Knowledge | `itemDatabase` | Static description of each item: what it does and which kind of Pokémon benefits from it. |
| Evaluation | `scoring` | Pure functions for damage calculation, matchup scoring, Pokémon evaluation, and per-node map valuation. |
| Decision | `eventDecisions` | Per-event decisions (catch, item, trade, move tutor, replacement, etc.) internally separated by event type. |
| Decision | `pathPlanner` | Treats the map as a directed acyclic graph and selects the highest-value path; switches into a low-HP mode that prefers safe events when team health drops. |
| Decision | `teamOrder` | Reorders the team before battles based on type matchups against the upcoming opponent. |
| Action | `actionExecutor` | Performs DOM interactions to execute decisions, including multi-step interactions like "click a catch then keep team as is" for dex-only catches. |
| Orchestration | `mainLoop` | Watches the active screen, routes each game state to the appropriate decision module, and dispatches to the action executor. |
| Infrastructure | `logger` | Structured logging for debugging, progress reporting, and post-run review. |
| Infrastructure | `config` | Tunable values: scoring weights, behavioral toggles, max-iteration limits, etc. |

### Data flow

A typical decision cycle:

1. `mainLoop` checks the current screen via `stateReader`.
2. Based on the screen type, `mainLoop` calls the relevant decision module (`eventDecisions`, `pathPlanner`, or `teamOrder`).
3. The decision module reads any additional state it needs through `stateReader`, evaluates options using `scoring` (which in turn pulls from `typeChart` and `itemDatabase`), and returns a chosen action.
4. `mainLoop` passes the action to `actionExecutor`, which performs the DOM interaction.
5. The loop waits for the next screen transition, then repeats.

`logger` is called throughout for visibility; `config` is read by any module that needs a tunable value.

### Key design decisions

A few intentional architectural choices, with rationale:

- **Event decisions are combined into a single module**, internally sectioned by event type, rather than split into one module per decision. At v1 scope with a single developer, combined navigation is easier than separate files; splitting later is a straightforward refactor if needed.
- **Path planning is a separate module from per-event decisions.** Map navigation operates on a graph and benefits from lookahead, while per-event decisions are local. Keeping them separate also lets the per-event scoring functions be reused as node valuation inputs for the path planner.
- **No move database in v1.** Each Pokémon has one move, and its current properties are read directly from the game via `stateReader`. The bot does not need to look up "what would tier 3 be" because tier upgrades are a heuristic (upgrade your best Pokémon) rather than a lookup. However, the bot does need to know each Pokémon's secondary type for scoring purposes, since the type-conversion item (which retypes a dual-type Pokémon's move to its secondary type for a damage bonus) is an important offensive option in unfavorable gym matchups. Secondary-type information is part of stateReader's output; the item's effect is handled inside the scoring module rather than as a separate database.
- **The action layer is separated from the decision layer.** Decision modules return *what* to do; the action executor knows *how* to do it. This means the decision logic can be tested without a browser, and the action logic can be changed (e.g., if the game's DOM changes) without touching strategy.
- **Static reference data is separated from runtime state.** The type chart and item database are loaded once at startup. State that changes (team, screen, map) is read fresh from `stateReader` per decision. This keeps the cost of "always read fresh state" low while avoiding unnecessary game-DOM queries for unchanging data.