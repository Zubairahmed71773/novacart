# 🧑‍💻 Installation Guide — run NovaCart on your computer

This guide assumes you are on **Windows** (macOS/Linux commands are shown where they differ).
Take it slowly, one step at a time. Total time: about 15 minutes the first time.

---

## Step 0 — Install the tools (one time only)

| Tool | Why | Download |
|---|---|---|
| **Python 3.11 or newer** | runs the Django backend | https://www.python.org/downloads/ — ⚠️ tick **"Add python.exe to PATH"** in the installer |
| **Node.js 18 or newer (LTS)** | runs the React frontend | https://nodejs.org |
| **Git** | upload to GitHub | https://git-scm.com/downloads |
| **VS Code** (recommended) | code editor | https://code.visualstudio.com |

Check that they work. Open **Command Prompt** (or the VS Code terminal) and type:

```bash
python --version     # should print Python 3.11.x or higher
node --version       # should print v18.x or higher
git --version
```

> If `python` is "not recognized", reinstall Python and tick **Add to PATH**.

---

## Step 1 — Unzip the project

1. Unzip `novacart.zip`, for example to `C:\Projects\novacart`.
2. Open the folder in VS Code: **File → Open Folder → novacart**.
3. Open a terminal in VS Code: **Terminal → New Terminal**.

---

## Step 2 — Start the backend (Django API)

### Option A: one-click setup (easiest)

```bash
cd backend
setup.bat
```

On macOS/Linux use `bash setup.sh`.

This creates a virtual environment, installs the packages, creates the **SQLite database** and fills it with demo data.

### Option B: the same thing manually (so you understand each step)

```bash
cd backend
python -m venv venv              # 1. create an isolated Python environment
venv\Scripts\activate            # 2. activate it   (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt  # 3. install Django and friends
copy .env.example .env           # 4. create your settings file (macOS/Linux: cp)
python manage.py makemigrations  # 5. prepare the database tables
python manage.py migrate         # 6. create the tables in db.sqlite3
python manage.py seed            # 7. add demo products, users, coupons and orders
```

> 💡 **Why SQLite?** It is a database stored in a single file (`db.sqlite3`). You don't need to install anything, so it's perfect for development. Online we switch to free PostgreSQL by setting one variable (see DEPLOYMENT.md).

### Run the server

```bash
venv\Scripts\activate        # only if not already active - you will see (venv) in the prompt
python manage.py runserver
```

✅ Check it works — open these in your browser:

- http://localhost:8000/api/health/ → `{"status": "ok"}`
- http://localhost:8000/api/docs/ → interactive API documentation (Swagger)
- http://localhost:8000/admin/ → Django admin (login `admin@novacart.com` / `Admin@12345`)

**Leave this terminal running.**

---

## Step 3 — Start the frontend (React)

Open a **second** terminal (the `+` button in VS Code):

```bash
cd frontend
copy .env.example .env     # macOS/Linux: cp .env.example .env
npm install                # downloads React, Tailwind, etc. (2-3 minutes, once)
npm run dev
```

Your browser opens **http://localhost:5173** — that's your store! 🎉

---

## Step 4 — Try everything (demo checklist)

| Try this | How |
|---|---|
| Log in as a customer | `demo@novacart.com` / `Demo@12345` (or click "Customer" on the login page) |
| Log in as admin | `admin@novacart.com` / `Admin@12345` → you land on `/admin` |
| Live search | type "head" in the search bar |
| Filters | Shop → price range, rating, brand, in stock, on sale |
| Coupon | add items to cart → `WELCOME10` |
| Checkout | pay with Cash on Delivery or demo card `4242 4242 4242 4242` |
| Invoice | after ordering → "Download invoice (PDF)" |
| Order tracking | Admin → Orders → change status → the customer gets a notification 🔔 |
| Chat | click the chat bubble → ask "shipping?" → answer as admin in Support inbox |
| Dark mode / language | moon icon and globe icon in the navbar (Urdu switches to right-to-left) |
| Compare | click the ⇄ icon on 2-4 product cards → "Compare" |
| Emails | register a new account → the verification email is printed in the **backend terminal**; copy the link into the browser |

---

## Step 5 — Run the automated tests

```bash
cd backend
venv\Scripts\activate
python manage.py test
```

You should see `OK`. Great screenshot for your report!

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| `'python' is not recognized` | Reinstall Python with **Add to PATH** ticked, then reopen the terminal. Or try `py` instead of `python`. |
| `venv\Scripts\activate` is blocked in PowerShell | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use **Command Prompt** instead. |
| `no such table: ...` | You skipped migrations: `python manage.py makemigrations` then `python manage.py migrate`. |
| Frontend shows "Cannot reach the server" | The backend terminal must be running `python manage.py runserver`. Check `frontend/.env` has `VITE_API_URL=http://localhost:8000/api`. |
| CORS error in browser console | Use exactly `http://localhost:5173` (not 127.0.0.1) or add your URL to `CORS_ALLOWED_ORIGINS` in `backend/.env`. |
| Port already in use | Backend: `python manage.py runserver 8001` (and update `VITE_API_URL`). Frontend: Vite picks the next port automatically. |
| A product photo doesn't load | The image comes from Unsplash; a placeholder letter is shown instead. You can change the URL in Admin → Products. |
| Start fresh | Delete `backend/db.sqlite3`, then run `migrate` and `seed` again. Or `python manage.py seed --reset`. |
| `npm install` errors | Make sure Node is 18+ (`node --version`). Delete `node_modules` and try again. |

---

## 📧 Optional: send real emails (Gmail)

1. Turn on 2-Step Verification on your Google account.
2. Create an **App Password**: Google Account → Security → App passwords.
3. In `backend/.env`:
   ```
   EMAIL_HOST_USER=yourname@gmail.com
   EMAIL_HOST_PASSWORD=the-16-letter-app-password
   DEFAULT_FROM_EMAIL=NovaCart <yourname@gmail.com>
   ```
4. Restart the backend. Verification, password-reset and order emails now arrive in real inboxes.
