# BingeLoop --- Product Requirements Document (PRD)

**Version:** 1.1\
**Date:** December 16, 2026\
**Status:** Product definition\
**Product:** BingeLoop\
**Architecture:** MERN (MongoDB, Express.js, React, Node.js)\
**Development approach:** Backend-first, incremental feature delivery

------------------------------------------------------------------------

## 1. Product overview

BingeLoop is a responsive movie-discovery platform where users can
search and browse a catalog, view movie information, and access
authorized online streaming players and download sources when available.

The platform includes registered user accounts, separate watch and
download histories, activity-based trending lists, and an administrator
control panel for managing movies, users, and analytics.

BingeLoop will be developed incrementally. For each feature, the backend
will be implemented and tested before its corresponding frontend is
built.

## 2. Product goals

1.  Provide a clean, responsive interface for discovering movies.
2.  Organize movies by category and support title-based search.
3.  Provide secure registration, login, and role-based authorization.
4.  Support authorized external streaming embeds and download links.
5.  Maintain separate watch and download histories for each user.
6.  Calculate daily and rolling seven-day trending lists from genuine
    user activity.
7.  Give administrators tools to manage movies, users, and platform
    analytics.
8.  Recommend an optional ad-blocking extension to users on their first
    visit.

## 3. Scope

### In scope

-   Homepage with search and category-based movie browsing.
-   Movie detail pages.
-   User registration, login, logout, and account management.
-   JWT access-token and refresh-token authentication.
-   Admin role and protected admin operations.
-   Movie and category management.
-   Authorized external video-player embedding.
-   Authorized download-source links.
-   Separate watch and download histories.
-   Search, watch, download-click, and relevant page-activity analytics.
-   Daily and seven-day trending lists.
-   Admin analytics and audit logs.
-   First-visit ad-blocker recommendation.
-   Responsive, cinematic user interface.

### Out of scope for the initial release

-   Hosting or distributing unlicensed copyrighted movies.
-   Bypassing a video provider's iframe, access-control, or security
    restrictions.
-   Silently installing browser extensions.
-   Claiming that an external download completed when only a link click
    was observed.
-   Building the entire frontend before the corresponding backend
    feature is ready.

## 4. User roles

### 4.1 Registered user

A user can:

-   Register and log in.
-   Browse and search the movie catalog.
-   View movie details.
-   Open available authorized streaming players.
-   Open available authorized download sources.
-   View and manage their own watch history.
-   View and manage their own download history.
-   Manage permitted profile settings.
-   Log out.

### 4.2 Administrator

An administrator can:

-   Create, view, update, and delete movie records.
-   Manage movie categories.
-   Add and update authorized streaming and download sources.
-   View, search, suspend, and delete user accounts.
-   Inspect relevant user activity, subject to access controls and
    privacy policy.
-   View search, watch, download-click, and platform analytics.
-   View daily and weekly trending lists.
-   Review administrative audit logs.

Administrative permissions must be enforced by the backend, not merely
by hiding frontend controls.

## 5. Technology stack

  Layer               Technology                                  Purpose
  ------------------- ------------------------------------------- --------------------------------------
  Frontend            React.js                                    User interface
  Backend runtime     Node.js                                     Server-side JavaScript runtime
  Backend framework   Express.js                                  HTTP API and middleware
  Database            MongoDB                                     Document database
  ODM                 Mongoose                                    MongoDB schemas, models, and queries
  Authentication      JWT                                         Access and refresh token flow
  Password security   bcrypt                                      Password hashing
  Validation          Zod or Joi                                  Request validation
  API documentation   Swagger / OpenAPI                           API reference
  Security            Helmet, rate limiting, CORS configuration   API hardening
  Testing             Jest and Supertest                          Unit and API integration tests
  Version control     Git and GitHub                              Source control and collaboration

JavaScript is acceptable for the project. TypeScript may be adopted if
the project chooses stronger compile-time type checking.

## 6. Functional requirements

### 6.1 Homepage and movie discovery

The homepage must provide:

-   BingeLoop branding and navigation.
-   A movie search input.
-   Category-based movie sections.
-   Movie cards with poster, title, and relevant metadata.
-   Navigation to each movie's detail page.
-   A trending section when trending data is available.

