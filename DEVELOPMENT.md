# 48hub development guide

The developer documentation now lives in [`docs/`](docs/), a Fumadocs site
kept in this repository so it changes in the same pull requests as the code.

```bash
cd docs
pnpm install
pnpm dev     # http://localhost:3002
```

| Topic                                    | Page                                            |
| ---------------------------------------- | ----------------------------------------------- |
| Setup, environment variables, commands   | `docs/content/docs/getting-started.mdx`         |
| Routes, branches, commits, pull requests | `docs/content/docs/conventions.mdx`             |
| Structure, module rules, data, events    | `docs/content/docs/architecture/`               |
| Identity, profiles, showcase, discovery  | `docs/content/docs/modules/`                    |
| Contact and moderation                   | `docs/content/docs/modules/`                    |
| Pages, SEO, accessibility, themes        | `docs/content/docs/pages-seo-accessibility.mdx` |
| Deployment and scheduled jobs            | `docs/content/docs/operations/`                 |
| How to write and preview these pages     | `docs/content/docs/writing-docs.mdx`            |
