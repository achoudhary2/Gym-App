# Gym app build plan for Claude Code

28 Dec 2026 · Adarsh Choudhary

Markdown copy of "Gym app build plan for Claude Code.pdf". This file is the single source of truth.

## Status

**Scope changed by the owner on 29 Dec 2026. This section overrides the phases below.**
Build a strong frontend, a small backend for member details, and an AI assistant. Everything else waits
until the owner asks for it. The app runs on this computer only: do not deploy, host or push it.

| Part | State |
|---|---|
| Foundation, sign-in and onboarding (phases 0 and 1) | Built; WhatsApp and SMS codes not tested with real accounts |
| Home page with gym pictures, member day plan and profile, picture to share after a workout | Built |
| AI assistant | Built; gives sample replies until `DEEPSEEK_API_KEY` is set, not tested with the real service |
| Owner page: members, fee status, UPI request, mark as paid | Built |
| Owner announcements and automatic fee reminders on WhatsApp | Built; sends by one tap until a WhatsApp Business account is connected, not tested with a real account |
| Settings: gym name, plans, trainers, own login, remove demo people | Built |
| Trainer page: own members, release plans on hold | Built |
| Rest of phases 2 to 7 | On hold |

Decisions made while building:

- A `Gym` model holds owner settings (timezone, GST, grace days, auto-approve, equipment).
- `FoodItem` also stores diet types, meal slots, allergens and cuisine, which meal planning needs.
- `ChatThread.lastInboundAt` supports the WhatsApp 24-hour window check.
- Dish nutrition is calculated from standard recipes and IFCT 2017 values. Packaged foods use typical pack values (`nutritionSource` is `LABEL`).
- Stored webhook events are added in Phase 2.
- Login codes are stored as keyed hashes in `OtpChallenge`; limits (5 codes an hour, 5 guesses a code) live in Postgres.
- Login codes skip the consent and quiet-hours checks, because the person has just asked for one.
- No payment gateway. The owner saves the gym's UPI ID, sends it with one tap through a `wa.me` link, and marks fees as paid by hand.
- No UPI ID is seeded, because an invented one could belong to a real person.
- Day plans are calculated from the profile when the page opens; they are not stored.
- Members who report a health condition, and members under 18, get no plan until staff release it.
- The assistant answers emergencies from fixed text in code, before any AI call.
- With `OTP_PROVIDER=console` on localhost in development, the login code is shown on the sign-in page.
- WhatsApp messages wait in `OutboundMessage` and a timer in the web app sends them, so the worker and Redis are not needed.
- A message with an unknown result is marked failed and never retried, so nobody gets it twice.
- Roles are read from the database on every request, so disabling someone takes effect at once.
- The gym pictures in `apps/web/images` are 3D renders made for this project, not photos of the gym.
- The workout picture shows no weight, calories or name, because members post it in public.
- Members under 18 need a guardian's name, phone and consent (`GUARDIAN` consent type). Minimum age is 13.

## How to use this plan

Build the app in 8 phases, one Claude Code session per phase.

1. For each phase in **Build phases**, paste that phase's prompt. Plan first, review, then build.
2. At the end of each phase: run the tests, run the app, commit to git, then start the next phase in a fresh session.
3. Never paste real API keys into chat. Put them in `.env.local` only.

## Product scope and user roles

One responsive web app (installable as a PWA on phones) plus a WhatsApp coach, serving three roles from one login system.

| Role | Who | What they can do |
|---|---|---|
| Owner / Admin | Gym owner (the client) | Manage plans and prices, members, trainers, fees, dues, revenue reports, WhatsApp templates, AI settings, broadcast messages |
| Trainer | Gym staff | See assigned members, review and approve AI plans, edit workouts and diets, log body measurements, chat with members, get alerts for inactive members |
| Member | Gym customer | Onboard, see today's workout and meals, log food, water, weight and workouts, chat with the AI coach, pay fees, see progress charts, get WhatsApp messages |

Feature modules, in build order:

1. **Onboarding and profile** - phone OTP sign-up, multi-step profile form (age, sex, height, weight, goal, activity level, diet type, allergies, medical flags, injuries, experience level, available days and time, budget), consent capture, PAR-Q health questionnaire.
2. **Membership and fees** - plans (monthly, quarterly, half-yearly, annual, personal-training add-on), subscriptions, invoices, online payment, cash entry by admin, dues list, receipts.
3. **Attendance** - QR code check-in at the gym entrance, streaks, inactivity detection.
4. **Plan engine** - calorie and macro targets, weekly workout split, weekly meal plan, regenerated every week from progress.
5. **Trackers** - food log with calories, water, weight, body measurements, workout sets and reps, progress photos (optional).
6. **AI coach chat** - in-app chat and WhatsApp chat on DeepSeek, which can log food, answer exercise form questions, swap meals and explain the plan.
7. **Agent workflows** - scheduled and event-driven agents for onboarding, daily plan, fee reminders, plan suggestions and re-engagement, all over WhatsApp.
8. **Admin dashboard** - active members, revenue this month, dues, renewals due in 7 days, attendance trend, leads, at-risk members.
9. **Leads (optional)** - website enquiry form and free trial booking, auto WhatsApp follow-up.