Initial categories may include:

-   Horror
-   Thriller
-   Romance
-   Rom-Com
-   Action
-   Comedy
-   Science Fiction
-   Drama
-   Mystery
-   Adventure

Administrators should be able to manage categories. The system should
not require a hard-coded category list.

### 6.2 Search

Users must be able to search by movie title and supported keywords.
Search should support partial-title matching and, where appropriate,
category filtering.

The backend should record search events for analytics. Search input must
be validated and queries must be implemented safely.

### 6.3 Movie details

A movie record may include:

  Field               Description
  ------------------- ---------------------------------------------
  Title               Movie title
  Poster              Poster image URL or managed asset reference
  Description         Synopsis
  Release year        Release year
  Categories          One or more genres/categories
  Language            Movie language
  Cast                Cast members
  Director            Director
  Duration            Runtime
  Quality             Available quality labels, if applicable
  Streaming sources   Authorized external player sources
  Download sources    Authorized download sources
  Availability        Publication/availability status

The UI should omit unavailable optional information rather than
displaying fabricated values.

### 6.4 Streaming player

BingeLoop may display an external player in an iframe when the provider
explicitly permits embedding and the content is authorized for
streaming.

Requirements:

-   Responsive player container.
-   Fullscreen support where provided by the player.
-   Mobile layout compatibility.
-   Clear unavailable/error state if the provider cannot be embedded or
    is unavailable.
-   Support for multiple authorized sources where configured.
-   No attempt to bypass `X-Frame-Options`, CSP `frame-ancestors`,
    authentication, or other provider restrictions.

BingeLoop may only embed content and sources it is authorized to
present.

### 6.5 Downloads

Administrators may configure authorized download links and associated
quality labels.

Users may:

-   View available download sources.
-   Choose an available source or quality.
-   Open the selected source.

The system records a **download-link click**. It must not label that
event as a completed download unless completion is reliably verified.

### 6.6 Authentication and authorization

The authentication system must support:

-   Registration.
-   Login.
-   Logout.
-   Access-token validation.
-   Refresh-token exchange.
-   Refresh-token rotation and revocation.
-   Password hashing.
-   Protected routes.
-   Role-based authorization.
-   Password-reset flow, if included in the release scope.

Security requirements:

-   Passwords must never be stored in plaintext.
-   Refresh tokens must be stored and transmitted securely.
-   Refresh-token rotation and reuse detection should be implemented.
-   Logout must revoke the relevant refresh session.
-   Tokens and secrets must not be logged.
-   Administrative endpoints must enforce admin authorization
    server-side.

### 6.7 User dashboard

The user dashboard should provide:

-   Profile information.
-   Account settings.
-   Watch history.
-   Download history.
-   Logout.

### 6.8 Watch history

Watch history must be separate from download history.

A watch-history record should capture, where available:

-   User ID.
-   Movie ID.
-   First or latest watch-start timestamp.
-   Last watched timestamp.
-   Playback progress, if the embedded player can provide it.
-   Completion status, if reliably available.

Playback progress and completion may not be available from third-party
iframes because of cross-origin restrictions. The application must not
fabricate these values.

Users should be able to view and manage their own watch history.

### 6.9 Download history

A download-history record should capture:

-   User ID.
-   Movie ID.
-   Source identifier or URL reference.
-   Selected quality, if applicable.
-   Click timestamp.
-   Event type/status indicating a link click.

Users should be able to view and manage their own download history.

### 6.10 Ad-blocker recommendation

BingeLoop should offer an optional ad-blocker recommendation to help
users reduce unwanted advertisements and popups on supported external
websites.

Requirements:

1.  Show the recommendation on the user's first visit.
2.  Recommend uBlock Origin Lite for supported Chrome users.
3.  Provide a link to the official Chrome Web Store listing.
4.  Provide a **Skip and Continue** option.
5.  Remember that the recommendation has been dismissed or handled,
    using a suitable browser preference mechanism.
6.  Do not automatically show the popup on every subsequent visit after
    the user has dismissed it.
7.  Provide an **Install Ad Blocker** link in a persistent location such
    as Help, Settings, or the site header so users can access the
    recommendation later.
