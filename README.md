# Vivaah Couture — Premium Bridal & Occasion Wear E-Commerce Platform

**Vivaah Couture** is a full-stack, modular luxury Indian bridal and occasion-wear e-commerce platform engineered for deployment on **Ubuntu Linux ARM64**.

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend:** Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic
- **Database & Cache:** PostgreSQL 16, Redis 7
- **Authentication & Security:** JWT in HTTP-only cookies, Argon2id password hashing, RBAC, sliding-window rate limiting
- **Payments & Media:** Razorpay (Test Mode + HMAC-SHA256 backend verification), Cloudinary / validated local storage
- **Infrastructure & Testing:** Docker, Docker Compose, Nginx, GitHub Actions, Pytest, Playwright

---

## Development Roadmap Status

| Phase | Module / Scope | Status |
| :--- | :--- | :--- |
| Phase 1 | Project initialization & Ubuntu ARM64 environment setup | Completed |
| Phase 2 | Database architecture (21 models), Alembic & backend core | Completed |
| Phase 3 | Luxury design system & editorial homepage | Completed |
| Phase 4 | 12 product categories, multi-filters, zoom PDP & custom bridal measurements | Completed |
| Phase 5 | JWT HTTP-only auth, RBAC & customer account hub | Completed |
| Phase 6 | Persistent cart, coupons & wishlist | Completed |
| Phase 7 | Checkout, Razorpay test-mode integration & order tracking | Completed |
| Phase 8 | Protected Admin Studio (analytics, products, orders, customers) | Completed |
| Phase 9 | Smart recommendation engine (personalized, trending, FBT, occasion, budget) | Completed |
| Phase 10 | Docker, Nginx, Pytest, Playwright & GitHub Actions CI/CD | Completed |
| Phase 11 | Complete documentation & production preparation | Completed |

---

## Documentation

- [Ubuntu ARM64 Setup Guide](docs/setup-guide.md)
- [System Architecture](docs/architecture.md)
- [Database Design (21 Tables)](docs/database-design.md)
- [REST API Documentation](docs/api-documentation.md)
- [Deployment & Testing Guide](docs/deployment-guide.md)
