# AGENTS.md

Apply these instructions from the main project folder containing the two sibling applications, `front/` and `back/`. PlayedBy is the working title. Use the user's current request to select the task. The implementation sequence below describes dependencies for the MVP.

## Permission to implement

Do not create, edit, or delete application code, tests, dependencies, configuration, migrations, or project directories until the user explicitly asks for that specific implementation. A request to discuss a part of the project or to "start with" an application is not permission to change files. Read-only inspection, review, and planning are allowed. If the intent to implement is unclear, ask the user before making changes.

## Git workflow for every task

Treat one independently verifiable outcome as one task. Scope each task to the application that owns the change. For example, the backend can implement and test the wishlist endpoint. The frontend can then connect its button to that endpoint. When both applications are requested, verify the full interaction as well.

Use `main` for releases and `dev` for integrating completed tasks. Do not make task commits on either branch. Before starting a task, update local `dev` from `origin/dev` with a fast-forward pull, then create a dedicated branch from `dev`, such as `feat/auth`, `fix/session-expiry`, or `docs/git-workflow`. If the task already has a branch, continue on that branch. Keep each task's commits on its branch, push that branch, and integrate it into `dev` after its checks pass. Update `main` from `dev` only for a release.

Run Git commands in the repository that owns the affected files. Determine its root with `git rev-parse --show-toplevel` from the application directory. Use the task branch and its remote for the task commit and push.

1. Before editing, inspect `git status --short --branch`, the current branch, its upstream, and any staged changes. Check whether the task branch already exists; otherwise create it from an up-to-date `dev`. Preserve other contributors' changes, including staged work.
2. Identify the observable result. Inspect the relevant implementation, lockfile, migrations, and package scripts. Implement the smallest complete change that delivers the result.
3. Run the applicable checks from the repository's scripts. For behavior changes, exercise the normal entry point and cover the failure case most likely to regress. Fix failures introduced by the task.
4. Stage only task-owned files or hunks. Review the staged diff and run `git diff --cached --check`. If unrelated changes are already staged, isolate the task commit while preserving the existing index entries. Exclude credentials, local environment files, and unrelated edits.
5. Commit the verified task with a concise English message describing the outcome, for example `feat(library): persist wishlist selections`. Include its migration and regression test in the same commit when applicable.
6. **Push immediately after each task commit, before starting the next task.** Push the task branch to its configured upstream. For a new branch, set its upstream on the designated remote with `git push -u <remote> <branch>`. Confirm the push succeeded. Integrate the verified task branch into `dev`; never use a force push to do so.
7. Report the result, checks run, task branch, short commit SHA, and push and integration status. If the remote is missing, access is denied, or the branch rejects the push, preserve the local commit and report the exact blocker. Never force-push shared history to make a task appear complete.

## Application boundaries

Keep `front/` and `back/` directly under the main project folder alongside this file. Each application owns its package.json, dependencies, environment configuration, and scripts for starting, testing, and building it. Run those scripts from the corresponding directory. The frontend consumes the backend's REST API over HTTP using a configurable base URL. Keep source imports inside their owning application, including TypeScript types and generated Prisma code.

| Location | Responsibility |
|---|---|
| `front` | Use Next.js App Router, React, TypeScript, Tailwind CSS, and shadcn/ui. Render public profiles in Server Components. Use Client Components for search, filters, forms, and other interactions. Use TanStack Query when client-side mutations or refetching benefit from it. |
| `back` | Use NestJS and REST. Keep authorization, account linking, catalog lookups, library mutations, and provider synchronization here. Serve guests through an explicit public profile response. |
| Database | Use PostgreSQL and Prisma. Keep schema, migrations, constraints, and session storage under API ownership. |
| Providers | Call IGDB for catalog search and metadata. Call the Steam Web API for visible ownership, playtime, and achievements. Keep provider credentials in the server environment. |

Fetch profile data from the NestJS API. Forward session credentials only to the project API when a request requires them. Keep personalized responses out of shared caches. Use an established library to verify each sign-in protocol.

## Frontend structure

Use the Next.js App Router in `front/src/app/`. Put the root layout in `layout.tsx` and the home page in `page.tsx`. Create each route where its URL places it: `catalog/page.tsx`, `library/page.tsx`, and `u/[username]/page.tsx`. Render the screen directly in its page. Add `loading.tsx` or `error.tsx` when the route needs that behavior.

Keep route-specific code next to its page. For example, `src/app/library/library-filters.tsx` can sit beside `src/app/library/page.tsx`. When several routes share a component or helper, use `src/components/` or `src/lib/` as needed. Map `@/*` to `src/*`. Use Server Components by default and put `'use client'` on components that need browser APIs or interactivity.

