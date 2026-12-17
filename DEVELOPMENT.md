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

| Command            | What it does                                           |
| ------------------ | ------------------------------------------------------ |
| `pnpm dev`         | Start the dev server                                   |
| `pnpm build`       | Production build                                       |
| `pnpm lint`        | ESLint with fixes (`lint:check` without)               |
| `pnpm format`      | Prettier on every file (`format:check` without)        |
| `pnpm type-check`  | TypeScript, no emit                                    |
| `pnpm test`        | Unit tests with Vitest (`test:watch`, `test:coverage`) |
| `pnpm db:generate` | Generate a Drizzle migration from the schemas          |
| `pnpm db:migrate`  | Apply Drizzle migrations to `DATABASE_URL`             |
| `pnpm db:studio`   | Open Drizzle Studio                                    |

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

- Next.js routes are in English only, for pages and route handlers alike
  (`/me/profile`, `/alumni/<handle>`, `/api/cron/identity-sync`). Text on
  the page is translated; addresses are not.
- Branches: `feature/48HUB-<sprint>-<topic>`, `fix/...`, `docs/...`,
  `refactor/...`.
- Commits: Conventional Commits, a body that says what and why, and a
  `Refs: 48HUB-...` trailer on every commit.
- Pull requests: draft first, against `main`.

## Identity and sessions

48ID is the only source of identity. 48hub stores no passwords.

- Sign-in posts the matricule and password to 48ID through a Server Action
  (`signIn` from `@/modules/identity`). The access and refresh tokens go into
  httpOnly cookies (`__Host-` prefixed in production); the browser never sees
  them.
- Every request verifies the access token locally: RS256 signature against
  the 48ID public keys (`/.well-known/jwks.json`), issuer and expiry.
- When the access token has expired, `src/proxy.ts` asks 48ID for a new pair
  with the refresh token before the page renders.
- `getCurrentActor()` returns the signed-in alumni; `requireActor(next)`
  sends visitors to the sign-in page; `userAction` builds Server Actions for
  signed-in alumni.
- `identity_members` keeps a copy of each member's 48ID identity, updated at
  each sign-in and every night by `/api/cron/identity-sync` (48ID API key,
  `CRON_SECRET`). Members suspended in 48ID are marked `SUSPENDED`.
- `identity_hub_roles` holds roles that only exist in 48hub, such as
  `MODERATOR`. A 48ID `ADMIN` can moderate without a grant.
- The 48ID email of each member is kept privately in `identity_members`,
  only to notify them (contact requests). It is never shown or sent to a
  visitor.
- When 48ID asks for a first password change, 48hub opens no session and
  points the alumni to the 48ID portal.

## Profiles

48hub is closed: only 48ID accounts can sign in, and only accounts with the
48ID `STUDENT` role (K48 alumni) get a profile. Each alumni has one profile,
keyed by the 48ID user id (`alumni_profiles`), created empty at their first
sign-in. The name, matricule, cohort and specialization are not copied: they
come from the identity module, are always public, and are corrected in 48ID.

- Every other block (headline, about, location, availability, open to,
  skills, links) has its own public or private setting in
  `profile_visibility`, and starts private (ADR-04).
- `toPublicProfile` builds what visitors see. A private block is absent from
  its result, so a page cannot show it by mistake.
- The public page is `/alumni/<handle>`. The handle starts as the matricule
  (`k48-b1-1`) and the alumni can change it. Reserved paths such as `me` or
  `admin`, and another alumni's matricule, are refused.
- Alumni who are not active in 48ID get a 404 on their public page.
- Skills are matched by slug (`Node.js` and `node js` are the same skill) in
  `skills`; `profile_skills` keeps each alumni's own spelling and order.
- Links accept only `https` addresses, and only github.com and linkedin.com
  for the GitHub and LinkedIn fields.
- Each public page has an Open Graph image (`opengraph-image.tsx`) and
  schema.org `Person` data built from public fields only.

## Events

Modules tell each other about changes through the `outbox_events` table
(transactional outbox), never by reading each other's tables.

- A module writes its event in the same transaction as the change, with
  `appendEvent(tx, { type, payload })` from `@/platform/events`.
- `src/app/_events/dispatch.ts` is the one place that says which module
  reacts to which event. After a sign-in, a profile save or the identity
  sync, it hands pending events to the handlers once the response is sent.
- `processOutbox` claims each event with `FOR UPDATE SKIP LOCKED`, marks it
  processed when every handler succeeds, and records the error otherwise.
  The nightly `/api/cron/discovery` job retries what is left. Handlers must
  be safe to run twice.

| Event               | Published by | Payload                      | Handled by      |
| ------------------- | ------------ | ---------------------------- | --------------- |
| `profile.changed`   | profiles     | `{ userId }`                 | discovery       |
| `member.changed`    | identity     | `{ userId }`                 | discovery       |
| `showcase.changed`  | showcase     | `{ userId }`                 | discovery       |
| `profile.hidden`    | moderation   | `{ userId }`                 | discovery       |
| `profile.restored`  | moderation   | `{ userId }`                 | discovery       |
| `contact.requested` | contact      | `{ requestId, recipientId }` | contact (email) |

