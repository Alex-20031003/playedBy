# PlayedBy API

NestJS REST API with PostgreSQL, Prisma and server-side cookie sessions.

## Local setup

1. Start PostgreSQL and create the `playedby` database and user (or use an existing database).
2. Copy `.env.example` to `.env` and set `DATABASE_URL` for that database. Set `FRONTEND_ORIGIN` to the browser origin of the frontend.
3. Run `pnpm install`, `pnpm db:generate`, and `pnpm db:migrate` from this directory.
4. Run `pnpm start:dev`. The API listens on port 3001 by default.

The API uses `HttpOnly` session cookies. Browser requests from the frontend must send credentials (`credentials: 'include'`). The configured frontend origin is trusted for session and CSRF checks.

## Auth endpoints

| Method | Path             | Purpose                                                      |
| ------ | ---------------- | ------------------------------------------------------------ |
| `POST` | `/auth/sign-up`  | Register with username, email and password; start a session. |
| `POST` | `/auth/sign-in`  | Sign in with username or email and password.                 |
| `GET`  | `/auth/me`       | Read the current user.                                       |
| `POST` | `/auth/sign-out` | End the current session.                                     |

Usernames contain 3 to 30 ASCII letters, digits or underscores and are stored lowercase. Passwords must contain 8 to 128 characters. Email and username are case-insensitive at the API boundary.

## Checks

Run `pnpm lint`, `pnpm test`, and `pnpm build`. The HTTP auth tests use an in-memory database double; they do not require a live PostgreSQL server. Apply migrations with `pnpm db:deploy` in a deployed environment.
