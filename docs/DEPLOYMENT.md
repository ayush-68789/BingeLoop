# Deployment

## Render: one service

The root `render.yaml` builds and serves the frontend and API together. Browser routes, including movie details and Site Studio previews, are served by the application.

1. Connect the Git repository to Render and create a Blueprint from `render.yaml`.
2. Provide `MONGODB_URI` when prompted. Use a MongoDB instance reachable by the service.
3. Deploy. Render supplies the public URL and port. The Blueprint generates the application secrets.
4. If needed, add `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` to the backend service for the existing admin bootstrap.
5. For poster and video uploads, add the existing `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` variables.

The free service may sleep when idle. The first request after a sleep can take longer.

## Separate frontend and backend services

Deploy the backend as a Node web service with root directory `server`, build command `npm ci`, and start command `npm start`. Leave `SERVE_CLIENT` unset. Supply `MONGODB_URI`, the existing application secret variables listed in `server/.env.example`, and any optional admin or upload settings.

Deploy the frontend as a Node web service with root directory `client`, build command `npm ci && npm run build`, and start command `npm start`. Set `BACKEND_URL` to the backend's HTTP or HTTPS origin. The frontend serves the built app and forwards `/api` requests, including uploads and response cookies, to the backend.

Set the backend's `CLIENT_URL` to the frontend's public origin, and `NODE_ENV` to `production`. The hosting provider supplies `PORT` to each service. The frontend's `BACKEND_URL` is a runtime variable and does not need a Vite rebuild when changed.

For other Node hosts, use the same commands and environment variables. The frontend must run as a Node service for this forwarding arrangement.

## Local development

Run `npm ci` in both `server` and `client`. Start `npm run dev` in each directory. Vite forwards local API requests to the backend on port 5050.

The client reads `client/.env` for local settings. Set `BACKEND_URL` to the backend origin, for example `http://localhost:5050`. Set `VITE_ADMIN_PATH` to the desired dashboard path and restart Vite after changes. The example file lists the available client settings.

For a separately hosted Node frontend, set `BACKEND_URL` in the frontend hosting dashboard to the backend origin, for example `https://your-api.onrender.com`. The frontend server reads this at runtime. Keep the local `.env` out of Git.

For a static Vercel deployment, `BACKEND_URL` alone does not configure routing. Configure Vercel to forward `/api/*` to the Render backend and serve `index.html` for client-side routes. The Node frontend server does not run in a static deployment.

## Checks

Open `/api/health` on the frontend URL, then reload a nested route such as `/browse`. Verify login and, if configured, a media upload using the deployed application.
