# 🗄️ Database Schema

- **Development:** SQLite (`backend/db.sqlite3`) — created automatically by `python manage.py migrate`.
- **Production:** PostgreSQL (free on Neon) — same tables, selected by the `DATABASE_URL` variable.

All tables are created by Django from the models in `backend/apps/*/models.py`.
All queries go through the Django ORM, which uses parameterised SQL (protection against SQL injection).

## Entity-relationship diagram

```mermaid
erDiagram
    USER ||--o{ ADDRESS : has
    USER ||--o{ ORDER : places
    USER ||--o{ REVIEW : writes
    USER ||--o{ WISHLIST_ITEM : saves
    USER ||--o{ PRODUCT_VIEW : browses
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ CHAT_MESSAGE : chats
    USER |o--o{ VENDOR : owns
    CATEGORY ||--o{ PRODUCT : contains
    CATEGORY |o--o{ CATEGORY : "parent of"
    VENDOR |o--o{ PRODUCT : sells
    PRODUCT ||--o{ PRODUCT_IMAGE : has
    PRODUCT ||--o{ REVIEW : receives
    PRODUCT ||--o{ WISHLIST_ITEM : "saved in"
    PRODUCT |o--o{ ORDER_ITEM : "bought as"
    ORDER ||--|{ ORDER_ITEM : contains
    ORDER ||--o{ ORDER_STATUS_EVENT : "tracked by"
    COUPON |o--o{ ORDER : "applied to"

    USER {
        bigint id PK
        string email UK
        string password "PBKDF2 hash"
        string full_name
        string phone
        bool is_email_verified
        bool is_staff
        bool is_active
        string preferred_language
        datetime date_joined
    }
    ADDRESS {
        bigint id PK
        bigint user_id FK
        string label
        string address_line1
        string city
        string postal_code
        string country
        bool is_default
    }
    CATEGORY {
        bigint id PK
        string name UK
        string slug UK
        bigint parent_id FK
        string image
        bool is_active
    }
    VENDOR {
        bigint id PK
        string name UK
        string slug UK
        bigint owner_id FK
        bool is_verified
    }
    PRODUCT {
        bigint id PK
        bigint category_id FK
        bigint vendor_id FK
        string name
        string slug UK
        string sku UK
        string brand
        decimal price
        decimal compare_at_price
        int stock
        int low_stock_threshold
        string image
        string tags
        json specifications
        decimal rating_avg
        int rating_count
        int sold_count
        bool is_active
        bool is_featured
    }
    PRODUCT_IMAGE {
        bigint id PK
        bigint product_id FK
        string url
        int position
    }
    REVIEW {
        bigint id PK
        bigint product_id FK
        bigint user_id FK
        int rating "1-5"
        text comment
        bool is_verified_purchase
    }
    WISHLIST_ITEM {
        bigint id PK
        bigint user_id FK
        bigint product_id FK
    }
    PRODUCT_VIEW {
        bigint id PK
        bigint user_id FK
        bigint product_id FK
        datetime viewed_at
    }
    COUPON {
        bigint id PK
        string code UK
        string discount_type "percent or fixed"
        decimal value
        decimal min_order_amount
        int max_uses
        int used_count
        datetime valid_to
        bool is_active
    }
    ORDER {
        bigint id PK
        string order_number UK
        bigint user_id FK
        bigint coupon_id FK
        string status
        string payment_method
        string payment_status
        string shipping_fields "name, email, phone, address..."
        decimal subtotal
        decimal discount
        decimal shipping_fee
        decimal tax
        decimal total
        string tracking_number
        datetime created_at
    }
    ORDER_ITEM {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        bigint vendor_id FK
        string product_name "snapshot"
        decimal unit_price "snapshot"
        int quantity
        decimal line_total
    }
    ORDER_STATUS_EVENT {
        bigint id PK
        bigint order_id FK
        string status
        string note
        datetime created_at
    }
    NOTIFICATION {
        bigint id PK
        bigint user_id FK
        string title
        string message
        string kind
        bool is_read
    }
    CHAT_MESSAGE {
        bigint id PK
        bigint customer_id FK
        string sender "user, agent, bot"
        text text
        bool is_read
    }
```

> GitHub renders this diagram automatically. For your report, paste the code into https://mermaid.live and export it as PNG.
> `CONTACT_MESSAGE` (name, email, subject, message, is_resolved) stands alone, so it is not drawn.

## Tables explained

| Table (Django model) | App | Purpose |
|---|---|---|
| `accounts_user` (User) | accounts | Customers and admins. Email is the login. Passwords are stored as salted PBKDF2-SHA256 hashes. |
| `accounts_address` | accounts | Saved shipping addresses; one default per user. |
| `products_category` | products | Product categories; can be nested via `parent`. |
| `products_vendor` | products | Sellers (multi-vendor support). |
| `products_product` | products | Catalog with price, stock, tags, JSON specifications, cached rating and sales counters. |
| `products_productimage` | products | Gallery images. |
| `products_review` | products | Ratings & reviews — one per user per product (unique constraint). |
| `products_wishlistitem` | products | Saved products (unique user + product). |
| `products_productview` | products | Browsing history used by recommendations. |
| `orders_coupon` | orders | Discount codes with limits and expiry. |
| `orders_order` | orders | Orders; shipping info and totals are **copied** in so history never changes. |
| `orders_orderitem` | orders | Order lines with a product **snapshot** (name, price at purchase time). |
| `orders_orderstatusevent` | orders | Tracking timeline. |
| `notifications_notification` | notifications | In-app notifications. |
| `support_contactmessage` | support | Contact form messages. |
| `support_chatmessage` | support | Live chat messages. |
| `token_blacklist_*` | simplejwt | Revoked refresh tokens (logout / rotation). |

## Design decisions worth mentioning in your report

1. **Snapshots in orders** — if a product's price changes later, old invoices stay correct.
2. **Denormalised counters** (`rating_avg`, `sold_count`) — fast sorting and listing without heavy joins.
3. **Indexes** on `price`, `sold_count`, `(is_active, category)` and `order.status/created_at` — fast filters and dashboards.
4. **Unique constraints** stop duplicate reviews and wishlist entries at the database level.
5. **`on_delete` rules** — deleting a product never deletes order history (`SET_NULL`); a category with products can't be deleted (`PROTECT`).
