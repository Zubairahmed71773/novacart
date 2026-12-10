# NovaCart: shuru kaise karein (Roman Urdu, step by step)

Yeh ek complete e-commerce website hai: **React** (frontend) + **Django REST** (backend). Neeche ke steps order mein karein, koi step na chhorein.
Har command aap ko **Anaconda PowerShell Prompt** ya **VS Code / Sublime ke terminal** mein chalani hai.

---

## Step 0: Tools install (sirf pehli baar)

| Tool | Kyun | Link |
|---|---|---|
| Python 3.11 ya naya | backend | python.org (installer mein **Add to PATH** tick karein) |
| Node.js LTS (18+) | frontend | nodejs.org |
| Git | GitHub par upload | git-scm.com |
| Editor (Sublime/VS Code) | code dekhne ke liye | sublimetext.com ya code.visualstudio.com |

Check karein (version aana chahiye):

```
python --version
node --version
git --version
```

## Step 1: Zip kholein

`novacart.zip` ko **Extract All** karein, jaise `C:\Users\<aap>\Music\novacart`. Terminal mein us folder mein jayein:

```
cd C:\Users\<aap>\Music\novacart
```

## Step 2: Backend chalayein (local)

```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py makemigrations
python manage.py migrate
python manage.py seed
python manage.py runserver
```

Anaconda use kar rahe hon to `python -m venv venv` aur `venv\Scripts\activate` ki jagah yeh karein:
`conda create -n novacart python=3.12 -y` phir `conda activate novacart`.

Check: browser mein http://localhost:8000/api/health/ kholein, yeh aana chahiye: `{"status":"ok","database":true}`.
Yeh terminal **khula rehne dein**.

Agar `migrate` par "ENGINE value" wala error aaye: `.env` file kholein, `DATABASE_URL=` wali line ke aage `#` laga dein ya line hata dein.

## Step 3: Frontend chalayein (local)

**Naya terminal** kholein:

```
cd C:\Users\<aap>\Music\novacart\frontend
copy .env.example .env
npm install
npm run dev
```

Browser mein http://localhost:5173 kholein. Website nazar aani chahiye.

Demo logins (seed command banata hai):

| Role | Email | Password |
|---|---|---|
| Admin | admin@novacart.com | Admin@12345 |
| Customer | demo@novacart.com | Demo@12345 |

Coupons: `WELCOME10`, `SAVE20`, `NOVA25`. Demo card: `4242 4242 4242 4242`.

## Step 4: GitHub par upload

1. github.com par **New repository** banayein, naam `novacart`, **Public**. README / .gitignore / license **tick na karein** (khali repo).
2. Project ke **root folder** (jahan `backend` aur `frontend` hain) mein:

```
git config --global user.name "Aap Ka Naam"
git config --global user.email "aap-ka-github-email@example.com"
git init
git add .
git commit -m "NovaCart e-commerce project"
git branch -M main
git remote add origin https://github.com/<AAP-KA-GITHUB-NAAM>/novacart.git
git push -u origin main
```

Agar push par **403 permission denied to <koi aur naam>** aaye, to purana saved Windows login kharab hai:

```
cmdkey /delete:git:https://github.com
git push -u origin main
```

Browser khulega, sahi GitHub account se login karein. (Phir bhi na chale to GitHub Settings -> Developer settings -> Personal access tokens se `repo` scope wala token banayein aur password ki jagah wohi paste karein.)

Agar repo mein pehle se README bana ho aur push reject ho, to sirf pehli baar `git push -u origin main --force` use karein.

**Kabhi `.env` file GitHub par upload na karein.** Yeh `.gitignore` mein pehle se hai.

## Step 5: Website ko live karein (free, bina card ke)

Poora tareeqa `docs/FREE_DEPLOY_NO_CARD.md` mein hai: **PythonAnywhere** (backend) + **Vercel** (frontend). Us file ko Step 1 se Part 3 tak order mein follow karein.

Yaad rakhein:
- Vercel par **Root Directory = `frontend`** aur `VITE_API_URL = https://<username>.pythonanywhere.com/api`.
- Vercel link milne ke baad PythonAnywhere ki `.env` mein `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` update karein aur **Reload** dabayein, warna products nahi dikhenge.
- Live hone ke baad admin ka password badal dein.

## Step 6: Report ke liye screenshots

Neeche ki cheezon ke screenshots lein (har cheez ek figure banegi):

1. Terminal: `pip install` aur `migrate` + `seed` ka natija
2. Editor mein folder structure aur ek code file
3. Backend chalte hue (`runserver` ke logs)
4. Frontend chalte hue (`npm run dev`, ready message)
5. `git commit` aur `git push` ka natija
6. GitHub repository page
7. PythonAnywhere Web tab aur `/api/health/` ka JSON
8. Vercel "Deployed to Production" page
9. Live website: home, shop, product page, cart, checkout, admin dashboard

Project ki technical details report ke liye `docs/ARCHITECTURE.md`, `docs/API.md` aur `docs/DATABASE_SCHEMA.md` mein hain.

## Mushkil aaye to

`docs/INSTALLATION.md` ke Troubleshooting section dekhein. Red error ka screenshot le kar madad maang lein.