Out of scope for v1: native iOS and Android apps, wearable sync, video streaming classes, multi-branch support. Design the data model so multi-branch can be added later (a `gymId` on every table).

## Tech stack

One TypeScript monorepo: a Next.js web app plus a separate background worker that runs all agents and scheduled jobs. Pin exact versions in `package.json` (no `latest`).

| Layer | Choice | Why |
|---|---|---|
| Monorepo | pnpm workspaces + Turborepo | Shared types between web, worker and packages |
| Runtime | Node.js current LTS | Stable, long support |
| Web app | Next.js (App Router) + React + TypeScript | Pages, API routes and server actions in one app |
| UI | Tailwind CSS + shadcn/ui + Recharts | Fast, clean mobile-first UI and progress charts |
| PWA | next-pwa or Serwist | Install on phone home screen, offline view of today's plan |
| Database | PostgreSQL + Prisma ORM | Relational data, migrations |
| Cache and queues | Redis + BullMQ | Scheduled jobs, retries, rate limiting for WhatsApp and LLM calls |
| Auth | Auth.js (NextAuth) with phone OTP | Members sign in with mobile number; staff with email + password |
| OTP delivery | WhatsApp authentication template (fallback SMS via MSG91) | Indian users are on WhatsApp |
| LLM | DeepSeek API through the `openai` npm SDK (OpenAI-compatible) | Low cost; swap providers by changing base URL |
| Agent framework | Own small orchestrator with tool calling (optionally LangGraph.js later) | Fewer moving parts, easy to debug |
| Validation | Zod | Validate forms, API input and LLM JSON output |
| WhatsApp | Meta WhatsApp Business Cloud API (or a BSP such as Interakt, AiSensy or Wati) | Templates, inbound webhook, 24-hour service window |
| Payments | Razorpay (payment links, subscriptions, UPI) | Standard for Indian gyms, webhooks for auto-marking paid |
| File storage | Cloudflare R2 or AWS S3 | Progress photos, invoices as PDF |
| PDF | @react-pdf/renderer | Invoices and printable diet plans |
| Hosting | Web on Vercel; worker, Postgres and Redis on Railway or Render (or one VPS with Docker Compose) | Cheap start, easy to scale |
| Monitoring | Sentry + a simple `AgentRun` log table | Catch errors in agents and webhooks |
| Testing | Vitest (unit), Playwright (end-to-end) | Engine maths and key flows tested |

## System architecture

The web app handles people clicking; the worker handles everything that happens on a schedule or from a webhook. Both share the same database and packages.

```
 Member phone (PWA)   Owner / Trainer browser        Member WhatsApp
        |                      |                            |
        v                      v                            v
 +---------------------------------------------+   +---------------------+
 | apps/web (Next.js)                          |   | Meta WhatsApp Cloud |
 | pages, API routes, server actions, auth     |   | API (templates,     |
 | /api/webhooks/razorpay  /api/webhooks/whatsapp <- inbound webhook)   |
 +---------------------------------------------+   +----------^----------+
        | enqueue jobs         | read/write                   | send
        v                      v                              |
 +--------------+       +------------+                        |
 | Redis/BullMQ |<----->| PostgreSQL |                        |
 +--------------+       +-----^------+                        |
        | jobs                |                               |
        v                     |                               |
 +-----------------------------------------------------+      |
 | apps/worker                                         |------+
 | Scheduler (cron) -> Agent Orchestrator              |
 | OnboardingAgent  PlanAgent  DailyCoachAgent         |
 | BillingAgent  PlanSuggestionAgent  RetentionAgent   |
 | ChatRouterAgent                                     |
 | uses: core (maths), ai (DeepSeek), messaging, payments
 +-----------------------------------------------------+
        |
        v
   DeepSeek API (OpenAI-compatible)
```

Key rules:

