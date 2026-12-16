# Modules

48hub is one Next.js app split into business modules, the way 48ID is split
with Spring Modulith. Each module owns its data and rules.

| Module     | Owns                                                        |
| ---------- | ----------------------------------------------------------- |
| identity   | Sign-in through 48ID, token checks, roles specific to 48hub |
| profiles   | Alumni profiles and the visibility of each block            |
| showcase   | Work linked from GitHub or LP48                             |
| discovery  | Search, filters and the talent universe projection          |
| contact    | Contact requests through the 48hub relay                    |
| moderation | Reports, hidden profiles and the moderation audit log       |

## Rules

- A module's only public entry point is its `index.ts`. Code outside the
  module never imports `@/modules/<name>/internal/...`.
- Inside a module, code lives under `internal/`: `domain` (types and rules),
  `data` (Drizzle queries), `actions` (Server Actions built with
  `safeAction`).
- Modules talk to each other through their `index.ts` or through events in
  the outbox table, never through another module's tables.
- `src/platform` (database, env, actions, rate limits) never imports a module
  or anything from `src/app`.
- Pages and route handlers in `src/app` stay thin: they call a module and
  render.

ESLint enforces the import rules (`no-restricted-imports` in
`eslint.config.mjs`), so a break fails the lint step in CI.
