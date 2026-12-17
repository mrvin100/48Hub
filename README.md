# 48hub

48hub is the showcase of K48 alumni. Every profile belongs to an alumni
verified by [48ID](https://github.com/mrvin100/48id), the K48 identity
service. Investors, companies, NGOs and open-source communities browse the
alumni, filter them by field, cohort or skill, and get in touch through
48hub.

Alumni link their work from GitHub or LP48. LP48 remains the showcase of
K48's projects; 48hub is about the people.

## Stack

- Next.js 16 (App Router, Server Actions), React 19, TypeScript
- Tailwind CSS 4, shadcn/ui, next-intl (English and French)
- Drizzle ORM on Postgres (Neon in production, Docker locally)
- 48ID for sign-in: tokens verified locally with its public keys
- Vitest, ESLint (with module boundaries), Prettier, GitHub Actions

## Getting started

```bash
pnpm install
cp .env.template .env.local   # fill DATABASE_URL and the 48ID settings
pnpm db:migrate               # create the tables
pnpm dev                      # http://localhost:3000
```

Sign-in needs a running 48ID. Set `FORTYEIGHT_ID_URL` to its base URL, and
sign in with a 48ID matricule and password.

| Command           | What it does                               |
| ----------------- | ------------------------------------------ |
| `pnpm dev`        | Start the dev server                       |
| `pnpm build`      | Production build                           |
| `pnpm lint`       | ESLint                                     |
| `pnpm type-check` | TypeScript checks                          |
| `pnpm test`       | Unit tests                                 |
| `pnpm db:migrate` | Apply Drizzle migrations to `DATABASE_URL` |

The developer documentation (setup, architecture, modules, deployment and
conventions) is a Fumadocs site in [`docs/`](docs/): run `pnpm install` and
`pnpm dev` there, then open http://localhost:3002.
[QUICKSTART.md](QUICKSTART.md) is the short version.

## License

All rights reserved. 48hub™ 2024-2026.

## Support

For issues or questions, contact: contact@48hub.com