- Webhooks (Razorpay, WhatsApp) only verify the signature, store the event and enqueue a job. The worker does the real work, so webhooks answer in under 1 second.
- Every job is idempotent (safe to run twice), keyed by member + job type + date.
- The LLM never touches the database directly. It calls typed tools (for example `logFood`, `getTodayPlan`) that the orchestrator runs after Zod validation.

## Data model

About 25 Prisma models. Every table has `id` (cuid), `gymId`, `createdAt` and `updatedAt`. Lives in `packages/db/prisma/schema.prisma`.

| Group | Model | Key fields |
|---|---|---|
| People | User | phone (unique), email, name, role (OWNER, TRAINER, MEMBER), status, locale (en, hi) |
| People | MemberProfile | userId, dob, sex, heightCm, startWeightKg, goal (FAT_LOSS, MUSCLE_GAIN, RECOMP, ENDURANCE, GENERAL), activityLevel, experience (BEGINNER, INTERMEDIATE, ADVANCED), dietType (VEG, EGG, NON_VEG, VEGAN, JAIN), allergies[], cuisinePrefs[], medicalFlags[], injuries[], trainingDays[], preferredTime, foodBudget, assignedTrainerId |
| People | HealthScreening | memberId, parqAnswers (json), needsDoctorClearance, clearedAt, reviewedById |
| People | Consent | userId, type (WHATSAPP_MARKETING, WHATSAPP_UTILITY, HEALTH_DATA, AI_COACH), granted, grantedAt, revokedAt, source |
| Tracking | BodyMetric | memberId, date, weightKg, bodyFatPct, waistCm, chestCm, hipCm, armCm, photoUrl |
| Tracking | FoodLog | memberId, date, mealSlot, rawText, items (json: name, qty, unit, kcal, protein, carbs, fat), totalKcal, source (APP, WHATSAPP, AI) |
| Tracking | FoodItem | name, aliases[], per100g kcal/protein/carbs/fat, typicalServing (json), isIndian |
| Tracking | WaterLog | memberId, date, ml |
| Tracking | WorkoutLog | memberId, date, planDayId, sets (json: exerciseId, reps, weightKg, rpe), durationMin, completed |
| Tracking | Attendance | memberId, checkInAt, method (QR, MANUAL) |
| Plans | Exercise | name, muscleGroup, equipment, level, formCues[], commonMistakes[], videoUrl, contraindications[] |
| Plans | WorkoutPlan | memberId, weekStart, split, status (DRAFT, APPROVED, ACTIVE, ARCHIVED), generatedBy (ENGINE, AI, TRAINER), approvedById |
| Plans | WorkoutDay | planId, dayOfWeek, focus, exercises (json: exerciseId, sets, reps, restSec, notes) |
| Plans | NutritionTarget | memberId, from, bmr, tdee, kcalTarget, proteinG, carbsG, fatG, waterMl |
| Plans | DietPlan | memberId, weekStart, status, approvedById |
| Plans | DietDay | dietPlanId, dayOfWeek, meals (json: slot, dish, items, kcal, macros, swapOptions) |
| Billing | MembershipPlan | name, durationDays, priceInr, includesPT, isActive, sortOrder |
| Billing | Subscription | memberId, planId, startDate, endDate, status (ACTIVE, DUE, OVERDUE, EXPIRED, PAUSED), autoRenew |
| Billing | Invoice | subscriptionId, number, amountInr, gstInr, dueDate, status (DUE, PAID, OVERDUE, VOID), paymentLinkUrl |
| Billing | Payment | invoiceId, provider (RAZORPAY, CASH, UPI_MANUAL), providerRef, amountInr, paidAt |
| AI and messaging | ChatThread / ChatMessage | memberId, channel (APP, WHATSAPP), role, content, toolCalls (json), tokensIn, tokensOut |
| AI and messaging | AgentRun | agent, memberId, trigger, input (json), output (json), status, error, costUsd, startedAt, finishedAt |
| AI and messaging | OutboundMessage | memberId, templateName, category (UTILITY, MARKETING, AUTH, SERVICE), payload, waMessageId, status (QUEUED, SENT, DELIVERED, READ, FAILED), costInr |
| AI and messaging | WhatsAppTemplate | name, category, language, body, variables[], metaStatus (PENDING, APPROVED, REJECTED) |
| AI and messaging | MemberMessagingPrefs | memberId, dailyPlanTime, quietHoursStart, quietHoursEnd, language, pausedUntil |
| Admin | Lead | name, phone, source, status, trialDate, notes |
| Admin | AuditLog | actorId, action, entity, entityId, diff (json) |

## Diet and workout plan engine

Numbers come from code, words come from AI: `packages/core` computes calories, macros and the workout split deterministically, and DeepSeek only picks dishes, writes explanations and personalises the wording.