8.  Do not block access to BingeLoop when a user skips the
    recommendation.
9.  Detect or clearly label browser compatibility where practical.
10. Never silently download or install a browser extension.

The extension's installation and permissions are controlled by the
browser and extension store. BingeLoop must not claim that an ad blocker
will stop every advertisement, popup, redirect, or external-site
behavior.

**Suggested user-facing copy:**

> Enjoy a cleaner browsing experience! We recommend installing an ad
> blocker to help reduce unwanted advertisements and popups on external
> websites.
>
> **Install Ad Blocker** · **Skip and Continue**
>
> You can access this recommendation later.

## 7. Trending system and analytics

Trending must be based on recorded user activity, not manually selected
popularity claims.

### 7.1 Activity events

Potential event types:

-   Movie search.
-   Movie detail view.
-   Watch start.
-   Download-link click.

Events should include appropriate identifiers and timestamps, such as:

-   Event type.
-   Movie ID, where applicable.
-   User ID for authenticated activity.
-   Anonymous/session identifier where appropriate and disclosed.
-   Event timestamp.
-   Relevant source or context fields.

Collect only data needed for product analytics. Apply privacy
disclosures, access controls, retention limits, and deletion rules.

### 7.2 Initial scoring model

Proposed starting weights:

  Activity                       Initial weight
  ---------------------------- ----------------
  Unique movie search                   1 point
  Unique movie detail visit             1 point
  Unique watch start                   3 points
  Unique download-link click           2 points

Proposed formula:

`Trending Score = Searches + Detail Visits + (3 × Watch Starts) + (2 × Download Clicks)`

These weights are configurable starting assumptions, not universal
industry standards.

### 7.3 Trending periods

BingeLoop will support both:

-   **Daily Trending:** activity within a rolling 24-hour window.
-   **Weekly Trending:** activity within a rolling seven-day window.

### 7.4 Eligibility and ranking

Initial proposed rules:

-   Minimum score: 100 points within the relevant window.
-   Show up to the top 10 eligible movies.
-   Recalculate periodically, initially once per hour.
-   Rank by weighted score.
-   Exclude invalid, automated, and suspicious activity.
-   Avoid inflating scores through repeated activity by the same user
    within the defined deduplication window.

The 100-point threshold, event weights, and deduplication window must be
configurable and reviewed against actual usage.

### 7.5 Admin analytics

The admin dashboard should provide:

-   Total registered users.
-   Total published movies.
-   Search counts.
-   Watch-start counts.
-   Download-link click counts.
-   Most searched movies.
-   Most watched movies by watch starts.
-   Most clicked download sources.
-   Daily trending top 10.
-   Weekly trending top 10.
-   Relevant user activity, restricted to authorized administrators.

Date filters:

-   Today.
-   Last 7 days.
-   Last 30 days.
-   Custom date range.

Analytics must distinguish aggregate metrics from identifiable
user-level activity.

## 8. Admin panel requirements

### 8.1 Movie management

Administrators can:

-   Add movies.
-   Edit movie metadata.
-   Delete or unpublish movies.
-   Add or update poster references.
-   Manage cast, director, release year, language, and description.
-   Assign categories.
-   Add, update, disable, or remove authorized streaming sources.
-   Add, update, disable, or remove authorized download sources.
-   Configure movie availability.

### 8.2 User management

Administrators can:

-   View and search users.
-   View relevant account details.
-   Suspend or reactivate accounts.
-   Delete accounts through a protected workflow.
-   Inspect relevant activity when authorized.

Account deletion must follow the documented retention and deletion
policy. Sensitive admin actions must be audited.

### 8.3 Audit logs

Record sensitive administrative actions, including:

-   Movie creation, updates, deletion, and publication changes.
-   User suspension and deletion.
-   Changes to streaming or download sources.
-   Changes to roles or permissions.
-   Relevant administrative security events.

Audit records should identify the acting admin, action, target, and
timestamp. Avoid storing secrets or unnecessary personal data in logs.

## 9. Database collections

