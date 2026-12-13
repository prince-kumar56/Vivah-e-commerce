# API Documentation — Vivaah Couture REST API

Base prefix: `/api/v1` (Interactive OpenAPI/Swagger available at `/docs` in development).

---

## Authentication (`/api/v1/auth`)
| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Register customer & set HTTP-only JWT cookies | Public |
| `POST` | `/auth/login` | Authenticate, merge guest cart, set JWT cookies | Public |
| `POST` | `/auth/refresh` | Rotate access & refresh tokens | Refresh Cookie |
| `POST` | `/auth/logout` | Clear authentication cookies | Public |
| `GET` | `/auth/me` | Fetch current authenticated user | Bearer / Cookie |
| `POST` | `/auth/forgot-password` | Generate reset token | Public |
| `POST` | `/auth/reset-password` | Reset password with token | Public |

---

## Users, Addresses & Measurements (`/api/v1/users`)
- `PUT /users/profile` — Update name and phone.
- `GET / POST /users/addresses`, `PUT / DELETE /users/addresses/{id}` — Manage saved addresses.
- `GET / POST /users/measurements` — Manage saved custom bridal measurement profiles.
- `GET /users/notifications` — Retrieve in-app notifications.
- `POST /users/newsletter` — Subscribe to atelier previews.

---

## Catalog & Reviews (`/api/v1/categories`, `/api/v1/products`)
- `GET /categories`, `GET /categories/{slug}` — List all 12 categories or fetch by slug.
- `GET /products` — Filter by `category`, `search`, `occasion`, `color`, `fabric`, `size`, `embroidery_type`, `designer`, `availability`, `rating_min`, `price_min`, `price_max`, `sort`, `page`, `limit`.
- `GET /products/filters` — Dynamic filter values and price bounds.
- `GET /products/{slug}` — Full product detail, variants, stock, and reviews.
- `POST /products/{slug}/reviews` — Submit customer review (auth required).
- `GET /products/{slug}/recommendations` — Related & Frequently Bought Together.

---

## Cart, Wishlist, Orders & Payments
- `GET /cart`, `POST /cart/items`, `PATCH /cart/items/{id}`, `DELETE /cart/items/{id}`, `POST / DELETE /cart/coupon`
- `GET /wishlist`, `POST /wishlist/toggle`
- `POST /orders/coupons/validate`, `POST /orders`, `GET /orders`, `GET /orders/{order_number}`, `POST /orders/{order_number}/cancel`, `POST /orders/{order_number}/return`
- `POST /payments/razorpay/order`, `POST /payments/razorpay/verify`, `POST /payments/razorpay/simulate-test` (dev test-mode fallback)

---

## Recommendations & Admin Studio
- `GET /recommendations/trending`, `/personalized`, `/recently-viewed`, `/occasion/{occasion}`, `/budget`
- `GET /admin/analytics`, `GET / POST /admin/products`, `PUT / DELETE /admin/products/{id}`, `POST /admin/products/upload-image`, `POST /admin/categories`, `GET /admin/orders`, `PATCH /admin/orders/{id}`, `GET /admin/customers`, `GET /admin/customers/{user_id}/orders`, `PATCH /admin/customers/{id}/status`, `PUT /admin/inventory/{variant_id}` (all require `admin` role).
