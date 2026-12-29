# Project rules

- Read PLAN.md before any work. Its Status section sets the current scope; build only that.
- TypeScript strict mode everywhere. No `any` unless commented why.
- Calorie, macro and BMI numbers come from the deterministic engine in packages/core, never from the LLM.
- Every LLM call goes through packages/ai (one client, logging, retries, cost tracking).
- Every outbound WhatsApp message goes through packages/messaging and checks consent + quiet hours.
- Write tests for every engine function and every API route.
- Use Prisma migrations; never edit the DB by hand.
- Keep secrets in .env.local; update .env.example when adding a variable.
- After each task: run `pnpm lint && pnpm typecheck && pnpm test`.

## Packages and images

- npm packages come only from the Nexus registry set in .npmrc. Pin exact versions.
- Docker images come only from appsec.docker.equinix.com, pinned by tag and digest.
- Use no other Equinix services (cloud, hosting, databases) for this project.