Initial MongoDB collection plan:

  Collection            Purpose
  --------------------- ------------------------------------------
  `users`               User accounts, roles, and account status
  `movies`              Movie metadata and publication status
  `categories`          Movie categories
  `watchhistories`      User watch activity
  `downloadhistories`   User download-link click history
  `searches`            Search events or search aggregates
  `activityevents`      Analytics events
  `refreshsessions`     Refresh-token session records
  `adminlogs`           Administrative audit records

Use MongoDB references or embedded documents according to access
patterns. Add indexes for frequently queried fields, uniqueness
constraints, and time-based analytics. Define retention and TTL policies
carefully; do not expire records needed for audit or user history
without an explicit policy.

## 10. Backend architecture

Use a modular MVC architecture with service and repository layers.

Request flow:

1.  Route receives the request.
2.  Middleware performs authentication, authorization, and validation.
3.  Controller handles HTTP request/response concerns.
4.  Service implements business rules.
5.  Repository/model performs database operations through Mongoose.
6.  Standardized response or error is returned.

### 10.1 Proposed initial folder structure

``` text
bingeloop/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middlewares/
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── constants/
│   │   ├── types/
│   │   ├── jobs/
│   │   ├── database/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env
│   ├── .env.example
│   └── package.json
├── frontend/
│   └── (implemented in later feature phases)
└── README.md
```

This is an initial structure. As the application grows, feature-based
modules may be introduced to keep related routes, controllers, services,
validators, and models cohesive.

## 11. REST API modules

Proposed API version prefix: `/api/v1`

  Module             Example endpoint
  ------------------ --------------------------------
  Auth               `POST /api/v1/auth/register`
  Auth               `POST /api/v1/auth/login`
  Auth               `POST /api/v1/auth/refresh`
  Auth               `POST /api/v1/auth/logout`
  Users              `GET /api/v1/users/profile`
  Movies             `GET /api/v1/movies`
  Movies             `GET /api/v1/movies/:id`
  Categories         `GET /api/v1/categories`
  Search             `GET /api/v1/search`
  Watch history      `GET /api/v1/watch-history`
  Download history   `GET /api/v1/download-history`
  Trending           `GET /api/v1/trending/daily`
  Trending           `GET /api/v1/trending/weekly`
  Admin analytics    `GET /api/v1/admin/analytics`
  Admin users        `/api/v1/admin/users`
  Admin movies       `/api/v1/admin/movies`

These are proposed contracts. HTTP methods, request schemas, response
envelopes, pagination, and error codes will be finalized during
implementation.

## 12. UI/UX requirements

The design direction is:

-   Dark, cinematic theme.
-   Purple accent lighting.
-   Subtle 3D depth and layered cards.
-   restrained glassmorphism.
-   Smooth, accessible interactions.
-   Clear typography and readable contrast.
-   Responsive movie poster grids.
-   Accessible forms and navigation.

### Responsive support

The application must support:

-   Mobile phones.
-   Tablets.
-   Desktop screens.

Layouts should adapt rather than simply shrink the desktop interface.

## 13. Security, privacy, and compliance

Minimum requirements:

-   Hash passwords using a suitable password-hashing algorithm.
-   Validate access and refresh tokens.
-   Rotate and revoke refresh tokens.
-   Enforce role-based authorization on the server.
-   Validate and sanitize request data.
-   Apply rate limits to sensitive endpoints.
-   Configure secure HTTP headers.
-   Configure CORS for known application origins.
-   Protect administrative endpoints.
-   Avoid logging passwords, tokens, or secrets.
-   Disclose relevant analytics and activity tracking.
-   Limit access to identifiable user activity.
-   Define retention and account-deletion policies.
-   Use authorized movie, streaming, and download sources.
-   Respect external provider embedding and access restrictions.

## 14. Non-functional requirements

  -----------------------------------------------------------------------
  Area                                Requirement
  ----------------------------------- -----------------------------------
  Performance                         Pagination, appropriate indexes,
                                      and efficient queries

  Scalability                         Modular backend and efficient
                                      analytics processing

  Maintainability                     Clear separation of HTTP, business,
                                      and data-access concerns

  Reliability                         Centralized error handling and
                                      operational logging

  Security                            Protected authentication and
                                      administrative operations

  Usability                           Responsive and accessible interface

  Documentation                       Setup guide and API documentation

  Testability                         Unit and integration tests for
                                      critical workflows
  -----------------------------------------------------------------------

