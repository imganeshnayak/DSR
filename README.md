# DSR — BVC Work & Fee Tracker

React/Vite frontend (`client/`), Express/Mongoose backend (`server/`), and MongoDB for persistence.

## Deployment setup

Hosting: **MongoDB Atlas** (database), **Render** (API), **Netlify** (frontend; Vercel config also included as an alternative).

### 1. MongoDB Atlas

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user and copy the connection string (`Connect → Drivers → Node.js`), e.g.
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/dsr?retryWrites=true&w=majority`.
3. Under **Network Access**, allow `0.0.0.0/0` (or Render's outbound IPs) so Render can connect.

### 2. Render (backend API)

The repo includes `render.yaml` (Render Blueprint) configured for `server/`:

- **Build**: `npm ci --omit=dev`
- **Start**: `npm start`
- **Health check**: `/api/health` (returns 200 only when MongoDB is connected)

Either deploy via **New → Blueprint** and select this repo, or create a **Web Service** manually with root directory `server` and the same commands.

Set these environment variables in Render:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGO_URI` | Atlas connection string from step 1 |
| `JWT_SECRET` | Long random secret (Blueprint generates one automatically) |
| `CLIENT_URL` | Your Netlify URL, e.g. `https://dsr.netlify.app` (update after step 3) |

Copy the Render service URL (e.g. `https://dsr-server.onrender.com`) for the next step.

> Render's free plan sleeps after inactivity; the first request after idle may take ~30–60s.

### 3. Netlify (frontend)

`netlify.toml` at the repo root configures the build automatically (`base = "client"`, `command = "npm run build"`, `publish = "dist"`) plus the React Router SPA redirect.

1. In Netlify: **Add new site → Import an existing project → GitHub** and select `imganeshnayak/DSR`.
2. Keep the auto-detected settings from `netlify.toml` and deploy.
3. Under **Site configuration → Environment variables**, add:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api` (add after step 2 / when the Render URL exists, then **Trigger a deploy** — Vite bakes this value at build time).
   - Alternatively, uncomment the `/api/*` proxy redirect in `netlify.toml` so you can change the backend URL without rebuilding.
4. Copy the Netlify site URL (e.g. `https://dsr.netlify.app`) and set it as `CLIENT_URL` on Render so CORS allows requests.

**Alternative — Vercel:** import the repo with **Root Directory** `client` (`client/vercel.json` configures Vite and SPA rewrites), set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api`, then set `CLIENT_URL` on Render to the Vercel URL.

### Environment variables reference

**Backend (`server/`)**

| Variable | Description |
| --- | --- |
| `PORT` | Listen port (Render sets this automatically; defaults to `5000`) |
| `MONGO_URI` | MongoDB connection string; in-memory fallback is used if unset in development |
| `JWT_SECRET` | Secret used for signing tokens |
| `CLIENT_URL` | Comma-separated allowed frontend origins |
| `NODE_ENV` | `production` enables DB connection retries and requires MongoDB |

**Frontend (`client/`)**

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Backend API base URL including `/api`; omit in local dev to use Vite's proxy |

## Local development

```powershell
Copy-Item .env.example .env      # set JWT_SECRET
docker compose up --build        # MongoDB + API (:5000) + frontend (:5173)
```

Or run locally with a MongoDB instance:

```powershell
cd server; Copy-Item .env.example .env; npm install; npm run dev
cd client; npm install; npm run dev
```

Never commit `.env` files with real credentials.
