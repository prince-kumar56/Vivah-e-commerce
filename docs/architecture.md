# System Architecture — Vivaah Couture

## 1. High-Level Architecture

Vivaah Couture follows a decoupled, containerized three-tier monorepo architecture designed for **Ubuntu Linux ARM64** servers behind an **Nginx** reverse proxy.

```text
                        ┌──────────────────────────────┐
                        │        Client Browser        │
                        └──────────────┬───────────────┘
                                       │ HTTPS / HTTP
                                       ▼
                        ┌──────────────────────────────┐
                        │     Nginx Reverse Proxy      │
                        │  (/ -> :3000, /api -> :8000) │
                        └──────┬───────────────┬───────┘
                               │               │
                 ┌─────────────▼────┐     ┌────▼─────────────┐
                 │  Next.js App     │     │   FastAPI App    │
                 │  (TypeScript)    │────▶│   (Python 3.12)  │
                 │  Port 3000       │     │   Port 8000      │
                 └──────────────────┘     └────┬──────┬──────┘
                                               │      │
                          ┌────────────────────┘      └───────────────────┐
                          ▼                                               ▼
               ┌────────────────────┐                          ┌────────────────────┐
               │   PostgreSQL 16    │                          │      Redis 7       │
               │   (Primary Store)  │                          │  (Cache & Limits)  │
               └────────────────────┘                          └────────────────────┘
                          │
                          ▼
        External Integrations: Razorpay (Payments) • Cloudinary/S3 (Media)
```

---

## 2. Backend Modularity (`backend/app/`)

The backend enforces strict separation of concerns using a layered architecture:

1. **API Layer (`app/api/v1/`):** FastAPI routers, dependency injection, request/response serialization, HTTP status handling.
2. **Schema Layer (`app/schemas/`):** Pydantic v2 models for input validation, sanitization, and OpenAPI docs.
3. **Service Layer (`app/services/`):** Business rules (pricing, coupon validation, Razorpay signature verification, recommendation scoring).
4. **Repository Layer (`app/repositories/`):** Encapsulated SQLAlchemy 2.0 queries and transactional boundaries.
5. **Model Layer (`app/models/`):** Normalized PostgreSQL ORM entities managed via Alembic migrations.
6. **Core & Middleware (`app/core/`, `app/middleware/`):** Settings, structured logging, Argon2/JWT security, RBAC guards, CORS, and rate limiting.

### Planned Backend Domains
- `auth` & `users`
- `categories` & `products` & `inventory`
- `cart` & `wishlist`
- `orders` & `payments`
- `reviews` & `notifications`
- `recommendations`
- `admin` & `analytics`

---

## 3. Frontend Architecture (`frontend/src/`)

Built with **Next.js App Router**, **React**, **TypeScript**, and **Tailwind CSS** using a feature-sliced structure:

- `app/`: Route segments (storefront pages, category pages, PDP, cart, checkout, account, protected `/admin` portal).
- `components/`: Reusable luxury UI primitives (cards, drawers, modals, typography, editorial grids).
- `features/`: Domain-specific modules (product filters, custom bridal measurement form, cart drawer, checkout flow, admin charts).
- `services/`: Typed API client using `credentials: 'include'` for HTTP-only JWT cookie authentication.
- `hooks/`, `types/`, `utils/`: Shared React hooks, TypeScript interfaces, currency/date formatters.

---

## 4. Security Architecture

- **HTTP-only Cookies:** Access and refresh JWTs stored in `HttpOnly`, `SameSite`, and `Secure` (production) cookies to mitigate XSS token theft.
- **Argon2id Hashing:** Memory-hard password hashing via `argon2-cffi` / `pwdlib`.
- **RBAC:** Route-level FastAPI dependencies enforcing `customer`, `staff`, and `admin` permissions.
- **Payment Integrity:** Server-side order totals and HMAC-SHA256 Razorpay signature verification; zero payment card data stored locally.
- **Reverse Proxy & Headers:** Nginx terminates TLS, enforces request size limits, and forwards real client IPs for rate limiting.