**Step 1 - Calorie target (Mifflin-St Jeor).** W = weight in kg, H = height in cm, A = age in years.

```
BMR male   = 10W + 6.25H - 5A + 5
BMR female = 10W + 6.25H - 5A - 161
TDEE = BMR x activity factor (1.2, 1.375, 1.55, 1.725, 1.9)
```

| Goal | Calorie target | Protein | Fat | Carbs |
|---|---|---|---|---|
| Fat loss | TDEE minus 15-20% (max 500 kcal deficit) | 2.0 g per kg | 25% of kcal | the rest |
| Muscle gain | TDEE plus 10% (about 250-300 kcal) | 1.8 g per kg | 25% of kcal | the rest |
| Recomposition | TDEE minus 5-10% | 2.0 g per kg | 25% of kcal | the rest |
| Endurance / general | TDEE | 1.4-1.6 g per kg | 25-30% of kcal | the rest |

Safety floors: never below 1,200 kcal (women) or 1,500 kcal (men) and fat never below 0.6 g per kg without trainer approval. Water target is 35 ml per kg body weight.

**Step 2 - Workout split** by training days and experience:

| Days per week | Beginner | Intermediate / advanced |
|---|---|---|
| 2-3 | Full body A/B | Full body A/B/C |
| 4 | Upper / lower | Upper / lower (strength + hypertrophy) |
| 5-6 | Full body + cardio days | Push / pull / legs |

The engine fills each day from the `Exercise` library by muscle group, equipment the gym owns, level, and excludes exercises whose `contraindications` match the member's `injuries`. Double progression: when all sets hit the top of the rep range, add 2.5 kg (upper) or 5 kg (lower) next week. Fat-loss members get 2-3 cardio sessions (zone 2, 20-40 min).

**Step 3 - Meal plan.** Seed a library of about 200 common Indian dishes with nutrition per serving, using IFCT 2017 (NIN) values. DeepSeek picks dishes that fit diet type, cuisine, budget and allergies and returns JSON. The engine then scales portions so each day lands within 5% of the calorie target and 10% of protein. Each meal gets 2 swap options.

**Step 4 - Weekly re-plan (every Sunday night).** Compare actual weight change to expected. Fat loss should run about 0.5-1% of body weight per week. If weight is flat for 2 weeks with good logging, cut 100-150 kcal. If losing faster than 1% for 2 weeks, add 100-150 kcal. Adjust workout volume from completion rate.

**Trainer review.** New plans are created as DRAFT. The owner chooses in settings: auto-approve, or trainer approves before the member sees it. Members with any medical flag always need trainer approval.

## AI coach chat and calorie tracker (DeepSeek)

The chatbot is free for members; the gym pays DeepSeek per token (a few hundred rupees a month at small-gym scale). One shared chat engine serves both the in-app chat and WhatsApp.

**Client setup** (`packages/ai`): use the `openai` npm SDK with `baseURL = https://api.deepseek.com` and `DEEPSEEK_API_KEY`. Keep model names in env vars: a fast cheap model (currently `deepseek-v4-flash`) for chat and food parsing, and the stronger model (currently `deepseek-v4-pro`) for weekly plan generation. Check the live model list on the DeepSeek pricing page before launch.

**Tools the AI can call** (function calling, each validated with Zod before running):

| Tool | What it does |
|---|---|
| `getMemberContext` | Profile, goal, today's targets, what is eaten so far today |
| `getTodayPlan` | Today's workout and meals |
| `logFood(text, mealSlot)` | Parses "2 roti, 1 bowl dal, salad" into items, matches `FoodItem`, saves `FoodLog`, returns kcal left today |
| `logWater(ml)` / `logWeight(kg)` | Quick trackers |
| `logWorkout(sets)` | Saves sets and reps against today's plan |
| `swapMeal(slot, reason)` | Picks a replacement from the swap options or dish library at similar kcal |
| `getExerciseForm(name)` | Returns form cues, common mistakes and video link from the `Exercise` library |
| `getFeeStatus` | Next due date, amount, payment link |
| `handoffToTrainer(reason)` | Flags the chat for a human and tells the member a trainer will reply |

**Calorie tracker logic:** the LLM only splits text into items and quantities ("2 roti", "1 katori dal"). Calories are looked up from `FoodItem` and multiplied in code. Unknown foods get an AI estimate marked `estimated: true` and are shown to admin to add to the library. Daily summary: eaten vs target, protein vs target, water, a nudge for the next meal.

**System prompt rules** (store in `packages/ai/prompts/coach.md`):

