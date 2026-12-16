# 48hub development guide

48hub is the showcase of K48 alumni, verified by 48ID. It is one Next.js
application, split into business modules. 48ID stays the only source of
identity: 48hub stores no passwords and no sessions of its own.

## Setup

```bash
pnpm install                     # pnpm 10.30.3, see packageManager
cp .env.template .env.local      # then fill DATABASE_URL
pnpm dev                         # http://localhost:3000
```

## Commands

| Command                 | What it does                                           |
| ----------------------- | ------------------------------------------------------ |
| `pnpm dev`              | Start the dev server                                   |
| `pnpm build`            | Production build                                       |
| `pnpm lint`             | ESLint with fixes (`lint:check` without)               |
| `pnpm format`           | Prettier on every file (`format:check` without)        |
| `pnpm type-check`       | TypeScript, no emit                                    |
| `pnpm test`             | Unit tests with Vitest (`test:watch`, `test:coverage`) |
| `pnpm db:generate`      | Generate a Drizzle migration from the schemas          |
| `pnpm db:migrate`       | Apply Drizzle migrations to `DATABASE_URL`             |
| `pnpm db:studio`        | Open Drizzle Studio                                    |
| `pnpm db:legacy-schema` | Create the tables of the first version (until S1)      |

The pre-commit hook runs lint, format check, type check and tests. CI runs
the same checks, plus the build and a dependency audit, on every pull request.

## Structure

```
src/
  app/            pages, layouts, route handlers (thin)
  modules/        business modules, one folder each
    identity/     sign-in through 48ID, token checks, 48hub roles
    profiles/     alumni profiles and visibility of each block
    showcase/     work linked from GitHub or LP48
    discovery/    search, filters, talent universe projection
    contact/      contact requests through the 48hub relay
    moderation/   reports, hidden profiles, audit log
  platform/       shared technical code: env, database, Server Actions
  components/     shared UI components (shadcn in components/ui)
  i18n/, messages/  next-intl routing and translations (en, fr)
  lib/, types/    shared helpers
  proxy.ts        next-intl locale routing
```

### Module rules

- A module is reached only through its `index.ts`. Its own code lives under
  `internal/` (`domain`, `data`, `actions`).
- `platform` and shared code never import a module or `src/app`.
- Pages and route handlers stay thin: they call a module and render.

ESLint (`eslint-plugin-boundaries`) enforces these rules, so a violation
fails the lint step. See `src/modules/README.md`.

### Data

- Drizzle on Neon Postgres. Each module declares its tables in
  `internal/data/schema.ts`; migrations go to `drizzle/`.
- `db()` from `@/platform/db` gives the client. It is created on first use,
  so the build does not need `DATABASE_URL`.
- The environment is validated by `serverEnv()` in `@/platform/env`.

### Server Actions

Every Server Action is a public endpoint, so none is written by hand. Build
them with `createActionClient` from `@/platform/actions`:

```ts
import { z } from 'zod'
import { publicAction } from '@/platform/actions'

export const sendContactRequest = publicAction({
  name: 'contact.send',
  input: z.object({ alumniId: z.uuid(), message: z.string().min(20) }),
  rateLimit: { limit: 5, windowMs: 60_000 },
  handler: async ({ input }) => {
    // call the module, return data
  },
})
```

The client resolves the caller, applies the rate limit, validates the input
and returns `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.
Throw `AppError` (or `notFound`, `forbidden`, `conflict`) for expected
failures. Any other error is logged and returned as `INTERNAL_ERROR`.

## Conventions

- Branches: `feature/48HUB-<sprint>-<topic>`, `fix/...`, `docs/...`,
  `refactor/...`.
- Commits: Conventional Commits, a body that says what and why, and a
  `Refs: 48HUB-...` trailer on every commit.
- Pull requests: draft first, against `main`.

## Legacy code

The local login, the admin and student dashboards, their API routes,
`lib/auth.ts`, `lib/db.ts`, `lib/matricule-generator.ts` and
`scripts/001-init-schema.sql` come from the first version of 48hub. Sprint
S1 replaces them with sign-in through 48ID and removes them. Until then they
are left out of lint (see `eslint.config.mjs`).
