# BingeLoop backend

The API uses Express, Mongoose and MongoDB with JavaScript ES modules. Source files live under `src` in controllers, models, routes, middleware, validations, services and config.

## Setup

Install Node.js and MongoDB, then run from this directory.

```sh
npm ci
cp .env.example .env
npm run dev
```

On PowerShell, use `Copy-Item .env.example .env`. Configure your local MongoDB URI and environment values before starting. Use `npm start` for the non-watch process. The default port is 5050.

The example file lists the port, environment, client URL, MongoDB URI, password hashing rounds and token settings. Use your deployment's own values. Never commit `.env`.

## API overview

All paths below start with `/api`. Existing protected routes retain their current middleware.

| Resource | Methods and paths |
| --- | --- |
| Health | `GET /health` |
| User sessions | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| Admin sessions | `POST /admin/auth/login`, `POST /admin/auth/refresh`, `POST /admin/auth/logout`, `GET /admin/auth/me` |
| Profile | `GET /users/profile`, `PATCH /users/profile`, `PATCH /users/profile/change-password` |
| Categories | `GET /categories`, `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id` |
| Movies | `GET /movies`, `GET /movies/:slug`, `POST /movies`, `PATCH /movies/:id`, `DELETE /movies/:id` |
| Watchlist | `GET /watchlist`, `POST /watchlist`, `DELETE /watchlist/:movieId` |
| Watch history | `GET /watch-history`, `POST /watch-history`, `PATCH /watch-history/:movieId`, `DELETE /watch-history/:movieId` |
| Download history | `GET /download-history`, `POST /download-history`, `DELETE /download-history/:id` |
| Admin users | `GET /admin/users`, `GET /admin/users/:id`, `PATCH /admin/users/:id/status`, `DELETE /admin/users/:id` |
| Dashboard | `GET /admin/dashboard` |

Movie list parameters include `search`, `category`, `year`, `language`, `quality`, `sort`, `page` and `limit`. The list defaults to 12 results and permits up to 50.

## Movie links

For each of `streaming-links` and `download-links`, administrators can use
`POST /movies/:id/:kind`, `PATCH /movies/:id/:kind/:linkId` and
`DELETE /movies/:id/:kind/:linkId`. Creation accepts `provider`, `url` and
optional `isActive`. Updates accept any of these fields. Manage only sources
you have permission to publish. The API stores links and does not download media.

## Analytics and trending

Submit `POST /analytics/events` with a `type` of `search`, `view`, `watch` or
`download` and a movie ID in `movie` when applicable. Search events without a
movie contribute to event totals but cannot contribute to a movie ranking.
Authenticated clients can submit to `POST /analytics/events/authenticated`.
The server assigns timestamps. Repeated events for the same actor, type and
movie within a minute are counted once.

`GET /trending/daily` and `GET /trending/weekly` return up to ten active movies
for rolling 24-hour and seven-day windows. Each actor contributes once per
movie and event type within the window. Search and view count one point,
watch counts three and download clicks count two. Results are cached in the
process for 60 seconds.

The dashboard includes counts, recent records and rankings. Most watched and
downloaded rankings use history entries. Most viewed and download-click totals
use analytics events. A click does not establish that a file was downloaded.
The new-user count covers the previous seven days.

## Tests

Run `npm test`. The suite uses Node's built-in test runner and mocked database
operations, plus HTTP checks against an ephemeral local listener. It does not
require a production database. MongoDB integration and deployment verification
require a separate test database.