- You are the coach of `<gym name>`. Be short, friendly, Hinglish if the member writes Hinglish.
- Use tools for any number; never invent calories, prices or dates.
- No medical diagnosis, no supplements or drugs advice beyond basic protein and creatine info, no diets under the safety floor.
- Chest pain, dizziness, fainting, injury, pregnancy, eating-disorder signs or self-harm signs: stop coaching, give a short safe reply, call `handoffToTrainer`, and suggest a doctor or helpline.
- Stay on fitness, food, the gym and fees. Politely decline anything else.

**Cost controls:** keep the system prompt and member context as a stable prefix so DeepSeek's context cache hits; summarise chat history after 20 messages; cap each member at about 40 AI messages per day; log tokens and cost per call in `ChatMessage` and `AgentRun`; show monthly AI spend on the admin dashboard.

**Optional later:** food photo logging, only if the chosen DeepSeek model supports image input at that time (otherwise use a separate vision model).

## Agent workflows

Seven agents run in `apps/worker`. The scheduler decides when and for whom (plain code); each agent gathers the member's data, asks DeepSeek to personalise the message, checks guardrails, then sends through WhatsApp. Every run is saved in `AgentRun`.

| Agent | Trigger | What it does | WhatsApp output |
|---|---|---|---|
| OnboardingAgent | Member signs up or admin adds a member | Sends welcome, collects missing profile fields over WhatsApp, runs PAR-Q, computes targets, asks PlanAgent for first plan, books an intro session with the trainer | Welcome template, then profile questions in the service window |
| PlanAgent | First plan; every Sunday 21:00; trainer clicks Regenerate | Runs engine (targets, split), asks DeepSeek for dishes and notes, validates JSON, saves DRAFT, notifies trainer or auto-approves | "Your plan for this week is ready" + link |
| DailyCoachAgent | Every day at the member's `dailyPlanTime` (default 06:30) | Builds today's workout and meals, adds one personalised tip based on yesterday's logs and streak | Daily plan message; evening 20:30 check-in if nothing logged |
| BillingAgent | Daily 10:00 scan of subscriptions | Creates invoice + Razorpay link 5 days before due; reminders at 3 days before, on due date, 3 and 7 days overdue; marks EXPIRED after grace period; sends receipt when paid | Fee reminder and receipt templates (utility) |
| PlanSuggestionAgent | 10 days before renewal; after 30 days of good attendance | Recommends the best membership plan from attendance, goal and spend (see Fees section) | Renewal offer (marketing template, only with marketing consent) |
| RetentionAgent | Daily scan: no check-in for 5 days, or no logs for 3 days | Sends a friendly nudge; after 10 days flags member as at-risk to the trainer | Nudge template; trainer gets a dashboard alert |
| ChatRouterAgent | Every inbound WhatsApp message | Classifies intent (food log, question, fee, plan change, complaint, emergency), routes to the coach chat tools or to a human | Free-form replies inside the 24-hour window |

**Orchestrator loop** (`apps/worker/src/agents/runAgent.ts`):

```
runAgent(agentName, memberId, trigger):
  1. load context -> profile, targets, plan, last 7 days logs, fee status, prefs, consents
  2. guard        -> skip if paused, no consent, quiet hours, already sent today (idempotency key)
  3. compute      -> deterministic numbers from packages/core
  4. personalise  -> DeepSeek call with tools + JSON schema output
  5. validate     -> Zod parse; check kcal/macros match engine within 5%; safety word filter
  6. send         -> packages/messaging picks template vs free-form (24h window check)
  7. record       -> AgentRun + OutboundMessage, cost, status; retry 3x with backoff on failure
```

**Scheduling:** one BullMQ repeatable job per agent type runs every 15 minutes and picks members whose local send time falls in that slot. All times are Asia/Kolkata unless the gym sets otherwise.

**Human in the loop:** admin can pause any agent globally or per member, preview the next message, and see a log of every message sent. Trainers get a queue of chats handed off by the AI.

## WhatsApp integration

Use the official WhatsApp Business Cloud API (directly from Meta, or through a BSP like Interakt, AiSensy or Wati). Unofficial WhatsApp Web automation libraries get numbers banned, so do not use them.

**Setup checklist (client must do some of these):**

1. Meta Business account, business verification with GST or shop documents.
2. A dedicated phone number not already used on the normal WhatsApp app.
3. Create a Meta app, add WhatsApp, generate a permanent System User token.
4. Set the webhook URL `/api/webhooks/whatsapp` with a verify token; check the `X-Hub-Signature-256` header with the app secret on every call.
5. Submit message templates for approval (list below) in English and Hindi.

