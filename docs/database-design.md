# Database Design — Vivaah Couture

Vivaah Couture uses **PostgreSQL 16** managed via **SQLAlchemy 2.0** ORM models (`backend/app/models/`) and **Alembic** migrations (`backend/migrations/`).

---

## Domain Entity Overview (21 Tables)

### 1. Identity & Access
- **`roles`**: Defines RBAC roles (`customer`, `admin`).
- **`users`**: Stores customer and admin credentials (`email`, `password_hash` with Argon2id, `role_id`, `is_active`, `is_verified`).
- **`addresses`**: Multiple saved shipping/billing addresses per user with default-address indexing.

### 2. Catalog & Variants
- **`categories`**: All 12 bridal & occasion categories (`bridal-lehengas`, `engagement-outfits`, etc.).
- **`products`**: Core couture catalog metadata (designer, occasion, fabric, embroidery type, pricing, promotional flags, rating aggregates, view counter).
- **`product_images`**: Multi-image gallery URLs with `is_primary` and `sort_order`.
- **`sizes`** & **`colors`**: Normalized attribute lookup tables (`XS`–`XXL` + `Free Size`; hex-coded luxury color palette).
- **`product_variants`**: Unique `(product_id, size_id, color_id)` SKU combinations with optional price delta.
- **`inventory`**: Real-time `quantity`, `reserved_quantity`, and `low_stock_threshold` with non-negative check constraints.

### 3. Bespoke Bridal Tailoring
- **`custom_measurements`**: Captures customer bridal measurements (`bust`, `waist`, `hip`, `shoulder`, `lehenga_length`, `sleeve_length`, `blouse_notes`).

### 4. Shopping & Persistence
- **`cart`** & **`cart_items`**: Persistent shopping cart tied either to `user_id` or guest `session_id`, linked to `product_variants` and optional `custom_measurements`.
- **`wishlist`**: Unique `(user_id, product_id)` saved items per customer.

### 5. Checkout, Orders & Payments
- **`coupons`**: Percentage and fixed discount rules with validity windows and minimum order checks.
- **`orders`** & **`order_items`**: Immutable transactional order records storing JSON address snapshots, custom measurement snapshots, shipping tracking, and lifecycle status.
- **`payments`**: Razorpay order/payment IDs, HMAC-SHA256 verification status, and gateway audit metadata (never storing card details).

### 6. Engagement & Smart Recommendations
- **`reviews`**: Verified customer ratings (1–5) and reviews (`uq_reviews_user_product`).
- **`product_recommendations`**: Precomputed/scored `related`, `frequently_bought_together`, and `occasion_match` links.
- **`notifications`**: In-app alerts and newsletter subscription logs.