## Backend and database structure

- Organize NestJS by domain under `back/src/modules/`. For a library change, place the controller, service, and module together: `modules/library/library.controller.ts`, `library.service.ts`, and `library.module.ts` in the same directory. Put transport DTOs beside them under `dto/`, e.g. `dto/update-play-status.dto.ts`.
- Controllers handle HTTP inputs, responses, and delegation. Services own use cases and transaction boundaries. Isolate provider-specific payloads and calls in adapters such as `modules/integrations/steam/steam.client.ts`. Share providers across modules through Nest module exports and dependency injection.
- Keep bootstrap in `back/src/main.ts` and top-level module composition in `back/src/app.module.ts`. Keep the schema at `back/prisma/schema.prisma` and version SQL migrations in the adjacent `migrations/` directory.
- Colocate unit tests with their subjects. Place API end-to-end scenarios under `back/test/`. Keep generated Prisma types inside the server boundary and expose explicit REST response shapes to the web app.

#### Backend endpoint workflow

Work through one endpoint at a time, from the HTTP request down to data access. Follow this order when planning, explaining and implementing every backend endpoint. Reuse existing layers and add only what the endpoint needs.

1. Review middleware, guards, inbound interceptors and pipes in that order. Check existing global protections, access rules and input validation.
2. Define the controller route, HTTP inputs, response and status codes. Delegate the operation to the service.
3. Implement the service's business rules and transaction boundaries. Call provider adapters here when needed.
4. Implement repository queries and writes required by the service.
5. Trace the response through outbound interceptors and check exception handling. Verify success and the most likely failure through the HTTP endpoint before moving on.

For Steam authentication, keep sign-in, linking and callback routes in the existing `AuthController`. Keep `SteamAuthService`, the OpenID provider and Steam-specific repositories in `modules/auth/steam/`.

## Naming conventions

Use English for new identifiers. Framework-reserved names and existing external contracts take precedence over general file naming. Apply these project defaults to new code.

| Target | Convention | Examples |
|---|---|---|
| Source folders and file stems, including React components | `kebab-case` | `toggle-wishlist/`, `game-card.tsx`, `use-game-search.ts` |
| React components, classes, interfaces, type aliases, Prisma models | `PascalCase`; use singular nouns for Prisma models | `GameCard`, `GameCardProps`, `LibraryService`, `UpdatePlayStatusDto`, `LibraryEntry` |
| Variables, functions, parameters, properties, and REST JSON keys | `camelCase`; use verbs for operations and meaningful units for numbers | `syncSteamLibrary`, `gameId`, `playtimeMinutes` |
| React hooks, event props, local handlers, boolean values | `use…`, `on…`, `handle…`, and a predicate such as `is…` or `can…` | `useGameSearch`, `onStatusChange`, `handleStatusChange`, `isWishlisted` |
| Environment variables and named fixed configuration constants | `UPPER_SNAKE_CASE`; ordinary local `const` bindings stay camelCase | `STEAM_API_KEY`, `MAX_PAGE_SIZE`, `const pageSize` |
| PostgreSQL tables and columns | Plural `snake_case` tables and `snake_case` columns. Map them from Prisma with `@@map` and `@map`. | `LibraryEntry` → `library_entries`, `playtimeMinutes` → `playtime_minutes` |
| NestJS source and test files | `kebab-case.role.ts`, `*.spec.ts` for unit tests, `*.e2e-spec.ts` for API end-to-end tests | `steam-sync.service.ts`, `steam-sync.service.spec.ts`, `account-linking.e2e-spec.ts` |
| Next.js route entries and URL segments | Reserved names for entries, kebab-case for static multiword segments, brackets for dynamic segments | `layout.tsx`, `loading.tsx`, `error.tsx`, `[username]/page.tsx`, `/account-settings` |

Use consistent acronym casing in project code: `steamId`, `igdbId`, `apiUrl`, and `SteamApiClient`. Preserve exact upstream spellings such as Steam's `appid` in provider payload types. Translate them once at the adapter boundary.

## Code style

- Follow the repository's formatter, ESLint, and TypeScript configuration. Use the existing scripts to check touched packages. Keep formatting changes scoped to the task.
- Use strict TypeScript for new code. Accept untrusted input as `unknown`, validate it at the boundary, and return a typed result. Reuse an existing schema or DTO for the same contract. Use `import type` for type-only dependencies.
- Prefer named exports in application modules. Use the exports required by Next.js for route files. Match import path casing exactly so builds work on case-sensitive filesystems.
- Keep React rendering, network calls, and provider-specific transformations in the modules that own them. Extract a helper when it names a meaningful operation or removes duplicated behavior. Keep comments focused on the reason for a decision, such as preserving a manual status during Steam sync.

