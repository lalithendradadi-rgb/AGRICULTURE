# AgriWise

AgriWise is an AI-powered crop advisory assistant for growers to manage farms, generate agronomy plans, diagnose crop health, and get practical field guidance.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the shared API server
- `pnpm --filter @workspace/agriwise run dev` — run the AgriWise web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, Clerk-managed auth variables, and `GEMINI_API_KEY`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 with Clerk middleware and proxy support
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/agriwise/src/App.tsx` — routes, field-desk UI, auth screens, and generated API hook usage
- `artifacts/agriwise/src/index.css` — AgriWise visual language and responsive styling
- `artifacts/api-server/src/routes/agriwise.ts` — dashboard, farm, advisory, diagnosis, and assistant endpoints
- `artifacts/api-server/src/lib/agriwise-ai.ts` — Gemini JSON, chat, and multimodal generation helpers
- `lib/api-spec/openapi.yaml` — API contract source of truth
- `lib/db/src/schema/index.ts` — Drizzle schema for user-owned farms and advisories

## Architecture decisions

- Clerk is the managed authentication provider; public landing and auth pages remain accessible, while field-desk routes and APIs require a signed-in session.
- Farm records carry the Clerk user ID as their owner, and advisory access is scoped through the owning farm.
- Gemini is accessed through the user-provided `GEMINI_API_KEY`; crop diagnosis sends the uploaded image as a native inline image part.
- OpenAPI-first contracts generate the React Query hooks and Zod response validators used by the web app.

## Product

The product includes a public landing page, Clerk sign-in/sign-up, a dashboard, farm CRUD, multi-step AI crop advisories, crop-image diagnosis, and an agronomy assistant chat.

## User preferences

No additional user preferences recorded.

## Gotchas

- Restart the managed API and AgriWise workflows after package, server, or environment changes.
- Use the generated API client contracts; if the OpenAPI spec changes, rerun codegen before changing callers.
- Browser auth uses Clerk's same-origin session cookies; explicit bearer-token wiring is for mobile clients, not this web app.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
