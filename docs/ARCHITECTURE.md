# 🏛️ Architecture, Security & Presentation Notes

Use this document for the **technical chapters of your project report** and for your presentation.

## 1. System architecture

```
┌──────────────────────────┐   HTTPS + JSON (REST)   ┌──────────────────────────┐        ┌──────────────┐
│  React SPA (Vercel)      │ ──────────────────────► │  Django REST API (Render)│ ─────► │ PostgreSQL   │
│  Redux Toolkit store     │ ◄────────────────────── │  JWT auth, business logic│        │ (Neon)       │
│  Tailwind + Framer Motion│   Authorization: Bearer │  Gunicorn + WhiteNoise   │        └──────────────┘
└──────────────────────────┘                         └──────────────────────────┘
                                                             │ SMTP (Gmail) → emails
```

- **Client-server, stateless API**: the backend keeps no session for the shop; every request carries a JWT. That lets it scale horizontally (add more servers behind a load balancer).
- **Separation of concerns**: the frontend handles presentation only; all business rules (prices, stock, coupons, permissions) live on the server.

## 2. Backend structure (clean, modular Django apps)

Each feature is a self-contained Django app with the same layout:

| File | Responsibility |
|---|---|
| `models.py` | database tables |
| `serializers.py` | validation + JSON conversion (input validation layer) |
| `views.py` | HTTP endpoints (thin) |
| `services.py` | business logic (checkout, status changes) — easy to test and reuse |
| `urls.py` | routes |
| `admin.py` | Django admin screens |

`apps/core` holds shared code: pagination, permissions, email helper, the `seed` command and tests.

## 3. Frontend structure

| Folder | Responsibility |
|---|---|
| `api/client.js` | one Axios instance: adds the JWT, refreshes it automatically on 401 |
| `api/services.js` | every endpoint as a named function |
| `store/slices/` | Redux Toolkit state: auth, cart, wishlist, compare, ui (theme/language), notifications |
| `components/common` | reusable UI: `Seo`, `Img`, `Stars`, `Modal`, `Pagination`, route guards, skeletons |
| `components/layout` | `Navbar`, `Footer`, `ChatWidget`, `NotificationBell`, `CompareBar` |
| `components/product` | `ProductCard`, `ProductGrid`, `SearchBar`, `FiltersPanel`, `OrderSummary` |
| `pages/` | one file per page; `admin/` and `auth/` sub-folders |
| `i18n/` | translations + `useT()` hook |

**Performance:** every page is lazy-loaded (code splitting), vendor libraries are split into cached chunks, images lazy-load, search is debounced, and skeleton loaders show while data loads.

## 4. Security (maps to the project requirements)

| Requirement | How NovaCart implements it | Where |
|---|---|---|
| JWT authentication | SimpleJWT: 30-min access tokens, 7-day refresh tokens, rotation + blacklist on logout | `settings.SIMPLE_JWT`, `accounts/views.py` |
| Password encryption | Django hashes passwords with salted **PBKDF2-SHA256** (hundreds of thousands of iterations); strength validators reject weak/common passwords | `AUTH_PASSWORD_VALIDATORS` |
| CSRF protection | `CsrfViewMiddleware` + `CSRF_TRUSTED_ORIGINS` for session pages (Django admin); the API uses Bearer tokens in headers, which browsers never attach automatically, so cross-site requests can't act as the user | `settings.py` |
| Rate limiting | DRF throttling: 120/min anonymous, 300/min users, 10/min for login/register/reset, 5/min contact form | `REST_FRAMEWORK.DEFAULT_THROTTLE_RATES` |
| SQL injection prevention | Only the Django ORM (parameterised queries), no raw SQL — there's even a test for it | `core/tests.py` |
| XSS protection | React escapes all output by default (no `dangerouslySetInnerHTML`); emails/PDFs escape user text; `X-Content-Type-Options`, `X-Frame-Options: DENY` headers | `emails.py`, `invoice.py`, `vercel.json` |
| Secure API validation | Every input goes through DRF serializers (types, lengths, regex for phone, choices); checkout recalculates prices server-side and locks rows with `select_for_update` | `orders/serializers.py`, `orders/services.py` |
| Secure environment variables | All secrets come from `.env` / host env vars; `.env` is git-ignored; `.env.example` documents them | `settings.py`, `.gitignore` |
| HTTPS | `SECURE_SSL_REDIRECT`, HSTS, secure cookies when `DEBUG=False`; free SSL on Vercel/Render | `settings.py` |
| Authorization | Object-level checks: users only see their own orders, addresses, chats; admin endpoints use `IsAdminUser` | views |
| Privacy | Password-reset endpoint answers the same for unknown emails (no account enumeration); reviews show "Sara K." not full names | `accounts/views.py`, `products/serializers.py` |
| Card data | The demo card form never sends card numbers to the server | `pages/Checkout.jsx` |

