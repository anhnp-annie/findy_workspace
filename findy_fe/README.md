# Findy (frontend)

Next.js 16 (App Router, Cache Components) · TypeScript strict · Tailwind CSS 4 + shadcn/ui · TanStack Query · Zustand · nuqs · react-hook-form + zod · i18next · Jest + RTL + MSW · Playwright.

## Getting started

```bash
nvm use                # Node 24+
npm install
cp .env.example .env.local   # point API_URL at your backend (incl. /api/v1)
npm run dev            # http://localhost:3000 → redirects to /<locale>
```

## Scripts

| Script                               | Purpose                                                                                                                                                |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dev` / `build` / `start`            | Next.js dev server, production build, production server                                                                                                |
| `lint` / `lint:fix`                  | ESLint, zero warnings allowed                                                                                                                          |
| `prettier` / `prettier:fix`          | Check / write formatting                                                                                                                               |
| `type-check`                         | Regenerate route types + `tsc --noEmit`                                                                                                                |
| `test` / `test:ci` / `test:coverage` | Jest (watch / single run / coverage)                                                                                                                   |
| `test:e2e` / `test:e2e:ui`           | Playwright (starts the dev server; `CI=true` builds and runs production). Backend-dependent specs run only with `E2E_USER_EMAIL` / `E2E_USER_PASSWORD` |
| `i18n:check`                         | Every locale has the same keys for every namespace                                                                                                     |

## Structure

```
src/
  app/                          # routes (no locale segment): home, products (list, [id], new), login
  app/api/health/               # health check
  components/common/            # header, locale switcher
  components/ui/                # shadcn/ui primitives (npx shadcn@latest add <name>)
  features/product/             # types, schemas, api, queries, hooks, store, components, server/
  features/auth/                # backend auth contract, token refresh, session user, AuthGuard, login/logout
  i18n/                         # config, provider, locales/<locale>/<ns>.json, server/
  lib/                          # api-client, query-client, logger/ (server only)
  providers/                    # QueryClient + i18n + nuqs providers
  test-utils/                   # renderWithProviders, MSW server/handlers/fixtures
  env.ts                        # validated env vars (@t3-oss/env-nextjs + zod)
  proxy.ts                      # optimistic auth redirects (formerly middleware.ts)
e2e/                            # Playwright specs
scripts/                        # check-i18n.mjs
```

## State management

| State                     | Tool                  | Where                                    |
| ------------------------- | --------------------- | ---------------------------------------- |
| Server data on the client | TanStack Query        | `features/<name>/queries.ts`, `hooks.ts` |
| URL state (filter, page)  | nuqs                  | `features/<name>/search-params.ts`       |
| Global UI state           | Zustand               | `features/<name>/store.ts`               |
| Forms                     | react-hook-form + zod | `features/<name>/schemas.ts`             |

Full conventions: [.claude/rules/nextjs.md](.claude/rules/nextjs.md).

## Auth (backend Bearer JWT, kept in httpOnly cookies by this app)

The backend speaks `Authorization: Bearer <access token>` and returns tokens in the JSON body. Only the **Next server** talks to it; the browser calls this app's own `/api/*` routes, so tokens never reach client JS.

| Step              | What happens                                                                                                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login             | Browser `POST /api/auth/login` → Route Handler calls backend `POST {API_URL}/auth/login`, stores `accessToken` / `refreshToken` in **httpOnly** cookies (Max-Age = token lifetime), returns `{ user }`           |
| API calls         | Browser → `/api/backend/*` (`apiClient`) → Route Handler adds `Authorization: Bearer` from the cookie. On 401 `apiClient` calls `POST /api/auth/refresh` once (single-flight) and retries                        |
| Page requests     | `proxy.ts` checks **cookie presence** only. No `access_token` but a `refresh_token` → server-side refresh (`{ refreshToken }` in the body), both cookies replaced. Guests on `PROTECTED_PATHS` → `/login?next=…` |
| Server Components | `getSessionUser()` calls `GET /auth/me` with the Bearer token — the authoritative check (fails closed if the backend is down); `<AuthGuard>` protects UI                                                         |
| Logout            | `POST /api/auth/logout` → backend revokes the refresh token (best effort), cookies are cleared                                                                                                                   |

Backend contract (`features/auth/config.ts`, paths relative to `API_URL`, e.g. `http://localhost:4000/api/v1`): `POST /auth/login`, `POST /auth/refresh` (body `{ refreshToken }`), `POST /auth/logout`, `GET /auth/me`. Successful responses are `{ success: true, data }`; `readResponse` unwraps them. No CORS setup is needed (the browser never calls the backend).

CSRF: cookies are `SameSite=Lax` and every mutating `/api/*` route accepts only `application/json`. `/api/backend/*` does not expose the backend's `/auth/*` (except `GET /auth/me`).

Protect a page: add its path (without locale) to `PROTECTED_PATHS` and wrap its content in `<Suspense><AuthGuard>…</AuthGuard></Suspense>`.

## i18n (no locale in the URL)

URLs carry no `/vi` or `/en` prefix. The server resolves the locale per request: `NEXT_LOCALE` cookie → `Accept-Language` → default (`getLocale()` in `@/i18n/server`). The root layout stays static; `AppShell` reads the locale inside `<Suspense>` and mounts the providers.

Switching language (`LocaleSwitcher` → `useLocale().changeLocale`) happens in place: the next locale's JSON is lazy-loaded, `i18n.changeLanguage()` re-renders Client Components, and the `LocaleSync` wrapper reacts to `languageChanged` by saving the cookie, updating `<html lang>` and calling `router.refresh()` so Server Components re-render in the new language.

## Not found

- URL that matches no route → `src/app/not-found.tsx` (rendered inside the root layout, localized).
- Resource missing inside a route → call `notFound()` → nearest `not-found.tsx`.

## UI components

shadcn/ui (`base-nova` style, Base UI primitives) lives in `src/components/ui/`. Add more with `npx shadcn@latest add <component>`, then export it from `src/components/ui/index.ts`. Generated files keep shadcn's style; ESLint relaxes style-only rules for that folder.

## Adding a feature

1. Copy the shape of `src/features/product/`.
2. Add routes under `src/app/<feature>/` (no locale segment).
3. Add a namespace to `LIST_NS_I18N` and a JSON file per locale in `src/i18n/locales/`, then run `npm run i18n:check`.
4. Client fetchers go in `api.ts` (`apiClient`, browser → `/api/backend` → backend); Server Component reads go in `server/` (`serverApiClient`, sends the Bearer token).

## Docker

```bash
docker build -t findy_fe .
docker run -p 3000:3000 -e API_URL=https://api.example.com/api/v1 findy_fe
```

Compose lives at the monorepo root (`docker-compose.yml`): `docker compose --profile app up --build` runs Postgres, Redis, Mailpit, the backend and this app (`API_URL=http://be:4000/api/v1`).

The image uses `output: 'standalone'` (enabled by `BUILD_STANDALONE=true` in the Dockerfile) and exposes `/api/health` for health checks.

## Commits

Conventional commits are enforced by commitlint: `feat(product): add filter by status`. Husky runs ESLint + Prettier on staged files.
