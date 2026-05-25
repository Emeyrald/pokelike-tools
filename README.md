# Pokelike Tools

Browser scripting tools and experiments for [pokelike.xyz](https://pokelike.xyz), a Pokémon-inspired roguelike autobattler.

Built primarily as a learning project to explore JavaScript, DOM manipulation, async control flow, and reverse-engineering an existing web app's runtime by reading its global functions and state.

## Projects

### [starter-shiny-hunter](./starter-shiny-hunter/)
A DevTools snippet that automates soft-resetting the starter selection screen until a chosen starter rolls shiny. Replaces a tedious manual reroll loop with a single call from the browser console.

### [catch-shiny-hunter](./catch-shiny-hunter/)
A DevTools snippet that automates rerolling catch nodes until a shiny appears (any species or a specific one). Adapts the starter hunter's pattern to a screen that persists its rolls, by nulling the saved state between iterations.

### agent *(planned)*
An autonomous agent that plays full runs by reading game state, scoring decisions via heuristics, and clicking through events. See [agent/DESIGN.md](./agent/DESIGN.md) for the design doc.

## What I've learned building this

- Reading and reverse-engineering an undocumented codebase by exploring `window` globals and using `Function.prototype.toString()` to read source.
- Async/await patterns and the difference between awaiting a function reference vs. a function call (debugged the hard way).
- Designing small, composable helpers (`isShiny`, `findCard`) and parameterizing them for reuse.
- Extending a script across two similar-but-different game screens by identifying the structural difference (transient render vs. persisted state) rather than rewriting from scratch.
- Choosing the right packaging for the job: bookmarklets are convenient when they work, but execution context can affect how code interacts with a page's bundled module scope. After bookmarklet packaging proved unreliable for one of the tools, standardized both on DevTools snippets for consistency and reliability.

## Note

This project is for personal use. The game's developer has indicated that private use of automation tools is fine, but asks that they not be shared in the community Discord — a request I'm respecting.

## License

MIT