# FitCore Gym

A gym web app with a daily plan and an AI assistant. See the Status section of [PLAN.md](PLAN.md) for the
current scope.

## Set up

You need Node.js 22.18 or newer, Docker, and access to the Nexus registry.

```sh
npm install -g pnpm@12.31.0 --registry https://nexus.equinix.com/repository/Equinix-NPM-Release/
pnpm install
cp .env.example .env.local
docker compose up -d postgres
pnpm db:generate
pnpm db:deploy     # apply migrations
pnpm db:seed       # demo gym, staff, members, exercises, dishes
pnpm dev           # web on http://localhost:3000
```

### Worker and Redis

Nothing in the current scope needs them. To run them, use `pnpm infra:up` and `pnpm dev:worker`.

The approved Redis image is amd64-only and crashes under Docker's default QEMU emulation. In Docker
Desktop, open Settings > General and turn on "Use Rosetta for x86_64/amd64 emulation on Apple
Silicon", then restart Docker.

## Commands

| Command                                      | What it does                                |
| -------------------------------------------- | ------------------------------------------- |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | Checks to run after every task              |
| `pnpm test:e2e`                              | Database and browser tests, needs Chrome    |
| `pnpm format`                                | Format all files                            |
| `pnpm db:migrate <change_name>`              | Create a migration after editing the schema |
| `pnpm infra:down`                            | Stop Postgres and Redis (data is kept)      |

Prisma's own CLI downloads a native engine that Nexus does not carry, so `db:migrate` and
`db:deploy` use the WebAssembly engine instead (`packages/db/scripts/migrate.ts`), and `db:generate`
points the unused engine path at `/usr/bin/true` to stop the download.

## Signing in during development

- **Member:** use any 10-digit mobile number at `/login`. With `OTP_PROVIDER=console`, the code is
  shown on the sign-in page and in the terminal; nothing is sent.
- **Owner or trainer:** set `SEED_STAFF_PASSWORD` in `.env.local` and run `pnpm db:seed`, then use
  `owner@example.com`, `trainer-1@example.com` or `trainer-2@example.com` at `/staff-login`.
- `AUTH_SECRET` is required. Generate one with `openssl rand -base64 32`.

## Assistant

Without `DEEPSEEK_API_KEY` the assistant is in sample mode and answers from the dish and exercise lists.
Add the key to `.env.local` and restart to use DeepSeek. Members' messages and plan details then go to
DeepSeek, so the app asks each member for permission first.

## Fees

Sign in as the owner and save the gym's UPI ID on `/admin`. "Send UPI on WhatsApp" opens WhatsApp with the
message ready to send. Payments are not detected: check your UPI app, then press "Mark as paid".

## Seed data

- Demo people are fictional and their phone numbers cannot be real.
- Dish nutrition values are estimates marked `ESTIMATE`. Check them against IFCT 2017 before launch.
- The seed refuses to run when `NODE_ENV=production`.
