# BingeLoop Backend

## Movie search index

The movie text index uses a separate override field so movie language values
such as Hindi remain ordinary metadata. After upgrading an existing database,
stop the server and run `npm run migrate:movie-text-index` from `server` before
restarting. This rebuilds the movie text index without deleting movie records.

## Catalog IDs and link quality

Movies are addressed by MongoDB ID. Categories have names and IDs, and movies
reference categories by ID. Streaming and download links each carry a quality
of 480p, 720p, 1080p or 2160p.

For an existing database, back it up, then run `npm run migrate:catalog-ids`
from `server` before starting the updated application. This one-time migration
removes legacy slug fields and their single-field indexes. Existing links
without a quality remain unspecified until an admin edits them.

## Movie poster uploads

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and
`CLOUDINARY_API_SECRET` in `server/.env`. The example file contains placeholders.

The admin movie form accepts a poster URL or a local JPEG, PNG or WebP file
up to 5 MB. The upload uses `POST /api/admin/posters` with multipart field
`poster`. Its response contains `data.url`, which is saved when the movie is
saved. Abandoned uploads remain in Cloudinary.

The API uses Express, Mongoose, and MongoDB with JavaScript ES modules. Source files live under `src` in `config`, `controllers`, `middleware`, `models`, `routes`, `services`, and `validations`.

## Setup

Install Node.js and MongoDB, then run from this directory:

```sh
npm ci
cp .env.example .env
npm run dev
```

On PowerShell, use `Copy-Item .env.example .env`. Configure your local MongoDB URI and environment values before starting. Use `npm start` for the non-watch process. The default port is `5050`.

Never commit `.env` or real secrets.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (default `5050`) | HTTP listen port |
| `NODE_ENV` | No (default `development`) | `development`, `test`, or `production` |
| `CLIENT_URL` | No (default `http://localhost:5173`) | Allowed CORS origin(s), comma-separated |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `BCRYPT_SALT_ROUNDS` | No (default `12`) | Bcrypt cost factor (`10`–`15`; `SALT` is also accepted) |
| `JWT_ACCESS_SECRET` | Yes | Secret for user `HS256` access tokens |
| `JWT_ADMIN_ACCESS_SECRET` | Yes | Separate secret for admin `HS256` access tokens |
| `JWT_ACCESS_EXPIRES_IN` | No (default `15m`) | Access token lifetime |
| `REFRESH_TOKEN_EXPIRES_IN_DAYS` | No (default `7`) | Refresh session lifetime in days |
| `VISITOR_COOKIE_SECRET` | Production | HMAC secret for signing anonymous analytics visitor cookies |
| `ADMIN_NAME` | No | Display name for the env-bootstrapped administrator |
| `ADMIN_EMAIL` | Recommended | Exclusive admin login email synced on server startup |
| `ADMIN_PASSWORD` | Recommended | Password (min 8 chars) for the env-bootstrapped admin |
| `MONGODB_TEST_URI` | For DB tests | Separate MongoDB URI for integration tests |

`JWT_ACCESS_SECRET` and `JWT_ADMIN_ACCESS_SECRET` must be distinct.

## Authentication & Security Behavior