**How billing works:** Meta charges per delivered template message, priced by category and country. Replies and utility templates sent within 24 hours of the member's last message are free. Marketing templates cost roughly 7.5 times a utility one in India, so fee reminders must be approved as utility.

**Cost trick:** the evening check-in asks the member to reply ("Reply DONE if you trained today"). A reply opens a new 24-hour window, so the next morning's plan can often go as a free reply. `packages/messaging` must check `lastInboundAt` and choose free-form vs template automatically.

| Template | Category | Variables |
|---|---|---|
| `otp_login` | Authentication | code |
| `welcome_member` | Utility | name, gym, trainer, app link |
| `daily_plan` | Utility (Meta may re-categorise) | name, workout focus, meal summary, link |
| `evening_checkin` | Utility | name, kcal logged, kcal target |
| `weekly_plan_ready` | Utility | name, week, link |
| `fee_due_soon` | Utility | name, plan, amount, due date, pay link |
| `fee_due_today` / `fee_overdue` | Utility | name, amount, days overdue, pay link |
| `payment_receipt` | Utility | name, amount, valid till, invoice link |
| `renewal_offer` | Marketing | name, suggested plan, saving, link |
| `we_miss_you` | Marketing | name, days away |

**Rules in code:** send nothing without a WhatsApp consent record; respect quiet hours (21:30-06:00 default); handle STOP / PAUSE / START keywords; max 3 proactive messages per member per day; track delivery and read status from webhook events; watch the number's quality rating and pause marketing if it drops.

## Fees, payments and plan suggestions

The owner sets all plan names and prices in the admin panel; nothing is hard-coded.

**Subscription lifecycle:**

1. Admin or member picks a `MembershipPlan`; a `Subscription` and the first `Invoice` are created.
2. Member pays by Razorpay payment link (UPI, card, net banking) or pays cash at the desk, which admin records as `CASH`.
3. The Razorpay webhook (`payment_link.paid`, signature verified) marks the invoice PAID, extends `endDate`, and BillingAgent sends the receipt with a PDF invoice.
4. Five days before `endDate`, the next invoice is created and reminders start.
5. After a grace period the owner sets (default 7 days), status becomes EXPIRED and QR check-in is blocked with a "please renew" screen.
6. Freeze: member or admin can pause a subscription for set days (for travel or illness); end date moves forward.

Add 18% GST on invoices if the gym is GST-registered (owner setting), with GSTIN on the PDF. Confirm the GST treatment with the client's accountant.

**Plan suggestion rules** (PlanSuggestionAgent; savings calculated in code, AI only writes the message):

| Situation | Suggestion |
|---|---|
| Monthly plan, 12+ visits a month for 2 months | Quarterly or half-yearly, showing the rupee saving vs paying monthly |
| Quarterly plan, steady attendance | Annual plan with the saving |
| Fat-loss or muscle-gain goal, progress below target for 4 weeks | Personal-training add-on or a trainer review session |
| Fewer than 6 visits a month | No upsell; suggest a freeze, an off-peak plan, or a check-in call from the trainer |
| Renewal due, member was inactive | Short "welcome back" offer if the owner enables offers |

