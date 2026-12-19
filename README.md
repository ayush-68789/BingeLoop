# BingeLoop

A responsive, cinematic movie-discovery platform built with the MERN stack: MongoDB, Express.js, React, and Node.js.

BingeLoop is designed to help users discover movies, browse by category, search the catalog, and access authorized streaming players and download sources. It also includes user accounts, separate watch and download histories, activity-based trending, and an administration dashboard.

## Deployment

Use the root `render.yaml` Blueprint for a combined deployment, or deploy the frontend and backend as separate Node services. See [deployment instructions](docs/DEPLOYMENT.md).

## Site Studio

Open the admin dashboard and select **Site Studio**. Choose a public page and edit its settings beside the live preview. The preview supports desktop, tablet, and mobile widths and can be expanded. Browse links inside the preview to open a movie and edit its metadata or categories.

Site Studio supports homepage copy and background video, page headings, accent colors, heading fonts, card corners, hero layout, section order, section visibility, and sakura petals. Video can be supplied by URL or uploaded from a device using the existing Cloudinary configuration. Publish site settings and movie changes separately. Movie links remain managed on the Links page.

Preview changes stay in the studio until published. The preview uses a signed-out profile view and does not record viewing activity. Production hosting must serve the React application for `/__preview` and other client-side routes.

## Browse sections

Open **Admin Dashboard → Browse Sections** to create separate rows of movie cards on `/browse`. Choose automatic categories, manual movie selection, or both. Automatic sections include active movies matching any selected category, newest first. Set the position, movie limit, and visibility for each section. Featured can also be renamed, repositioned, or hidden.

The section editor shows a live preview of matching movies before saving. Category selection happens in the editor. Browse displays each section’s heading and cards without category tabs.

Catalog positions and movie positions start at 1. Use the catalog arrows or edit its position to reorder homepage sections. Set a movie’s position in the live preview to prioritize it within that catalog. Remove a movie or exclude a category to omit matching titles from that catalog. Featured supports the same controls and can be removed from the homepage and restored from Catalog Management.

Changes to movie categories are reflected on the next homepage load. Deleting a catalog leaves its movies in the library.

> **Project status:** Product requirements are documented. Development is planned in phases, beginning with the backend foundation. Features described here are planned unless their implementation is explicitly present in the repository.

## Contents

