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
| `pnpm db:library`                            | Update dishes and exercises only            |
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

## Fees and announcements

Sign in as the owner and save the gym's UPI ID on the Members page. Payments are not detected: check your
UPI app, then press "Mark as paid". Write announcements on the Announce page.

Until WhatsApp Business is connected, the app prepares each message and you send it from your own
WhatsApp with one tap. Once connected, the app sends by itself, including the payment QR.

### Connect WhatsApp Business

Only the gym's owner can do these steps, at <https://business.facebook.com> and
<https://developers.facebook.com>. Meta charges for template messages; check the current prices there.

1. Create a Meta Business account and verify the business.
2. Create an app, add WhatsApp, and register a phone number that is not used in the WhatsApp app.
3. Create a permanent System User token with the `whatsapp_business_messaging` permission.
4. Add three message templates in English (`en`). Copy each name, category and text exactly from
   [templates.ts](packages/messaging/src/templates.ts). `fee_upi_request` also needs an image header. Meta
   decides the final category and may count `gym_announcement` as marketing, which costs more.
5. Put `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_ACCESS_TOKEN` in `.env.local`, then restart the app.

Rules the app follows: only members who agreed, offers only to those who want offers, nothing between
21:30 and 06:00, and at most 3 messages a day per member. Automatic reminders are off until the owner
turns them on, and they go out only while the app is running. "Sent" means WhatsApp accepted the message;
delivery reports and STOP replies need a public web address, so they are not available on one computer.

## Your own gym

The Settings page has the gym name, plans and prices, trainers, your login, and a button that removes the
demo people. `pnpm db:seed` brings the demo people back, so do not run it after that. To update only the
dishes and exercises, use `pnpm db:library`.

## Pictures

The pictures in [apps/web/images](apps/web/images) are 3D renders, not photos of a real gym. To use your
own photos, replace a file and keep its name and shape. `hero-tall.webp` is also the background of the
picture members share after a workout. [opengraph-image.jpg](apps/web/app/opengraph-image.jpg) is the
preview people see when they get the site's link in a chat; it needs the site to be online.

## Seed data

- Demo people are fictional and their phone numbers cannot be real.
- Dish nutrition is calculated from [recipes.ts](packages/db/src/seed/recipes.ts) with raw ingredient values
  from the Indian Food Composition Tables 2017. Packaged foods use typical pack values. The recipes and
  portions are standard ones written for this app, so have a dietitian review them.
- The seed refuses to run when `NODE_ENV=production`.
