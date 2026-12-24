# AGENTS.md — PlayedBy

## 1. Scope and permissions

These instructions apply from the project root, which contains `front/` and `back/`. PlayedBy is a game-library and profile tracker. The current user request defines the task; the MVP roadmap is not permission to implement it automatically.

- Inspect, review and plan freely. Edit application code, tests, dependencies, configuration, migrations or directories only when the user explicitly requests that implementation. A discussion or “start with the frontend/backend” is not authorization to edit. Ask if intent is unclear.
- Deliver the smallest complete, independently verifiable outcome. Scope each task to its owning application; when both are requested, verify their interaction.
- Preserve existing user changes. Do not introduce unrelated features, dependencies, formatting or architectural changes.

## 2. Project architecture

```text
playedby/
├── AGENTS.md
├── front/                  # Next.js web application
│   └── src/
│       ├── app/            # App Router routes
│       ├── components/     # Shared UI, when needed
│       └── lib/            # Shared helpers, when needed
└── back/                   # NestJS REST API
    ├── src/
    │   ├── main.ts
    │   ├── app.module.ts
    │   └── modules/        # Domain modules
    ├── prisma/
    │   ├── schema.prisma
    │   └── migrations/
    └── test/               # API end-to-end tests
```

Each application owns its `package.json`, dependencies, environment configuration and scripts. Run commands from the owning application; use the package manager indicated by its lockfile. Do not import source code or generated types across the `front/` and `back/` boundary. The frontend consumes explicit backend REST contracts over HTTP through a configurable API base URL.

| Area | Technology / responsibility |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui. TanStack Query when client mutations or refetching benefit from it. |
| Backend | NestJS REST API; authentication, account linking, catalog lookups, library mutations and synchronization. |
| Database | PostgreSQL + Prisma; backend owns schema, migrations, constraints and server-side session storage. |
| Providers | IGDB for catalog search and metadata; Steam Web API for visible ownership, playtime and achievements. Provider secrets stay on the backend. |

### Frontend

- Use the standard Next.js `front/src/app/` structure. Do not add a separate `pages/` layer. Use `layout.tsx` and `page.tsx`; place routes at their URL paths (e.g. `catalog/page.tsx`, `library/page.tsx`, `u/[username]/page.tsx`). Render screens in their route pages. Add `loading.tsx` and `error.tsx` where appropriate.
- Colocate route-specific components and helpers with their page. Move genuinely shared code to `src/components/` or `src/lib/`. Map `@/*` to `src/*`.
- Default to Server Components, including public profiles. Use Client Components (`'use client'`) for interactivity or browser APIs: search, filters, forms, etc.
- Fetch profile data from the backend API. Forward session credentials only to the project API when needed; never put personalized responses in shared caches.

### Backend

- Organize by domain in `back/src/modules/`. Colocate controller, service, module and transport DTOs, e.g. `library/library.controller.ts`, `library/library.service.ts`, `library/library.module.ts`, `library/dto/update-play-status.dto.ts`.
- Controllers handle HTTP input, output and delegation; services own use cases and transaction boundaries. Isolate provider-specific APIs and payload mapping in adapters, e.g. `modules/integrations/steam/steam.client.ts`. Share providers through Nest module exports and dependency injection.
- Keep bootstrap in `src/main.ts` and module composition in `src/app.module.ts`. Version Prisma SQL migrations next to `prisma/schema.prisma`.
- Colocate unit tests with their subjects. Place API end-to-end tests in `back/test/`. Do not expose generated Prisma types as frontend contracts.

#### Backend endpoint workflow

Work through one endpoint at a time, from the HTTP request down to data access. Follow this order when planning, explaining and implementing every backend endpoint. Reuse existing layers and add only what the endpoint needs.

1. Review middleware, guards, inbound interceptors and pipes in that order. Check existing global protections, access rules and input validation.
2. Define the controller route, HTTP inputs, response and status codes. Delegate the operation to the service.
3. Implement the service's business rules and transaction boundaries. Call provider adapters here when needed.
4. Implement repository queries and writes required by the service.
5. Trace the response through outbound interceptors and check exception handling. Verify success and the most likely failure through the HTTP endpoint before moving on.

For Steam authentication, keep sign-in, linking and callback routes in the existing `AuthController`. Keep `SteamAuthService`, the OpenID provider and Steam-specific repositories in `modules/auth/steam/`.

## 3. Development workflow

### Git

- `main`: releases only. `dev`: integration of completed tasks. Never make task commits directly on either branch.
- Run Git from the repository that owns the affected files; resolve its root using `git rev-parse --show-toplevel` from the application directory.

For every independently verifiable task:

1. Inspect `git status --short --branch`, current branch, upstream and staged changes. Preserve existing work, including unrelated staged hunks.
2. Reuse an existing task branch. Otherwise update local `dev` from `origin/dev` with a fast-forward pull and create a dedicated branch from it, e.g. `feat/auth`, `fix/session-expiry`, `docs/git-workflow`. If switching branches or updating `dev` would overwrite work, stop and report the blocker.
3. Identify the observable result. Inspect relevant implementation, lockfile, migrations and package scripts before implementing.
4. Run relevant checks and verify behavior (see section 6). Fix failures introduced by the task.
5. Stage only task-owned files or hunks. Review the staged diff and run `git diff --cached --check`. Isolate unrelated staged work without discarding it. Exclude credentials and local environment files.
6. Commit with a concise English message, e.g. `feat(library): persist wishlist selections`. Include the related migration and regression test when applicable.
7. **Push immediately after each task commit, before starting another task.** Push to the configured upstream; for a new branch use `git push -u <remote> <branch>`. Confirm success, then integrate the verified task branch into `dev` using the repository's normal workflow. Never force-push shared history or bypass branch protection. Update `main` from `dev` only for releases.

If a remote is unavailable, access is denied, or push/integration fails, preserve the local commit and report the exact blocker. Do not claim a push or merge succeeded unless verified.

### Code conventions

Use English identifiers. Follow the repository's formatter, ESLint and TypeScript configuration. Framework-reserved names and existing external contracts override project naming defaults.

| Target | Convention | Examples |
| --- | --- | --- |
| Source folders and file stems | `kebab-case` | `game-card.tsx`, `use-game-search.ts` |
| Components, classes, interfaces, types, Prisma models | `PascalCase`; models use singular nouns | `GameCard`, `LibraryEntry` |
| Variables, functions, parameters, properties, JSON keys | `camelCase`; action names use verbs, numbers use clear units | `syncSteamLibrary`, `playtimeMinutes` |
| Hooks, event props, handlers, booleans | `use…`, `on…`, `handle…`, `is…` / `can…` | `useGameSearch`, `isWishlisted` |
| Environment / fixed configuration constants | `UPPER_SNAKE_CASE`; ordinary local `const` stays `camelCase` | `STEAM_API_KEY`, `MAX_PAGE_SIZE` |
| PostgreSQL | plural `snake_case` tables; `snake_case` columns; map via Prisma `@@map` / `@map` | `library_entries`, `playtime_minutes` |
| NestJS files and tests | `kebab-case.role.ts`, `*.spec.ts`, `*.e2e-spec.ts` | `steam-sync.service.ts` |
| Next.js route entries | reserved filenames; kebab-case URL segments; brackets for dynamic segments | `page.tsx`, `[username]`, `account-settings` |

Use consistent acronym casing (`steamId`, `igdbId`, `apiUrl`, `SteamApiClient`). Keep upstream names such as Steam's `appid` in provider payload types and translate them at the adapter boundary.

- Use strict TypeScript for new code; validate untrusted `unknown` inputs at boundaries and return typed results. Reuse existing schemas/DTOs for the same contract.
- Use `import type` for type-only dependencies. Prefer named exports except when a framework requires another form. Match import path casing exactly.
- Keep rendering, network requests and provider transformations in the modules that own them. Extract helpers only for meaningful operations or duplicated behavior. Explain decisions in comments, not obvious implementation details.

## 4. Domain and security rules

### Catalog and library

- Give each game an internal ID. Identify provider records by source and external ID. Keep unmatched Steam AppIDs as distinct records; merge titles only with a stable, verified mapping.
- Keep one library entry per user and game. A player can add a catalog game without owning it. Track manual additions separately from verified Steam ownership. Steam is the only connected gaming platform.
- Play status is optional and user-controlled. Use `Want to play`, `Playing`, `Completed`, `On hold` or `Dropped`. Keep favorites and an optional personal rating (1–10) independent of play status. Never infer story completion from achievements or playtime.
- Resolve the owner of every mutation from the active session. At `/u/[username]`, expose only public fields and games selected for display. Show the owner's rating alongside each visible rated game. Keep email, authentication identifiers, tokens and sessions private.

### Authentication and account linking

- Support registration with a unique username, email and password. Hash passwords with PasswordHasher. Accept either username or email in one login field. Use server-side sessions.
- Verify Steam OpenID 2.0 callbacks with an established library. Store the verified SteamID as a string. Distinguish guest sign-in from linking Steam to an existing signed-in account.
- Bind linking callbacks to the initiating session and operation. Enforce uniqueness of the external identity in PostgreSQL. Repeating the same link is safe. Reject conflicts without changing either account. Never merge accounts based on matching usernames or email addresses.
- After linking, password and Steam sign-in must reach the same profile. Rotate session IDs after login, use an HttpOnly session cookie and protect state-changing requests against CSRF.

### Steam synchronization

- Import only from the active user's linked SteamID. Upsert ownership and available playtime in minutes by stable keys. Preserve manual entries, statuses, favorites and ratings across retries and concurrent requests.
- Distinguish an empty successful result from private data, timeouts and provider errors. Preserve the last successful import on failure. Update the last-success timestamp only after persistence succeeds.
- Load achievements for a selected game when supported. Distinguish zero unlocks, games without achievements and unavailable data.

## 5. Demo scope and UI direction

### Demo target — 28 December 2026

These are acceptance criteria, not a record of completed work. Split them into testable tasks and implement only the requested task.

