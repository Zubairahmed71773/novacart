# 📡 API Documentation

Base URL: `http://localhost:8000/api` (production: `https://<your-backend>/api`)

**Interactive docs** (try every endpoint in the browser): `/api/docs/` (Swagger) and `/api/redoc/`.

## Authentication

NovaCart uses **JWT (JSON Web Tokens)**.

1. `POST /auth/login/` returns an `access` token (valid 30 min) and a `refresh` token (valid 7 days).
2. Send the access token on every protected request:
   `Authorization: Bearer <access>`
3. When it expires, `POST /auth/token/refresh/` with `{"refresh": "..."}` gives a new pair (the old refresh token is blacklisted, called *rotation*).

Legend: 🌐 public · 🔒 logged-in user · 🛡️ admin (staff) only

Errors use standard HTTP codes: `400` validation, `401` not logged in, `403` not allowed, `404` not found, `429` too many requests (rate limit).

---

## Accounts — `/auth/`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register/` | 🌐 | `{email, full_name, password}` → user + tokens, sends verification email |
| POST | `/auth/login/` | 🌐 | `{email, password}` → `{access, refresh, user}` |
| POST | `/auth/token/refresh/` | 🌐 | `{refresh}` → new tokens |
| POST | `/auth/logout/` | 🔒 | `{refresh}` → blacklists the token |
| POST | `/auth/verify-email/` | 🌐 | `{token}` from the email link |
| POST | `/auth/resend-verification/` | 🔒 | send a new verification email |
| POST | `/auth/password-reset/` | 🌐 | `{email}` → sends reset link |
| POST | `/auth/password-reset/confirm/` | 🌐 | `{uid, token, password}` |
| GET / PATCH | `/auth/me/` | 🔒 | view / update profile (`full_name`, `phone`, `preferred_language`) |
| POST | `/auth/change-password/` | 🔒 | `{current_password, new_password}` |
| GET / POST | `/auth/addresses/` | 🔒 | list / add saved addresses |
| PATCH / DELETE | `/auth/addresses/{id}/` | 🔒 | edit / delete an address |
| GET | `/auth/admin/users/` | 🛡️ | list users with `order_count`, `total_spent`; `?search=`, `?is_staff=`, `?is_active=` |
| PATCH / DELETE | `/auth/admin/users/{id}/` | 🛡️ | activate/deactivate, make admin, delete |