### Upstream examples

Refer to these when changing a convention. The file casing and SQL naming table above records choices for this repository.

- Next.js router locations and route entries: [Next.js project structure](https://nextjs.org/docs/app/getting-started/project-structure), [Next.js src directory](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder) and [Vercel blog starter](https://github.com/vercel/next.js/blob/canary/examples/blog-starter/src/app/page.tsx).
- Component file and exported symbol casing: [shadcn/ui alert dialog](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/alert-dialog.tsx).
- Nest module layout and role suffixes: [NestJS users module](https://github.com/nestjs/nest/blob/master/sample/05-sql-typeorm/src/users/users.module.ts).
- Prisma model and field names, plus SQL mapping: [Prisma NestJS sample schema](https://github.com/prisma/prisma-examples/blob/latest/orm/nest/prisma/schema.prisma) and [database mapping](https://www.prisma.io/docs/orm/prisma-schema/data-model/database-mapping).

## Domain rules

- Give each catalog game an internal ID. Identify provider records by source and external ID. If an imported Steam AppID has no verified IGDB match, retain the Steam record and its AppID. Require a stable mapping before merging titles.
- Enforce one library entry per user and game. Store wishlist membership independently from the optional play status: Want to play, Playing, Completed, or On hold. A game can be on the wishlist and in the play queue at the same time.
- Track ownership per store and source. A single game can have both Steam and Epic ownership. Preserve the difference between a verified import and an entry added manually.
- Resolve the owner of every mutation from the active session. Expose only public fields and games selected for display at `/u/[username]`. Keep email, authentication identifiers, tokens, and session data private.

## Authentication and Steam synchronization

- Verify Google OpenID Connect and Steam OpenID 2.0 callbacks. Use the verified Google subject or SteamID as the external identity. Serialize SteamIDs as strings.
- Bind a linking callback to the operation initiated by the signed-in user. Enforce uniqueness of provider and external identity in PostgreSQL. Repeating a link to the same user succeeds safely. A conflicting link preserves both accounts. Never merge accounts based on a matching email or username.
- Signing in through either linked provider must open the same profile. Rotate the session identifier after login, use an HttpOnly session cookie, and apply CSRF protection to state-changing requests.
- Sync only the SteamID linked to the active user. Upsert ownership and playtime in minutes by stable keys. Preserve manual play status, wishlist membership, and entries from other stores across retries and concurrent requests.
- Distinguish an empty successful result from private data, a timeout, or a provider failure. Preserve the previous successful import on failure. Advance the last-success timestamp only after the new data has been persisted.
- When implementing achievements, load them per selected Steam game. Distinguish a game without achievements, a player with zero unlocks, and unavailable provider data.

## Implementation sequence and acceptance checks

Use these milestones when planning a larger request. Split each milestone into independently testable tasks and apply the Git workflow to each task.

| Milestone | Acceptance check |
|---|---|
| Local setup | Web, API, and PostgreSQL start locally. Document the actual install, migrate, run, and check commands in the README. Verify IGDB search and Steam library access with development credentials when available. |
| Identity | A player signs in, chooses a unique username, links the second provider, and reaches the original profile through either login. A provider already linked elsewhere produces a conflict. |
| Catalog and tracker | Search supports pagination. Wishlist and play status can be changed independently and persist after reload. Epic, EA, and Ubisoft ownership can be recorded manually. |
| Library and public profile | The owner can search, filter, and edit the library. A guest can open the public URL in a private browser window. The API rejects attempts to edit another user's collection. |
| Steam import | Two imports produce one ownership record per game. Updated hours appear while the player's manual status survives. Private or unavailable data leaves the previous collection intact. |
| Optional achievements | After the core flow works, display achievements for a selected Steam game. Leave social posts, comments, ratings, and additional automatic integrations for later requests. |

## Interface and verification

Put “Currently playing” first on the public profile, followed by planned and completed games. Use compact rows in the library for store, playtime, and status. Give catalog cards separate wishlist and play-queue actions. Use a graphite background, blue accent, and prominent cover art. Handle loading, empty results, missing artwork, and provider errors.

Use the package manager selected by the lockfile. Run relevant type checks, lint, tests, and builds using the scripts that exist. Mock providers at the adapter boundary in automated tests. In the task report, distinguish live provider checks from tests that used fixtures.
