# Chess Football

A chess-rules strategy game on a football pitch. Move pieces using chess movement rules and score goals. Available as both a web app and a native mobile app (Google Play ready).

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Mobile: Expo (React Native) with react-native-webview

## Where things live

- `artifacts/chess-football/` — Web app (React + Vite), game served at `/`
- `artifacts/chess-football-mobile/` — Mobile app (Expo), Google Play ready
  - `app/index.tsx` — Native home screen (team kits, stats, play button)
  - `app/game.tsx` — Full-screen WebView with bundled game HTML
  - `app/privacy.tsx` — In-app privacy policy screen
  - `constants/gameHtml.ts` — Auto-generated from attached_assets/chess_football3_1781854525053.html
- `artifacts/api-server/` — Express API; serves `/api/privacy` as public privacy policy URL
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API)
- `lib/db/src/schema/` — Drizzle schema

## Architecture decisions

- Game HTML (353KB) is bundled as a TypeScript string constant in `constants/gameHtml.ts` and loaded via WebView — avoids expo-file-system complexity, works offline.
- `react-native-webview@13.15.0` is pinned to Expo 54 compatible version.
- `/api/privacy` serves the public privacy policy URL required by Google Play.
- Android package name: `com.chessfootball.game`; no permissions requested.
- Privacy policy accurately discloses Google Fonts network requests.

## Product

- Web app: chess-football strategy game playable in browser
- Mobile app: native Expo wrapper with native home screen (team picker, stats), launches bundled game in WebView; designed for Google Play submission

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `node -e "..."` script (see architecture notes) to regenerate `constants/gameHtml.ts` if game HTML is updated.
- Do NOT run `pnpm dev` at workspace root — use workflows.
- After changing `react-native-webview` version, restart the expo workflow.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