## Catalog

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/products/` | 🌐 | paginated list (see filters below) |
| GET | `/products/{slug}/` | 🌐 | full details, gallery, specifications |
| POST / PATCH / DELETE | `/products/` · `/products/{slug}/` | 🛡️ | create / edit / delete (products with orders are hidden instead) |
| GET | `/products/suggest/?q=hea` | 🌐 | live search suggestions |
| GET | `/products/facets/?category=` | 🌐 | brands + price range for filters |
| GET | `/products/recommendations/?limit=8` | 🌐/🔒 | personalised picks (trending for guests) |
| GET | `/products/trending/` | 🌐 | best sellers |
| GET | `/products/{slug}/similar/` | 🌐 | `{similar: [...], bought_together: [...]}` |
| GET | `/products/{slug}/reviews/` | 🌐 | reviews + star breakdown |
| POST | `/products/{slug}/reviews/` | 🔒 | `{rating 1-5, title, comment}` (one per user) |
| GET | `/categories/` · `/categories/{slug}/` | 🌐 | categories with `product_count` |
| POST / PATCH / DELETE | `/categories/...` | 🛡️ | manage categories |
| GET | `/vendors/` | 🌐 | sellers (multi-vendor) |
| GET | `/wishlist/` | 🔒 | my wishlist |
| POST | `/wishlist/toggle/` | 🔒 | `{product_id}` → `{added: true/false}` |

### Product filters (query string)

| Param | Example | Meaning |
|---|---|---|
| `search` | `?search=wireless` | text search in name, brand, description, tags |
| `category` | `?category=electronics` | category slug (includes sub-categories) |
| `min_price`, `max_price` | `?min_price=50&max_price=300` | price range |
| `rating` | `?rating=4` | rating 4 and above |
| `brand` | `?brand=Aurora,Stride` | one or more brands |
| `vendor` | `?vendor=aurora-tech` | seller slug |
| `in_stock`, `on_sale`, `featured` | `?on_sale=true` | boolean filters |
| `ordering` | `?ordering=-price` | `price`, `-price`, `-created_at`, `-rating_avg`, `-sold_count` |
| `page`, `page_size` | `?page=2&page_size=24` | pagination (max 100) |

Paginated response shape:

```json
{ "count": 24, "total_pages": 2, "current_page": 1, "next": "...", "previous": null, "results": [ ... ] }
```

## Orders & coupons

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/coupons/validate/` | 🌐 | `{code, subtotal}` → discount info |
| POST | `/orders/checkout/` | 🔒 | place an order (body below) |
| GET | `/orders/` | 🔒 | my order history (`?status=`) |
| GET | `/orders/{id}/` | 🔒 | order details + tracking events |
| POST | `/orders/{id}/cancel/` | 🔒 | cancel if pending/confirmed (stock is restored) |
| GET | `/orders/{id}/invoice/` | 🔒 | **PDF invoice** download |
| GET | `/orders/track/?order_number=&email=` | 🌐 | public order tracking |
| GET | `/admin/orders/` | 🛡️ | all orders (`?status=`, `?search=`) |
| POST | `/admin/orders/{id}/update-status/` | 🛡️ | `{status, note, tracking_number}` → emails + notifies customer |
| CRUD | `/admin/coupons/` | 🛡️ | manage discount codes |

Checkout body:

```json
{
  "items": [{ "product_id": 3, "quantity": 2 }],
  "shipping": {
    "full_name": "Ali Khan", "email": "ali@example.com", "phone": "+92 300 1234567",
    "address_line1": "House 12, Street 4", "address_line2": "", "city": "Islamabad",
    "state": "ICT", "postal_code": "44000", "country": "Pakistan"
  },
  "payment_method": "cod",
  "coupon_code": "WELCOME10",
  "notes": "Please call before delivery"
}
```

> 🔐 The server **never trusts prices from the browser**: it reloads every product from the database, locks the rows, checks stock, applies the coupon and calculates shipping/tax itself.

Order statuses: `pending → confirmed → processing → shipped → out_for_delivery → delivered` (or `cancelled`).

## Notifications — `/notifications/` 🔒

| Method | Endpoint | Description |
|---|---|---|
| GET | `/notifications/` | `{unread, results: [...]}` (frontend polls every 20 s) |
| POST | `/notifications/{id}/read/` | mark one as read |
| POST | `/notifications/read-all/` | mark all as read |

## Support — `/support/`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/support/contact/` | 🌐 (5/min) | contact form `{name, email, subject, message}` |
| GET / POST | `/support/chat/` | 🔒 | my chat conversation / send `{text}` (bot replies instantly) |
| GET | `/support/admin/chats/` | 🛡️ | list conversations |
| GET | `/support/admin/chats/{user_id}/` | 🛡️ | messages with one customer |
| POST | `/support/admin/chats/{user_id}/reply/` | 🛡️ | `{text}` |
| GET / PATCH | `/support/admin/contacts/` | 🛡️ | contact messages, mark resolved |

## Analytics & misc

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/analytics/dashboard/?days=30` | 🛡️ | KPIs, revenue per day, top products, sales by category/vendor, orders by status, low stock, recent orders |
| GET | `/store-config/` | 🌐 | currency, tax rate, shipping fee, free-shipping threshold |
| GET | `/health/` | 🌐 | health check for hosting |

## Rate limits

| Scope | Limit |
|---|---|
| Anonymous requests | 120 / minute |
| Logged-in users | 300 / minute |
| Login, register, password reset, verification | 10 / minute |
| Contact form | 5 / minute |
