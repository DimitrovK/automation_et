# CLAUDE.md

Guidance for AI assistants and contributors working in this repo (ExtraTime
staff admin, Next.js 16 App Router). Setup and env vars are in `README.md`.

@AGENTS.md

`AGENTS.md` is written by `next dev` (Next's managed agent-rules block) and is
gitignored on purpose: it is generated per Next version. For Next 16 APIs read
`node_modules/next/dist/docs/` rather than relying on memory.

## Rules

- **pnpm only.** `pnpm-lock.yaml` is the deploy contract: Vercel and CI run
  `pnpm install --frozen-lockfile`. Never run `npm install` (it creates a
  `package-lock.json` Vercel never reads; that silently stopped deploys once).
  After any dependency change run `pnpm run check-lockfile`.
- **Trunk is `production`.** There is no `main`. Branch off `production`, PR
  into `production`.
- **Merging deploys.** Vercel project `automation-extratime-world` deploys
  every merge to `production`; PRs get a preview build. CI
  (`.github/workflows/ci.yml`) runs the lockfile check, frozen install,
  typecheck, reporting-surface lint (`lint:reports`), tests and a build on
  every PR.
- **The pre-commit hook runs the full suite** (lint-staged, lockfile check,
  `check-types:app`, `vitest run`). Expect a slow commit; never bypass it with
  `--no-verify`.
- **No secrets in `NEXT_PUBLIC_*`.** `DISCORD_BOT_TOKEN` is server-only;
  `lib/__tests__/no-public-secrets.test.ts` guards it. Where each secret lives
  and how to rotate it: `docs/secrets.md` in FootballExtraTime/App.
- Issues are filed in FootballExtraTime/App, not here.

## Checks before a PR

```bash
pnpm run check-types:app
pnpm lint
pnpm run test:run
pnpm build   # when you touched routing, config or dependencies
```
