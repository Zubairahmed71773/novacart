# 🌍 Deployment Guide — put NovaCart online for free

Final result:

```
 Users ──► Vercel (React frontend, HTTPS)  ──►  Render (Django API, HTTPS)  ──►  Neon (PostgreSQL)
            novacart.vercel.app                novacart-api.onrender.com       free database
```

Everything below is **free** and needs no credit card (as of 2026 — check each site's current free plan).

> ⏰ **Do this a few days before your presentation**, not the night before.

---

## Step 1 — Push the project to GitHub

1. Create an account at https://github.com and click **New repository** → name it `novacart` → **Create** (leave it empty, no README).
2. In a terminal inside the `novacart` folder, first create the migration files so they're saved in Git:

```bash
cd backend
venv\Scripts\activate
python manage.py makemigrations
cd ..
```

3. Upload:

```bash
git init
git add .
git commit -m "NovaCart e-commerce platform"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/novacart.git
git push -u origin main
```

✅ Your `.env` files and `db.sqlite3` are **not** uploaded (they're in `.gitignore`) — that is correct and secure.

✅ GitHub Actions now runs your tests automatically: see the **Actions** tab (CI).

---

## Step 2 — Create the free database (Neon PostgreSQL)

1. Go to https://neon.tech → sign up with GitHub.
2. **Create project** → name `novacart` → region closest to you (e.g. *AWS Asia Pacific (Singapore)* for Pakistan).
3. On the dashboard click **Connect** and copy the connection string. It looks like:
   ```
   postgresql://neondb_owner:xxxxx@ep-cool-name-123456.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
4. Keep it secret — it's your `DATABASE_URL`.

> Why Neon instead of SQLite online? Free servers like Render erase their disk on every restart, so a SQLite file would lose your orders. Neon keeps your data permanently.

---

## Step 3 — Deploy the backend (Render)

1. Go to https://render.com → sign up with GitHub.
2. **New + → Web Service** → connect your `novacart` repository.
3. Fill in:

| Setting | Value |
|---|---|
| Name | `novacart-api` |
| Root Directory | `backend` |
| Runtime | Python 3 |
| Build Command | `./build.sh` |
| Start Command | `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 60` |
| Instance type | **Free** |

4. **Environment variables** (Advanced → Add Environment Variable):

| Key | Value |
|---|---|
| `PYTHON_VERSION` | `3.12.7` |
| `DEBUG` | `False` |
| `SECRET_KEY` | a long random string — generate one with `python -c "import secrets; print(secrets.token_urlsafe(50))"` |
| `DATABASE_URL` | your Neon string from Step 2 |
| `FRONTEND_URL` | `https://novacart.vercel.app` (update after Step 4) |
| `CORS_ALLOWED_ORIGINS` | `https://novacart.vercel.app` |
| `CSRF_TRUSTED_ORIGINS` | `https://novacart.vercel.app` |

5. Click **Create Web Service**. The first build takes ~5 minutes. `build.sh` automatically migrates the database and loads the demo data.
6. Test: open `https://novacart-api.onrender.com/api/health/` → `{"status":"ok","database":true}`.

> If `build.sh` fails with "Permission denied", run `git update-index --chmod=+x backend/build.sh`, commit and push again.
> Alternative: **New + → Blueprint** uses the included `render.yaml` to fill most of this in for you.

⚠️ **Free plan note:** the server sleeps after 15 minutes without visitors and takes ~50 seconds to wake up. **Open the site 2 minutes before your presentation** to wake it.

---

## Step 4 — Deploy the frontend (Vercel)

1. Go to https://vercel.com → sign up with GitHub.
2. **Add New → Project** → import `novacart`.
3. Settings:

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

4. **Environment Variables**: `VITE_API_URL` = `https://novacart-api.onrender.com/api`
5. **Deploy**. In ~1 minute you get `https://novacart.vercel.app` (or similar).
6. If your Vercel URL is different from what you entered in Step 3, update `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` on Render (Environment tab) — Render redeploys automatically.

✅ `vercel.json` already handles page refreshes (SPA routing) and security headers.

**CI/CD:** from now on, every `git push` to `main` → GitHub Actions runs the tests → Vercel and Render redeploy automatically.

### Optional: Netlify instead of Vercel
New site → import from GitHub → Base directory `frontend` → it reads `netlify.toml` automatically → add `VITE_API_URL` under Site settings → Environment variables.

---

## Step 5 — Custom domain & SSL (optional)

1. Get a domain — free options: a `.me` domain from the **GitHub Student Developer Pack** (Namecheap), or buy a cheap `.com`/`.pk`.
2. **Frontend:** Vercel → Project → Settings → Domains → add `www.yourdomain.com`. Vercel shows a DNS record (usually `CNAME → cname.vercel-dns.com`). Add it at your domain provider.
3. **Backend:** Render → your service → Settings → Custom Domains → add `api.yourdomain.com` → add the `CNAME` record it shows.
4. **SSL (HTTPS):** both Vercel and Render issue free Let's Encrypt certificates automatically within minutes. Nothing to configure. 🔒
5. Update the env variables with the new addresses:
   - Vercel: `VITE_API_URL=https://api.yourdomain.com/api` → Redeploy
   - Render: `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` = `https://www.yourdomain.com`

---

## Step 6 — Production checklist ✅

- [ ] `DEBUG=False` on Render
- [ ] Strong unique `SECRET_KEY`
- [ ] **Change the admin password** (log in → Profile → Security), because the demo password is public in the README
- [ ] Database is Neon PostgreSQL, not SQLite
- [ ] `CORS_ALLOWED_ORIGINS` contains only your frontend URL
- [ ] HTTPS works on both URLs (padlock in the browser)
- [ ] GitHub Actions shows a green ✔
- [ ] Optional: Gmail SMTP variables set so real emails are sent

## Running with Docker (alternative)

If Docker Desktop is installed, run everything (PostgreSQL + backend + frontend) with one command:

```bash
docker compose up --build
```

Frontend: http://localhost:3000 · API: http://localhost:8000/api/docs/