- **Separate user & admin auth:** User tokens (`tokenType: "user"`) and admin tokens (`tokenType: "admin"`) are signed and verified with separate secrets (`JWT_ACCESS_SECRET` and `JWT_ADMIN_ACCESS_SECRET`) using `HS256`.
- **Database verification & revocation:** Every authenticated request verifies `isActive`, `role`, and `tokenVersion` against MongoDB. Changing a password or deactivating an account increments `tokenVersion` and deletes active `Session` records, immediately revoking both access and refresh tokens.
- **Refresh token rotation & reuse detection:** Refresh tokens are stored as SHA-256 hashes in `Session`. Each refresh rotates the token and records the prior hash in `usedRefreshTokenHashes`. Presenting a previously rotated refresh token triggers reuse detection and revokes all sessions for that user and `tokenType`.
- **Cookies:** Refresh tokens are stored in `HttpOnly`, `SameSite=Lax` cookies scoped to `/api/auth` (`refreshToken`) and `/api/admin/auth` (`adminRefreshToken`), with `secure: true` in production.
- **Admin safeguards:** Admins cannot deactivate or delete their own account or the last active administrator.
- **Input, URL & NoSQL hardening:** All request bodies, queries, and params reject `$`-prefixed and `.`-containing keys (`400`). Poster, backdrop, streaming, and download URLs are restricted to `http` and `https` schemes. JSON and URL-encoded payloads are capped at `100kb`.
- **Rate limiting:** Built-in rate limiters protect `/api`, `/api/auth/*`, `/api/admin/auth/*`, `/api/users/profile/change-password`, and `/api/analytics/events*` (`429 Too Many Requests`).
- **Analytics visitor integrity:** Anonymous visitor cookies (`bingeloopVisitor`) are paired with an HMAC-SHA256 signature cookie (`bingeloopVisitorSig`); forged or unsigned visitor cookies are ignored and replaced.

## API Overview & Changes

All paths below start with `/api`.

| Resource | Methods and paths |
| --- | --- |
| Health | `GET /health` |
| User sessions | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| Admin sessions | `POST /admin/auth/login`, `POST /admin/auth/refresh`, `POST /admin/auth/logout`, `GET /admin/auth/me` |
| Profile | `GET /users/profile`, `PATCH /users/profile`, `PATCH /users/profile/change-password` |
| Categories | `GET /categories`, `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id` |
| Movies | `GET /movies`, `GET /movies/:id`, `POST /movies`, `PATCH /movies/:id`, `DELETE /movies/:id` |
| Movie links | `POST/PATCH/DELETE /movies/:id/streaming-links`, `POST/PATCH/DELETE /movies/:id/download-links` |
| Watchlist | `GET /watchlist`, `POST /watchlist`, `DELETE /watchlist/:movieId` |
| Watch history | `GET /watch-history`, `POST /watch-history`, `PATCH /watch-history/:movieId`, `DELETE /watch-history/:movieId` |
| Download history | `GET /download-history`, `POST /download-history`, `DELETE /download-history/:id` |
| Admin users | `GET /admin/users`, `GET /admin/users/:id`, `PATCH /admin/users/:id/status`, `DELETE /admin/users/:id` |
| Dashboard | `GET /admin/dashboard` |
| Analytics & trending | `POST /analytics/events`, `POST /analytics/events/authenticated`, `GET /trending/daily`, `GET /trending/weekly` |

### Notable API Changes from Hardening

- Admin mutation routes on `/api/categories`, `/api/movies`, and `/api/movies/:id/streaming-links` / `download-links` now use `authenticateAdmin` (previously they used `authenticateUser`, which blocked admin tokens).
- Public movie endpoints (`GET /api/movies` and `GET /api/movies/:id`) no longer return `createdBy`.
- Requests with `$` or `.` in object keys return `400 Invalid request parameters`.
- Malformed JSON returns `400` and oversized payloads (> `100kb`) return `413` without stack traces.

## Tests

Run the unit and HTTP security suite:

```sh
npm test
```

### MongoDB Integration Tests

`test/integration.db.test.js` runs real-database integration tests (registration, login, admin CRUD, IDOR isolation, and active-link filtering) when `MONGODB_TEST_URI` is set:

```powershell
$env:MONGODB_TEST_URI="mongodb://127.0.0.1:27017/bingeloop_test"
npm test
```

## Production Deployment Recommendations

1. Run behind HTTPS/TLS so `NODE_ENV=production` enforces `Secure` cookies.
2. Set `CLIENT_URL` to your exact frontend origin(s).
3. Generate long, unique random values for `JWT_ACCESS_SECRET`, `JWT_ADMIN_ACCESS_SECRET`, and `VISITOR_COOKIE_SECRET`.
4. If deploying behind a reverse proxy (Nginx, Cloudflare, Render, etc.), configure `app.set("trust proxy", 1)` so `req.ip` reflects the client IP for rate limiting.
5. For multi-instance horizontal scaling, replace the in-memory rate-limiter store and trending cache with a shared store such as Redis.
