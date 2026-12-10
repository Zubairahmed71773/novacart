# Free deployment WITHOUT a credit card (PythonAnywhere + Vercel)

This is the route that needs **no card at all**:

| Part | Host | Cost | Database |
|---|---|---|---|
| Backend (Django API) | PythonAnywhere (free "Beginner" account) | free | SQLite file (created by `migrate` + `seed`) |
| Frontend (React) | Vercel (Hobby plan, login with GitHub) | free | none |

Replace `<USERNAME>` with your PythonAnywhere username and `<username>` with the same name in lower case
(PythonAnywhere writes the web address in lower case). The username `JohnDoe5` gives
`https://johndoe5.pythonanywhere.com`, but the folder is `/home/JohnDoe5/`.

---

## Part 1 - Backend on PythonAnywhere

### 1. Account
1. Open https://www.pythonanywhere.com and choose **Create a Beginner account**.
2. Pick a short username, confirm the e-mail.

### 2. Bash console: get the code and install packages
Dashboard -> **New console: $ Bash**. Paste these one at a time (replace the repo address with your own):

```bash
git clone https://github.com/<YOUR-GITHUB-NAME>/novacart.git
cd novacart/backend
mkvirtualenv novacart --python=python3.12
pip install -r requirements.txt
```

If `python3.12` is not found, use `python3.10`, but then choose the same version later in step 5.

### 3. Create the `.env` file (production settings)
Still in the same console, paste the whole block. Change the three lines that contain `<username>` / `<USERNAME>`
and make a new `SECRET_KEY` first with:

```bash
python -c "import secrets;print(secrets.token_urlsafe(50))"
```

```bash
cat > .env << 'EOF'
SECRET_KEY=PASTE-THE-LONG-RANDOM-TEXT-HERE
DEBUG=False
ALLOWED_HOSTS=<username>.pythonanywhere.com
SECURE_SSL_REDIRECT=False
FRONTEND_URL=http://localhost:5173
CORS_ALLOWED_ORIGINS=http://localhost:5173
CSRF_TRUSTED_ORIGINS=https://<username>.pythonanywhere.com
EOF
```

Check with `cat .env`. (You will edit `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` again after Vercel.)

### 4. Create the database and demo data

```bash
python manage.py collectstatic --noinput
python manage.py makemigrations
python manage.py migrate
python manage.py seed
```

You should see `Done! 24 products, 60 orders.`

### 5. Create the web app
1. Top menu **Web** -> **Add a new web app** -> **Next**.
2. Choose **Manual configuration** (NOT "Django") -> **Python 3.12** (same version as step 2) -> **Next**.

> If you chose "Django" by mistake, it creates an empty `mysite` project. On the Web page press **Delete** and start again.

### 6. Fill the Web page
- **Source code:** `/home/<USERNAME>/novacart/backend`
- **Virtualenv:** `/home/<USERNAME>/.virtualenvs/novacart`
- **Static files:** URL `/static/`  ->  Directory `/home/<USERNAME>/novacart/backend/staticfiles`

### 7. WSGI file
Click the `/var/www/..._wsgi.py` link, delete everything, paste, **Save**:

```python
import os
import sys

path = '/home/<USERNAME>/novacart/backend'
if path not in sys.path:
    sys.path.insert(0, path)

os.environ['DJANGO_SETTINGS_MODULE'] = 'config.settings'

from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
```

### 8. Reload and test
Web tab -> green **Reload** button. Then open
`https://<username>.pythonanywhere.com/api/health/` and expect `{"status":"ok","database":true}`.
If not, open the **Error log** link on the Web page and read the last lines.

> Free accounts must press **Run until 1 month from today** on the Web tab once a month, otherwise the site is switched off.

---

## Part 2 - Frontend on Vercel

1. https://vercel.com -> **Sign Up** -> **Hobby** -> **Continue with GitHub**.
2. **Add New... -> Project**. If the repository list is empty, click the GitHub button on that page and install the Vercel app for your repository.
3. **Import** your `novacart` repository, then set:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Environment Variable:** `VITE_API_URL` = `https://<username>.pythonanywhere.com/api`  (ends in `/api`, nothing after it)
4. **Deploy**. Copy the final address, for example `https://novacart-xxxx.vercel.app`.

> If Vercel shows a "Cloning from GitHub / Create a private repository" screen, do not press Create. Go back to https://vercel.com/new and use **Import Git Repository** so Vercel is connected to your GitHub account.

---

## Part 3 - Connect them (CORS), the step people forget

Until you do this, the Vercel site opens but shows no products.

In a PythonAnywhere Bash console:

```bash
cd ~/novacart/backend
nano .env
```

Change these three lines to your real Vercel address (no trailing `/`):

```
FRONTEND_URL=https://novacart-xxxx.vercel.app
CORS_ALLOWED_ORIGINS=https://novacart-xxxx.vercel.app
CSRF_TRUSTED_ORIGINS=https://<username>.pythonanywhere.com,https://novacart-xxxx.vercel.app
```

Save with `Ctrl+O`, `Enter`, `Ctrl+X`. Then Web tab -> **Reload**. Refresh the Vercel site: products appear.

Finally test: log in as `admin@novacart.com` / `Admin@12345`, then change the admin password
(Profile -> Change password) before showing the project to anyone.

---

## Optional: use a cloud PostgreSQL (Neon)
Neon works on Render/Railway-style hosts. PythonAnywhere free accounts can only reach a short list of web sites,
so Neon will not connect from there. Keep SQLite on PythonAnywhere.
