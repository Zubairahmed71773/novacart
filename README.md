# 🛍️ NovaCart — Premium E-Commerce Platform

> **Beginner? Start with [START_HERE_ROMAN_URDU.md](START_HERE_ROMAN_URDU.md)**, and for free hosting without a card see [docs/FREE_DEPLOY_NO_CARD.md](docs/FREE_DEPLOY_NO_CARD.md).


> A full-stack, production-style online store built with **React + Django REST Framework**.
> University semester project — designed to look and work like a real commercial store.

![React](https://img.shields.io/badge/React-18-61DAFB) ![Django](https://img.shields.io/badge/Django-5.1-092E20) ![Tailwind](https://img.shields.io/badge/Tailwind-3.4-38BDF8) ![JWT](https://img.shields.io/badge/Auth-JWT-black) ![License](https://img.shields.io/badge/license-MIT-green)

---

## ✨ What's inside

| Area | Features |
|---|---|
| **Shopping** | Landing & personalised home page, product listing with advanced filters, category pages, product details with gallery, reviews & ratings, wishlist, cart, coupons, secure checkout, order confirmation, order history, live order tracking, PDF invoices |
| **Accounts** | Register / login with JWT, email verification, password reset, profile, saved addresses, change password |
| **Smart features** | AI-powered recommendations, "frequently bought together", live search suggestions, product comparison, multi-vendor sellers, English / Urdu (RTL) / French, dark & light mode, real-time notifications, live support chat with FAQ bot, email notifications |
| **Admin dashboard** | Sales & revenue analytics with charts, CSV export, order management, product & inventory management, categories, customer management, coupons, support inbox |
| **Security** | JWT with refresh-token rotation & blacklist, PBKDF2 password hashing, rate limiting, CSRF protection, ORM (no raw SQL), XSS-safe rendering, server-side price validation, secure headers, secrets in environment variables |
| **DevOps** | Docker & docker-compose, GitHub Actions CI, Vercel / Netlify config, Render blueprint, automated tests |

## 🧱 Tech stack

**Frontend:** React 18 · Vite · Tailwind CSS · Redux Toolkit · Framer Motion · Axios · React Router · Recharts
**Backend:** Django 5 · Django REST Framework · SimpleJWT · django-filter · drf-spectacular (Swagger) · ReportLab (PDF)
**Database:** SQLite locally (zero setup) → free PostgreSQL on [Neon](https://neon.tech) in production
**Hosting:** Vercel (frontend) · Render (backend) · GitHub Actions (CI/CD)

## 🚀 Quick start (5 minutes)

You need **Python 3.11+** and **Node.js 18+** installed.

```bash
# 1) Backend  (terminal 1)
cd backend
setup.bat              # Windows   (macOS/Linux: bash setup.sh)
venv\Scripts\activate  # Windows   (macOS/Linux: source venv/bin/activate)
python manage.py runserver

# 2) Frontend (terminal 2)
cd frontend
copy .env.example .env # Windows   (macOS/Linux: cp .env.example .env)
npm install
npm run dev
```

Open **http://localhost:5173** 🎉

| Account | Email | Password |
|---|---|---|
| Admin | `admin@novacart.com` | `Admin@12345` |
| Customer | `demo@novacart.com` | `Demo@12345` |

Coupons to try: `WELCOME10`, `SAVE20`, `NOVA25` · Demo card: `4242 4242 4242 4242`

👉 Full beginner guide: **[docs/INSTALLATION.md](docs/INSTALLATION.md)**

## 📚 Documentation

| Document | What it covers |
|---|---|
| [INSTALLATION.md](docs/INSTALLATION.md) | Step-by-step local setup + troubleshooting |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | GitHub → Neon → Render → Vercel → custom domain & SSL |
| [API.md](docs/API.md) | Every REST endpoint (live Swagger docs at `/api/docs/`) |
| [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | Tables, relationships and ER diagram |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Folder structure, design decisions, security, recommendation algorithm, presentation tips |

## 🗂️ Project structure

```
novacart/
├── backend/                 Django REST API
│   ├── config/              settings, urls, wsgi
│   ├── apps/
│   │   ├── core/            shared helpers, emails, seed command, tests
│   │   ├── accounts/        users, JWT auth, verification, addresses
│   │   ├── products/        catalog, vendors, reviews, wishlist, recommendations
│   │   ├── orders/          checkout, coupons, tracking, PDF invoices
│   │   ├── notifications/   in-app notifications
│   │   ├── support/         contact form + live chat
│   │   └── analytics/       admin sales dashboard
│   └── requirements.txt
├── frontend/                React app
│   └── src/
│       ├── api/             axios client + all endpoints
│       ├── store/           Redux Toolkit slices
│       ├── components/      reusable UI (layout, common, product)
│       ├── pages/           every page (+ admin/, auth/)
│       ├── i18n/            translations (en, ur, fr)
│       └── hooks/, utils/
├── docs/                    all documentation
├── docker-compose.yml
├── render.yaml
└── .github/workflows/ci.yml
```

## 🧪 Tests

```bash
cd backend
python manage.py test
```

## 📄 License

MIT — built for educational purposes as a university semester project.