The owner can switch each rule on or off and set a discount, and every suggestion shows on the admin dashboard before or after it is sent (owner's choice).

## Safety, privacy and compliance

- **Data protection (India DPDP Act, 2023):** clear privacy notice at sign-up, separate consent checkboxes for health data, AI coaching, WhatsApp utility and WhatsApp marketing; members can download or delete their data from settings; record every consent in `Consent`. Have the client's lawyer review the notice.
- **Medical safety:** PAR-Q questionnaire at onboarding; any "yes" (heart condition, chest pain, dizziness, pregnancy, recent surgery, diabetes, high BP) sets `needsDoctorClearance` and forces trainer approval of plans. Show a visible disclaimer: the app is general fitness guidance, not medical advice.
- **Minors:** members under 18 need a guardian's consent and get no calorie deficit plans; trainer approval always.
- **AI guardrails:** safety floors on calories, a blocked-topics list, emergency keyword detection with trainer handoff, and every AI plan checked against engine numbers before it is saved.
- **Access control:** role-based checks in every API route and server action (members see only their own data; trainers only assigned members; owner everything). Use a single `requireRole()` helper and test it.
- **Security:** verify Razorpay and WhatsApp webhook signatures; rate-limit login OTP (5 per hour per number) and chat; encrypt medical fields at rest (Prisma field encryption or pgcrypto); keep secrets only in env vars; HTTPS everywhere; daily database backups; `AuditLog` on plan, fee and role changes.
- **Data region:** host the database in an Indian region (for example AWS Mumbai) where possible, and send DeepSeek only what each call needs (first name, goal, numbers), never phone numbers or medical notes.

## Repo structure

```
fitcore-gym/
  PLAN.md CLAUDE.md README.md .env.example docker-compose.yml turbo.json
  apps/
    web/                    # Next.js
      app/(public)/         # landing, pricing, enquiry form, login
      app/(member)/         # today, plan, log, chat, progress, fees, profile
      app/(trainer)/        # members, plan review, chat queue, alerts
      app/(admin)/          # dashboard, members, plans and prices, invoices, templates, agents, settings
      app/api/webhooks/     # razorpay, whatsapp
      app/api/...           # REST endpoints used by the PWA
    worker/                 # Node + BullMQ
      src/scheduler.ts
      src/agents/           # onboarding, plan, dailyCoach, billing, planSuggestion, retention, chatRouter
      src/jobs/             # sendMessage, generatePlan, processPayment, inboundMessage
  packages/
    db/                     # prisma schema, migrations, seed (exercises, Indian dishes, demo gym)
    core/                   # BMR/TDEE, macros, split builder, portion scaler, plan rules, savings calc
    ai/                     # DeepSeek client, prompts/, tools/, zod schemas, cost logging
    messaging/              # WhatsApp client, templates, 24h-window logic, consent + quiet hours
    payments/               # Razorpay client, invoice numbering, PDF invoice
    shared/                 # types, constants, date utils (Asia/Kolkata)
  e2e/                      # Playwright tests
```

Environment variables are listed in `.env.example`.

## Build phases

About 6-8 weeks for one developer using Claude Code. Each phase ends with a demo to the client.

### Phase 0 - Foundation (2-3 days)

Done when `pnpm dev` runs web + worker and the database has seed data.

> Read PLAN.md and CLAUDE.md. Build Phase 0 only. Create the pnpm + Turborepo monorepo exactly as in "Repo structure". Set up Next.js (App Router, TS strict, Tailwind, shadcn/ui), the worker app with BullMQ, docker-compose for Postgres and Redis, ESLint, Prettier, Vitest. Write the full Prisma schema from the "Data model" section, run the first migration, and write a seed script with: a demo gym, owner, 2 trainers, 10 members with varied profiles, 4 membership plans, 60 exercises with form cues and contraindications, and 200 Indian dishes with nutrition per serving. Add .env.example. Plan first, then implement, then run lint, typecheck and tests.

### Phase 1 - Auth, roles and onboarding (4-5 days)

Done when a new member can sign up by phone OTP and complete the profile.

> Build Phase 1 from PLAN.md: Auth.js with phone OTP (OTP sender interface with a console provider for dev, WhatsApp auth template and MSG91 providers for prod), email+password for staff, role-based layouts and a tested requireRole() helper. Build the member onboarding wizard (6 steps: basics, body, goal and activity, diet and allergies, medical and injuries with PAR-Q, schedule and consents). Save MemberProfile, HealthScreening and Consent. Mobile-first UI. Add Playwright test for the full onboarding flow.

### Phase 2 - Admin, memberships and fees (5-6 days)

Done when the owner can add plans, assign members and collect payment.

> Build Phase 2 from PLAN.md: admin pages for members (list, search, filter by status), membership plans CRUD, subscriptions, invoices with GST setting and PDF, cash payment entry, freeze, dues list. Integrate Razorpay payment links in packages/payments and the verified webhook at /api/webhooks/razorpay that enqueues a processPayment job; the worker marks invoices paid and extends subscriptions idempotently. Add QR check-in (gym shows a rotating QR; member scans in the PWA) and block expired members.

### Phase 3 - Plan engine (5-6 days)

Done when every seed member has targets, a workout week and a diet week.

> Build Phase 3 from PLAN.md: in packages/core implement BMR/TDEE, goal targets with safety floors, macro split, water target, workout split builder using the Exercise library and injuries, double progression, portion scaler for meals, and the weekly re-plan rules. 100% unit-test coverage for packages/core. Add member pages: Today (workout + meals), Week plan, and trainer plan review (approve, edit, regenerate).

### Phase 4 - Trackers and AI coach chat (6-7 days)

Done when a member can type "2 roti dal sabzi" and see calories left.

> Build Phase 4 from PLAN.md: food, water, weight, measurement and workout logging UI with progress charts (Recharts). In packages/ai build the DeepSeek client (openai SDK, base URL from env), the tool definitions from the "AI coach chat" table with Zod validation, the coach system prompt, cost logging, history summarisation and per-member daily limits. Use the engine for all numbers; the LLM only parses food text into items. Add the in-app chat page with streaming replies. Add PlanAgent's AI dish selection on top of the Phase 3 engine, with JSON schema output and validation.

### Phase 5 - WhatsApp and agents (7-8 days)

Done when the seed members receive daily plans and fee reminders on a test WhatsApp number.

> Build Phase 5 from PLAN.md: packages/messaging with the WhatsApp Cloud API client, template registry, 24-hour window check, consent, quiet hours, STOP/PAUSE/START, and delivery status webhooks at /api/webhooks/whatsapp (signature verified). In apps/worker build the scheduler and runAgent orchestrator exactly as in "Agent workflows", then the 7 agents. Inbound WhatsApp messages go through ChatRouterAgent to the same chat engine as the app. Add an admin Agents page: on/off per agent, preview next message for a member, AgentRun log, cost per day. Add a DRY_RUN mode that logs messages instead of sending.

### Phase 6 - Dashboards and polish (4-5 days)

Done when the owner signs off on the dashboard.

> Build Phase 6 from PLAN.md: owner dashboard (active members, revenue this month, dues, renewals in 7 days, attendance trend, at-risk members, AI and WhatsApp spend), trainer alerts, leads page with trial booking and WhatsApp follow-up, Hindi language toggle, PWA install and offline Today page, empty states and loading skeletons.

### Phase 7 - Hardening and launch (4-5 days)

Done when production is live and the first 20 real members are onboarded.

> Build Phase 7 from PLAN.md: security review of all routes for role checks, rate limits, field encryption for medical data, Sentry, structured logs, database backups, data export and delete for members, privacy notice and disclaimer pages. Write Playwright tests for: onboarding, payment webhook, daily plan job, chat food log, fee overdue flow. Write deployment docs for Vercel + Railway and a runbook for common issues.

## Testing, deployment and running costs

For about 200 active members, expect roughly Rs 3,000-10,000 a month. These are planning estimates; confirm against live rate cards before quoting the client.

| Item | Assumption | Approx. monthly cost |
|---|---|---|
| Hosting (web + worker + Postgres + Redis) | Vercel Pro + Railway, or one 4 GB VPS | Rs 1,500-4,000 |
| DeepSeek API | 200 members, about 3 chats a day each, plus weekly plans; context caching on | Rs 900-3,500 |
| WhatsApp templates | About 6,000 proactive messages; many become free replies via the 24-hour window | Rs 900-5,000 |
| Razorpay | Per-transaction fee on online payments | Around 2% of collections (check current rate) |
| Domain, email, Sentry free tier | - | Rs 100-300 |

For reference, marketing templates in India cost about $0.0118 (Rs 0.86) each, and utility ones far less (InstantDM, Oct 2026). DeepSeek's fast model has been listed from $0.14 per million input tokens (Apidog), but newer listings show peak and off-peak rates, so read the official pricing page before launch.

**Testing:** unit tests on all of `packages/core` (maths must be exact); contract tests for every LLM tool with recorded responses; Playwright end-to-end for onboarding, payment, chat food log, daily plan and overdue flows; a `DRY_RUN` week with the owner's and trainers' own phone numbers before members get any message.

**Deployment:** `main` branch auto-deploys to production, `dev` to a staging environment with a separate WhatsApp test number and Razorpay test keys. Run Prisma migrations in CI before deploy. Nightly database backup kept for 14 days.

**Launch steps:** import existing members from the client's Excel or register; onboard staff first; send members a WhatsApp opt-in link; run 2 weeks with trainer approval of every plan; then switch on auto-approve for members without medical flags.

## Open questions for the client

- [ ] How many members now, and any plan for more branches?
- [ ] Membership plan names, prices, PT add-on price, grace period and freeze rules?
- [ ] Is the gym GST-registered (GSTIN on invoices)?
- [ ] Existing member data to import (Excel, register, other software)?
- [ ] Should trainers approve every AI plan, or only flagged members?
- [ ] Languages: English only, or English + Hindi (or a regional language)?
- [ ] Which phone number for WhatsApp, and are business verification documents ready?
- [ ] Equipment list, so workouts only use what the gym has?
- [ ] Logo, colours and gym name for branding?
- [ ] Monthly budget for running costs (AI, WhatsApp, hosting)?

## Sources

- DeepSeek Models and Pricing
- DeepSeek V4 API pricing, Apidog
- Pricing on the WhatsApp Business Platform, Meta
- WhatsApp API pricing in India, Interakt
- WhatsApp Business API pricing 2026, InstantDM
