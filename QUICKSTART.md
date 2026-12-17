# 48hub quick start

## 1. Install

```bash
pnpm install
```

## 2. Configure

```bash
cp .env.template .env.local
```

- `DATABASE_URL`: the template points at the local Postgres of
  `docker-compose.yml`; start it with `docker compose up -d`. A Neon
  connection string works too.
- `FORTYEIGHT_ID_URL`: base URL of 48ID, such as `http://localhost:8080`.
- `FORTYEIGHT_ID_PORTAL_URL`: URL of the 48ID portal (48id-web), where
  alumni change or reset their password.
- `FORTYEIGHT_ID_API_KEY` and `CRON_SECRET`: only needed for the daily
  identity sync.

## 3. Create the tables

```bash
pnpm db:migrate
```

## 4. Run

```bash
pnpm dev
```

| Path     | What it shows                                   |
| -------- | ----------------------------------------------- |
| `/`      | Landing page                                    |
| `/login` | Sign-in with a 48ID matricule and password      |
| `/me`    | The signed-in alumni's space (sign-in required) |

French pages live under `/fr`.

## 5. Check before you push

```bash
pnpm lint:check && pnpm format:check && pnpm type-check && pnpm test
```

The pre-commit hook runs the same checks. The documentation site in
[`docs/`](docs/) covers the architecture, modules and conventions.