## 5. AI-powered recommendations (explain this in your presentation!)

File: `backend/apps/products/recommendations.py` — a **hybrid recommender**:

1. **Content-based filtering.** For each user we build a *taste profile*: a weighted bag of categories, brands and tags from their behaviour.
   Weights: purchase = 3, wishlist = 2, 4★+ review = 2, product view = 1.
   Each candidate product gets a match score = (sum of the profile weights of its category/brand/tags) ÷ (total profile weight).
2. **Popularity prior.** `0.6 × rating/5 + 0.4 × log(1 + sales)/6`. This solves the **cold-start problem** (new users get trending products).
3. **Final score** = `0.75 × match + 0.25 × popularity`, excluding products already bought.
4. **Similar products** use **Jaccard similarity** of tags (|A∩B| / |A∪B|) + same category + price closeness.
5. **"Frequently bought together"** is **item-to-item collaborative filtering**: products that appear together in the same orders.

It needs no paid AI service, runs instantly, and gets better the more customers use the store.

## 6. Other advanced features — how they work

| Feature | Implementation |
|---|---|
| Live search | debounced (250 ms) calls to `/products/suggest/`, keyboard navigation, ARIA combobox |
| Product comparison | Redux `compare` slice (max 4), table of specs merged from all products |
| Multi-vendor | `Vendor` model; each product/order item has a vendor; revenue by vendor chart |
| Multi-language | `useT()` hook with en / ur / fr dictionaries; Urdu switches the page to `dir="rtl"` |
| Dark / light mode | Tailwind `darkMode: 'class'`; saved in localStorage; applied before first paint (no flash) |
| Real-time notifications | lightweight polling every 20 s (works on free hosting without WebSockets); toast when a new one arrives |
| PDF invoices | ReportLab builds the PDF on the server: `/orders/{id}/invoice/` |
| Email notifications | welcome/verification, password reset, order placed, every status change; background thread so the API stays fast |
| Chat support | per-customer conversation; FAQ bot answers instantly; admins reply from the Support inbox |
| Analytics & reporting | aggregated SQL (`Sum`, `Count`, `TruncDate`) in one endpoint; Recharts graphs; CSV export |
| SEO | per-page `<title>`/meta via react-helmet-async, Open Graph tags, `robots.txt`, Product **JSON-LD** structured data |
| Accessibility | semantic HTML, labels on all inputs, `aria-*` on icon buttons, skip link, focus rings, keyboard-friendly menus, `prefers-reduced-motion` respected, good colour contrast |

### Why no separate Node.js microservice?
The brief allowed Node.js "where needed". Every feature (notifications, chat, PDFs, emails) works well inside Django, and a second server would double the hosting and complexity on free plans. A natural future step would be a small Node.js + Socket.IO service for true WebSocket push. Mention it under **Future work** in your report.

## 7. Suggested presentation flow (10 minutes)

1. **Landing page** → dark mode → Urdu (RTL) → back to English. *(UI/UX, i18n)*
2. **Live search** "head" → product page → gallery, specs, reviews, "similar" and "bought together". *(recommendations)*
3. Compare 3 products. Add 2 to the cart → coupon `WELCOME10` → checkout with the demo card.
4. **Order confirmation** → download the **PDF invoice** → open tracking.
5. Open a second browser as **admin** → Overview → Analytics charts → change the order to *Shipped*.
6. Back as customer: 🔔 notification appears, the tracking timeline has updated.
7. Chat bubble → "shipping?" → bot answers → admin replies from the Support inbox.
8. Show `/api/docs/` (Swagger), the GitHub Actions ✔, and run `python manage.py test`.
9. Close with the architecture diagram and the security table above.

## 8. Future work (good for the report's conclusion)

- Real payment gateway (Stripe / JazzCash / Easypaisa) with webhooks
- WebSockets (Django Channels or Node.js Socket.IO) for instant notifications and chat
- Image uploads to cloud storage (Cloudinary / S3)
- Vendor self-service portal
- Redis caching and a Celery task queue for emails
- Machine-learning recommender (matrix factorisation) once there is enough data