## 15. Development roadmap

Development will proceed feature by feature. For each feature, complete
and test its backend before building the related frontend.

### Phase 1 --- Initial backend foundation

-   Initialize Node.js and Express.
-   Configure MongoDB and Mongoose.
-   Establish the MVC/service/repository structure.
-   Configure environment variables.
-   Add centralized error handling.
-   Add request validation foundations.
-   Add API versioning.
-   Add a health-check endpoint.
-   Configure development scripts and Git.

### Phase 2 --- Authentication

-   Registration and login APIs.
-   Password hashing.
-   Access and refresh tokens.
-   Refresh-token rotation and revocation.
-   Logout.
-   Authentication and role-authorization middleware.
-   Test backend, then build login and registration UI.

### Phase 3 --- Movies and categories

-   Movie and category schemas.
-   Movie and category APIs.
-   Admin movie-management APIs.
-   Test backend, then build catalog and detail UI.

### Phase 4 --- Search

-   Search API.
-   Search event tracking.
-   Search validation and indexing.
-   Test backend, then build search UI.

### Phase 5 --- Streaming and downloads

-   Authorized streaming-source management.
-   Authorized download-source management.
-   Link-click tracking.
-   Test backend, then build player and download UI.

### Phase 6 --- User histories

-   Watch-history APIs.
-   Download-history APIs.
-   Test backend, then build user dashboard and history UI.

### Phase 7 --- Trending

-   Activity-event pipeline.
-   Deduplication rules.
-   Daily trending calculation.
-   Rolling seven-day trending calculation.
-   Test backend, then build trending UI.

### Phase 8 --- Admin panel and analytics

-   User management.
-   Analytics APIs.
-   User activity inspection with access controls.
-   Audit logs.
-   Test backend, then build admin interface.

### Phase 9 --- Ad-blocker recommendation

-   First-visit recommendation state.
-   Optional recommendation popup.
-   Official extension-store link.
-   Skip-and-continue behavior.
-   Persistent way to reopen the recommendation.
-   Browser compatibility handling.
-   Test behavior, then build the UI.

### Phase 10 --- Quality assurance and deployment

-   Unit and integration tests.
-   Security testing.
-   Performance optimization.
-   Production configuration.
-   Deployment and monitoring.

## 16. Acceptance criteria

The initial product release is acceptable when:

-   Users can register and log in securely.
-   Access and refresh-token flows work as designed.
-   Admin-only operations are protected server-side.
-   Admins can create, update, and delete or unpublish movies.
-   Categories can be managed.
-   Users can search and browse movies.
-   Authorized streaming embeds work where providers permit them.
-   Authorized download links are available.
-   Watch and download histories are separate.
-   Download clicks are not misrepresented as completed downloads.
-   Activity events are recorded and deduplicated according to defined
    rules.
-   Daily and weekly trending lists are calculated correctly.
-   Admins can view appropriate analytics and manage users.
-   Sensitive admin actions are audited.
-   The ad-blocker recommendation is optional, appears on first visit,
    can be skipped, and remains accessible later.
-   The application works across mobile, tablet, and desktop layouts.
-   Privacy, retention, and content-authorization requirements are
    documented.

## 17. First development milestone

The first milestone is only the initial backend foundation.

### Deliverables

1.  Node.js project initialization.
2.  Express server configuration.
3.  MongoDB connection.
4.  Mongoose configuration.
5.  Initial MVC folder structure.
6.  Environment configuration.
7.  Centralized error handling.
8.  Basic health-check API.
9.  Development scripts.
10. Git repository setup.
11. Initial README with setup instructions.

Authentication, movies, analytics, and frontend features will be
implemented in later phases.

------------------------------------------------------------------------

## 18. Product direction summary

BingeLoop will be a modular MERN movie-discovery platform with secure
user accounts, authorized streaming and download sources, separate user
histories, activity-based daily and weekly trending, administrative
management, analytics, and an optional first-visit ad-blocker
recommendation.

The team will follow a backend-first, feature-by-feature development
process. The immediate next task is **Phase 1: Initial Backend
Foundation**.