## Discovery

`discovery_entries` is a read model: one row per alumni with a public
profile, built from the public view of the profile only.

- It is updated from `profile.changed` and `member.changed`, and rebuilt in
  full every night by `/api/cron/discovery` (`CRON_SECRET`). Run that route
  once after the migration to fill it.
- Search matches each word against a folded text (no case, no accents) of
  the name, matricule, headline, city, country, specialization, cohort and
  skills, and forgives typos with `pg_trgm` word similarity.
- `/alumni` is the directory and `/universe` the talent universe. Filters
  live in the address: `q`, `field` (specialization), `batch`, `available`,
  `open`, `skill`, `page`, and `profile` for the panel open in the universe.
- The universe layout (one region per specialization, stars on a spiral,
  dashed lines per cohort) is computed on the server and is the same on
  every visit.

## Showcase

Alumni link up to 8 public GitHub repositories on `/me/showcase`
(`showcase_items`). LP48 import comes later; the page keeps a place for it.

- Only `https://github.com/<owner>/<repo>` addresses are accepted. The
  repository is read from GitHub's REST API when it is linked and must be
  public; the same repository cannot be linked twice.
- 48hub keeps a snapshot (name, description, language, stars, topics, an
  https homepage, last push). `/api/cron/showcase-sync` refreshes snapshots
  older than a day every night. A repository GitHub no longer has is hidden
  from visitors and flagged on `/me/showcase`.
- `GITHUB_TOKEN` is optional; it only raises GitHub's rate limit. When
  GitHub stops answering, the sync stops and the rest waits for the next
  night.
- The alumni shows or hides each piece and sets the order. Visible pieces
  appear on the public page, in the universe panel and in search (titles
  and languages), through `showcase.changed`.

## Contact

Visitors write to an alumni on `/alumni/<handle>/contact` without an
account. 48hub relays the request; the alumni's email is never shown.

- Requests are stored in `contact_requests` and read by the alumni on
  `/me/requests`, where they reply by email (`mailto:`), archive, or report
  spam. The visitor agrees that the alumni receives their email.
- `contact.requested` sends the alumni a short notification through Resend
  (`RESEND_API_KEY`, `MAIL_FROM`), without the message or the sender's
  email. Without configuration the email is only logged.
- Against abuse: a hidden field and a minimum fill time catch bots; one
  sender can write 3 requests a day, one connection 10, and the same alumni
  once a week. Senders and connections are stored as keyed hashes
  (`ABUSE_HASH_SECRET`), never as raw IPs. A request marked as spam blocks
  its sender for every alumni and files a report. Bots and blocked senders
  get the same answer as everyone, and nothing is stored.
- Only alumni with a public page can be contacted.
- Requests are deleted 12 months after they are sent, by
  `/api/cron/contact-retention` (`CRON_SECRET`).

## Moderation

Moderation happens after the fact: nothing is reviewed before it is public.

- Anyone can report a profile on `/alumni/<handle>/report`
  (`moderation_reports`). One report per person and alumni per day is
  stored; a repeat is accepted silently.
- `/moderation` is for 48ID `ADMIN`s and 48hub `MODERATOR`s. They hide a
  profile (with an internal note), dismiss a report, or restore a hidden
  profile. Every decision is logged in `moderation_actions`.
- 48ID `ADMIN`s name or remove 48hub moderators from the moderation team
  section of `/moderation` (`identity_hub_roles`). The member must have
  signed in to 48hub once. The role applies from their next request.
- A hidden profile (`moderation_hidden_profiles`) disappears from its
  public page, the directory and the universe through `profile.hidden`, and
  comes back with `profile.restored`.

## Home page, SEO and accessibility

- The home page is rendered statically and refreshed every five minutes
  (`revalidate`); its counts and featured alumni come from the discovery
  index, and it still renders when the index cannot be read. The layout
  calls `setRequestLocale` so pages that read nothing per request can be
  static.
- `src/app/sitemap.ts` lists the public pages and every public profile,
  each with its French alternate; `src/app/robots.ts` keeps private pages
  and the contact and report forms out. Both are built by
  `src/app/_seo/site.ts`. Do not add `public/robots.txt` or
  `public/sitemap.xml`: they would hide these routes.
- Every page has one `<main id="main">`, reached by the skip link in the
  layout. Unknown addresses render the localized 404 through
  `[locale]/[...rest]`.
- The lime accent is `bg-hub` for surfaces; text uses `text-hub-ink`, which
  is darker in light mode to keep a 4.5:1 contrast.
- Animations stop when the visitor asks for reduced motion.
- The theme follows the device setting by default; the header toggle cycles
  device, light and dark. Canvas dot grids take their colors from
  `useDotColors`, since a canvas cannot read CSS variables.
- `NdopBand` draws a strip of dots after the motifs of Ndop cloth from the
  Cameroon Grassfields. It is decorative, hidden from assistive technology
  and still under reduced motion. Keep to geometric textile motifs; do not
  draw sacred masks.
- `/privacy` describes what 48hub stores; update it with any new data.
- `[locale]/opengraph-image.tsx` is the share image of every page that has
  none of its own.
