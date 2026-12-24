# ExtraTime admin (automation_et)

Staff-only Next.js admin for ExtraTime: footballer/career data management,
reports and analytics, the user hub, question uploads and Discord control. It
talks to the Django API (`api.extratime.world`) and to n8n webhooks
(`n8n.extratime.world`).

## Tech stack

- **Frontend**: Next.js 16 (App Router), React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: the ExtraTime Django REST API (separate repo, FootballExtraTime/App)
- **Deployment**: Vercel, from the `production` branch
- **Automation**: n8n workflows (DimitrovK/n8n_et)

## Getting started

### Prerequisites

- Node.js **22.12 or newer** (`engines.node` in `package.json`; `oxfmt`, pulled
  in by `eslint-plugin-format`, needs it)
- **pnpm** (CI uses pnpm 10). Not npm, not yarn — see below.
- A staff account on the Django backend you point at

### Installation

1. Clone the repository:

   ```bash
   git clone git@github.com:DimitrovK/automation_et.git
   cd automation_et
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

   pnpm, not npm — Vercel installs with `pnpm install --frozen-lockfile`, and
   `pnpm-lock.yaml` is the only tracked lockfile. Installing with npm would
   create a second one that Vercel never reads, which silently stopped
   deploys once already. `pnpm run check-lockfile` (also run by CI and the
   pre-commit hook) catches a drifted lockfile.

3. Create your environment file:

   ```bash
   cp .env.example .env.local
   ```

   and fill in the values (see the table below). `.env.example` holds names
   only; never commit real values.

4. Run the development server:

   ```bash
   pnpm dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_BASE_URL` | Django API base URL | `https://api.extratime.world` |
| `NEXT_PUBLIC_N8N_WEBHOOK_URL` | n8n webhook endpoint | `https://n8n.extratime.world/webhook/footballer-career` |
| `NEXT_PUBLIC_ADMIN_BASE_URL` | Django admin base URL | `https://api.extratime.world/admin/` |
| `DISCORD_BOT_TOKEN` | Bot token for Discord Control (server-only; Sensitive in Vercel, never `NEXT_PUBLIC_`). The same token is used by the backend and the bot — see `docs/secrets.md` in FootballExtraTime/App before rotating it. | — |

## Checks

| Command | What it does |
|---------|--------------|
| `pnpm run check-types:app` | Typecheck gate (`scripts/check-types.mjs`) |
| `pnpm lint` | ESLint |
| `pnpm run test:run` | Vitest, single pass |
| `pnpm run check-lockfile` | Fails if `pnpm-lock.yaml` and `package.json` drifted |
| `pnpm build` | Production build |

The husky pre-commit hook runs lint-staged, the lockfile check, the typecheck
and the **full** Vitest suite, so a commit takes a while. Do not bypass it.
CI (`.github/workflows/ci.yml`) runs the lockfile check, a frozen install,
the typecheck, `lint:reports`, the tests and a build on every PR to
`production`.

## Deployment

`production` is the trunk and the only long-lived branch (there is no `main`).
Vercel project `automation-extratime-world` builds every PR as a preview and
deploys `production` automatically on merge, so **merging a PR deploys the
admin**. There is no manual deploy step; if you ever need one, use
`vercel --prod` from a clean checkout of `production` (Vercel runs
`pnpm build` itself).

## Project structure

```
├── app/          # App Router pages (reports, analytics, user-hub, games, discord-control, …)
├── components/   # React components (ui/ holds shadcn/ui primitives)
├── hooks/        # React hooks
├── lib/          # API clients, config, auth, report helpers (tests in lib/__tests__)
├── scripts/      # check-types / check-lockfile gates
├── types/        # Shared TypeScript types
└── public/       # Static assets
```

## Contributing

1. Branch off `production`: `git checkout -b feat/your-change`
2. Commit (the pre-commit hook runs the whole suite)
3. Push and open a PR against `production`

## License

Private - All rights reserved.