- [Project goals](#project-goals)
- [Planned features](#planned-features)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Development workflow](#development-workflow)
- [API conventions](#api-conventions)
- [Security and content requirements](#security-and-content-requirements)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## Project goals

- Provide a responsive movie-discovery experience across mobile, tablet, and desktop.
- Organize the catalog into manageable movie categories and provide search.
- Support secure user authentication and role-based administration.
- Keep watch history and download-link history separate.
- Calculate daily and rolling seven-day trending lists from user activity.
- Give administrators tools for catalog management, user management, and analytics.
- Offer an optional ad-blocker recommendation without requiring users to install an extension.

## Planned features

### Movie discovery

- Homepage with movie categories and search.
- Movie cards and detail pages.
- Movie metadata such as synopsis, release year, language, cast, director, and duration.
- Responsive, dark cinematic UI with purple accents and subtle depth effects.

### Accounts and histories

- User registration, login, and logout.
- JWT access-token and refresh-token authentication.
- Protected user and administrator routes.
- Separate watch history and download-link click history.

### Streaming and downloads

- Support for authorized external streaming-player embeds when the provider permits iframe embedding.
- Support for authorized external download links.
- Track download-link clicks; do not treat a click as proof that a file was downloaded.
- Do not bypass provider restrictions such as `X-Frame-Options` or CSP `frame-ancestors`.

### Trending and analytics

- Daily trending based on a rolling 24-hour window.
- Weekly trending based on a rolling seven-day window.
- Initial proposed event weights:

  | Activity | Initial weight |
  |---|---:|
  | Unique movie search | 1 |
  | Unique movie detail visit | 1 |
  | Unique watch start | 3 |
  | Unique download-link click | 2 |

- Proposed initial eligibility threshold: 100 points.
- Up to ten eligible movies per trending period.
- Weights, threshold, deduplication, and recalculation frequency are configurable product decisions and should be validated against real usage.

### Administration

- Movie and category management.
- User search and account management.
- Analytics for searches, detail visits, watch starts, and download-link clicks.
- Audit records for sensitive administrative actions.

### Ad-blocker recommendation

- Optional first-visit recommendation for a compatible ad-blocking extension.
- A clear skip-and-continue choice.
- A persistent way to access the recommendation later.
- No silent extension installation and no blocking access when a user skips it.

For the complete requirements and acceptance criteria, see [`docs/BingeLoop_PRD.md`](docs/BingeLoop_PRD.md).

## Technology stack

| Layer | Planned technology |
|---|---|
| Frontend | React.js |
| Backend | Node.js and Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT access and refresh tokens |
| Password hashing | bcrypt |
| Validation | Zod or Joi |
| API documentation | Swagger / OpenAPI |
| Testing | Jest and Supertest |
| Version control | Git and GitHub |

The implementation may use JavaScript or TypeScript; that choice should be made explicitly before project scaffolding.

## Repository structure

The intended repository layout is:

```text
BingeLoop/
├── README.md
├── docs/
│   └── BingeLoop_PRD.md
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
│   │   ├── jobs/
│   │   ├── database/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
└── frontend/
    └── (to be added during the frontend phases)
```

This is the planned structure, not a claim that all directories or features have already been implemented.

## Getting started

### Prerequisites

Install the following before running the project:

- Node.js (use a current supported LTS release).
- npm (normally installed with Node.js).
- MongoDB, either locally or through a managed MongoDB service.
- Git.

### Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd BingeLoop
```

Replace `<YOUR_GITHUB_REPOSITORY_URL>` with the repository URL.

### Backend setup

The backend setup instructions will become executable after the Phase 1 scaffold and `backend/package.json` are committed.

The intended setup flow is:

```bash
cd backend
npm install
cp .env.example .env
```

Fill in the required values in `backend/.env`, then run the development script defined in `backend/package.json`:

```bash
npm run dev
```

> If the backend scaffold has not yet been created, these commands are a setup outline rather than runnable project instructions.

### Frontend setup

The React application will be added in a later phase. Once its package manifest exists, install its dependencies from the `frontend/` directory using the scripts documented there.

## Environment variables

The backend should use environment variables for configuration. Never commit real secrets or production credentials.

The eventual `backend/.env.example` should document the variables selected during implementation. Expected configuration categories include:

| Variable | Purpose |
|---|---|
| `PORT` | Backend HTTP port |
| `NODE_ENV` | Runtime environment |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Secret used to sign access tokens |
| `JWT_REFRESH_SECRET` | Secret used to sign refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | Access-token lifetime |
| `JWT_REFRESH_EXPIRES_IN` | Refresh-token lifetime |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS |

Exact names, defaults, and token lifetimes must match the implemented configuration. Use strong, unique secrets in each environment.

## Development workflow

BingeLoop follows a **backend-first, feature-by-feature** workflow:

1. Establish the shared backend foundation.
2. Implement one feature's backend, including validation and tests.
3. Build the corresponding frontend.
4. Verify the complete feature end to end.
5. Move to the next feature.

### Planned phases

1. Initial backend foundation.
2. Authentication and authorization.
3. Movies and categories.
4. Search.
5. Authorized streaming and download sources.
6. Watch and download histories.
7. Trending calculations.
8. Admin panel and analytics.
9. Ad-blocker recommendation.
10. Quality assurance and deployment.

## API conventions

The planned API base path is:

```text
/api/v1
```

Proposed route groups include:

| Area | Example route |
|---|---|
| Authentication | `/api/v1/auth/register` |
| Authentication | `/api/v1/auth/login` |
| Authentication | `/api/v1/auth/refresh` |
| Movies | `/api/v1/movies` |
| Categories | `/api/v1/categories` |
| Search | `/api/v1/search` |
| Watch history | `/api/v1/watch-history` |
| Download history | `/api/v1/download-history` |
| Daily trending | `/api/v1/trending/daily` |
| Weekly trending | `/api/v1/trending/weekly` |
| Admin analytics | `/api/v1/admin/analytics` |

These are proposed endpoints. Request and response schemas, pagination, status codes, and error formats will be documented as the APIs are implemented.

## Security and content requirements

- Store password hashes, never plaintext passwords.
- Protect private routes and enforce administrator permissions on the backend.
- Rotate and revoke refresh tokens.
- Validate request data and apply rate limits to sensitive endpoints.
- Keep secrets out of source control and logs.
- Restrict CORS to the intended frontend origins.
- Collect only the activity data needed for product functionality and analytics.
- Define data retention, account deletion, and privacy practices.
- Use only movie content and streaming/download sources that BingeLoop is authorized to present.
- Respect external providers' embedding, access, and security restrictions.
- Never silently install browser extensions or require users to install the recommended extension.

## Documentation

- [Product Requirements Document](docs/BingeLoop_PRD.md) — product scope, functional requirements, architecture, roadmap, and acceptance criteria.

As implementation progresses, add documentation for:

- Backend setup and configuration.
- API reference.
- Database models and indexes.
- Authentication and authorization.
- Testing and deployment.

## Contributing

Contributions should follow the project's architecture and development workflow.

1. Create a branch for the change.
2. Keep changes focused and consistent with the PRD.
3. Add or update tests for changed behavior.
4. Update documentation when APIs, configuration, or workflows change.
5. Open a pull request describing the change and its verification.

Do not commit `.env` files, credentials, private keys, or other secrets.

## License

No license has been selected yet. Until a license is added to the repository, do not assume that the source code is available for reuse, redistribution, or commercial use.
