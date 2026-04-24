# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Project: MotoGestion

A complete French-language management web app for a small Haitian motorcycle rental business. The owner buys motorcycles, assigns them to drivers (chauffeurs), and tracks daily payments (1000 gourdes/day, Sundays excluded), expenses, and reports.

### Artifacts
- `artifacts/api-server` — Express API exposing all business endpoints (drivers, motorcycles, assignments, payments, expenses, dashboard)
- `artifacts/moto-manager` — React + Vite frontend (entry artifact at `/`, French UI)

### Data model (PostgreSQL via Drizzle)
- `drivers` — chauffeur profile (status active/inactive)
- `motorcycles` — fleet (status available/assigned/maintenance/sold)
- `assignments` — pairs a driver with a motorcycle (active flag, daily rate per assignment)
- `payments` — daily rental payments (cash/moncash/natcash/bank/other)
- `expenses` — business expenses by category (maintenance, fuel, parts, insurance, registration, repair, other)

### Key business rules
- Default daily rate: 1000 HTG, Sundays excluded from billing
- `lib/billing.ts` provides `billableDaysBetween(from, to)` excluding Sundays
- Creating an assignment marks the motorcycle as `assigned`; ending it sets it back to `available`
- Driver/motorcycle balances and dashboard summaries are computed live from `payments` and active `assignments`

### Authentication
- Presentation-only sign-in at `/connexion` using a `motogestion_authed` localStorage flag (no real auth)

### Useful endpoints (under `/api`)
- `GET /dashboard/summary` — global KPIs
- `GET /dashboard/today` — today's expected vs collected per driver
- `GET /dashboard/revenue-trend` — last 30 days revenue + expenses
- `GET /dashboard/recent-activity` — combined feed of payments/expenses/assignments
- `GET /dashboard/top-drivers` — top drivers in the last 30 days
