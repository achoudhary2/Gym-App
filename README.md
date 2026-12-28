# FitCore Gym

A gym web app and WhatsApp coach. See [PLAN.md](PLAN.md) for the full plan and current phase.

## Set up

You need Node.js 22.18 or newer, Docker, and access to the Nexus registry.

```sh
npm install -g pnpm@12.31.0 --registry https://nexus.equinix.com/repository/Equinix-NPM-Release/
pnpm install
cp .env.example .env.local
pnpm infra:up      # Postgres and Redis
pnpm db:generate
pnpm db:deploy     # apply migrations
pnpm db:seed       # demo gym, staff, members, exercises, dishes
pnpm dev           # web on http://localhost:3000, plus the worker
```

### Apple Silicon

The approved Redis image is amd64-only and crashes under Docker's default QEMU emulation. In Docker
Desktop, open Settings > General and turn on "Use Rosetta for x86_64/amd64 emulation on Apple
Silicon", then restart Docker. Without Redis the web app still runs; the worker keeps retrying.

## Commands

| Command                                      | What it does                                |
| -------------------------------------------- | ------------------------------------------- |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | Checks to run after every task              |
| `pnpm format`                                | Format all files                            |
| `pnpm db:migrate <change_name>`              | Create a migration after editing the schema |
| `pnpm infra:down`                            | Stop Postgres and Redis (data is kept)      |

Prisma's own CLI downloads a native engine that Nexus does not carry, so `db:migrate` and
`db:deploy` use the WebAssembly engine instead (`packages/db/scripts/migrate.ts`), and `db:generate`
points the unused engine path at `/usr/bin/true` to stop the download.

## Signing in during development

- **Member:** use any 10-digit mobile number at `/login`. With `OTP_PROVIDER=console`, the code is
  printed in the terminal running `pnpm dev`; nothing is sent.
- **Owner or trainer:** set `SEED_STAFF_PASSWORD` in `.env.local` and run `pnpm db:seed`, then use
  `owner@example.com`, `trainer-1@example.com` or `trainer-2@example.com` at `/staff-login`.
- `AUTH_SECRET` is required. Generate one with `openssl rand -base64 32`.

## Seed data

- Demo people are fictional and their phone numbers cannot be real.
- Dish nutrition values are estimates marked `ESTIMATE`. Check them against IFCT 2017 before launch.
- The seed refuses to run when `NODE_ENV=production`.