| Area | Acceptance check |
| --- | --- |
| Local setup | Web, API and PostgreSQL start locally. Document actual install, migrate, run and check commands in the README. |
| Landing and catalog | Guests can browse the landing page, search the game catalog and reach both authentication screens. |
| Account | Register with username, email and password. Sign in with either identifier, retain the session on reload and sign out. |
| Steam | Sign in with Steam or link it to an existing account. Reject conflicting links. Import the visible library twice without duplicates. Show a useful privacy message if access is restricted. |

**After the demo:** manual library tracking, favorites, personal ratings, public profiles, game details, achievements, email verification and password recovery. Written reviews are a later feature. Keep additional platform integrations and analytics dashboards out of this scope.

### UI direction

Use English interface copy. Follow the supplied PlayedBy landing and catalog references and the matching login and registration mockups. Preserve their open spacing, matte surfaces and restrained use of color. The following defaults can be adjusted for readability and responsive layouts.

#### Visual system

- Use a near-black graphite canvas (`#0D0D0F`), charcoal surfaces (`#19191C`), subtle borders (`#303034`), warm white headings (`#F5F5F0`) and muted gray supporting text (`#A3A3AA`). Use yellow (`#FFD323`) for primary actions, selected controls and progress. Set primary button text in near-black.
- Keep the wordmark text-only and tightly spaced. Render **Played** in yellow and **By** in coral red (`#FF414D`). Use a bold, tightly tracked sans-serif for display headings and regular-weight body text. Geist is a suitable default.
- Center content in a shared container up to 1280 px wide. Leave generous side gutters and roughly 120–160 px between major desktop sections. Keep controls compact with thin borders and modest corner rounding. Reserve pills for statuses and filters.
- Use faint perspective grid lines along the outer edges of the hero and auth screens. Keep the center clear. Avoid glass effects, neon glows, glossy panels, heavy gradients and sidebars.

#### Landing page and catalog

1. **Header.** Align the wordmark left, `Catalog`, `Steam sync` and `My library` in the middle, and `Sign in` plus a yellow `Create account` action on the right. Send guests requesting their library through sign-in.
2. **Hero.** Set “Your games.” and “One place.” on separate lines at left. Follow with short supporting copy, `Start your library` and `Connect Steam`. Show the five tracker statuses as a compact preview. At right, float a single yellow PlayedBy game case with a black inset, yellow controller outline and small wordmark. Keep clear space around it.
3. **Steam panel.** Use a wide, rounded charcoal panel below the hero. Place “Bring your Steam library with you”, a short description and `Connect Steam` at left. At right, preview a few game rows with playtime, status and achievement progress. Label sample data clearly. Show actual sync results only when available.
4. **Game catalog.** Align a large heading and short introduction above genre filters and search. Use four equal cards per row on wide screens. Each card shows artwork, title, genre, year and platforms. For missing artwork, use a muted color block with a large translucent initial. Offer `Add to library` when manual tracking is available.
5. **Footer.** Use a thin top divider, wordmark, short description and copyright on the left. Group working links under `Product` and `Account` on the right.

#### Login and registration

Share a two-column layout across `/login` and `/register`. Place the form directly on the dark background at left. Keep the same yellow case, grid, header and footer aligned across both routes. The upper-right header action switches between the two pages.

| Route | Form in reading order |
| --- | --- |
| `/login` | “Welcome back.” → `Sign in with Steam` → `or` → `Username or email` → `Password` with visibility toggle → yellow `Sign in`. Place `Forgot password?` beside the password label once recovery is available. |
| `/register` | “Create account.” → `Continue with Steam` → `or` → `Username` → `Email` → `Password` with visibility toggle → yellow `Create account`. |

Use a yellow final period in each heading. Keep labels visible above inputs. Place errors beside the affected field, prevent duplicate submissions and show pending states. Use a dark secondary button with the Steam mark for guest sign-in. For an authenticated user, `Connect Steam` links the account.

#### Library and public profile after the demo

Use compact rows for the game, status, playtime, achievement fraction and personal rating. Show currently playing, planned and completed titles first. Label the score with the profile owner's name to distinguish it from a catalog score. Use an em dash for missing ratings. Guests can view public entries but cannot edit them.

#### Responsive behavior and motion

- On narrow screens, prioritize text and forms. Stack the Steam panel, wrap filters and reduce the card grid to two columns or one. Shrink or hide decorative artwork before it crowds inputs.
- Keep motion subtle. The grid may drift slowly, the case may float and the auth form may fade between routes. Respect reduced-motion preferences and keep the case stationary during form transitions.
- Verify keyboard navigation, visible focus, readable contrast and mobile layouts. Cover loading, no results, private Steam data, missing images and recoverable errors. Hide unavailable actions or clearly mark them as previews. Never ship dead links.

## 6. Verification and task report

- Use the owning application's existing scripts for relevant type checks, lint, tests and builds. For behavioral changes, test the normal entry point and the failure case most likely to regress.
- Mock external providers at adapter boundaries in automated tests. Clearly distinguish fixture-based tests from live provider checks. Report unavailable credentials and unrun checks honestly.
- Finish each task with a concise report: result, checks and outcomes, task branch, short commit SHA, push status, integration status, and blockers (if any).
