# Deployment & Testing Guide — Ubuntu Linux ARM64

## 1. Local Ubuntu Development Run

1. Copy environment variables and generate secure JWT secrets:
   ```bash
   cp .env.example .env
   ```
   Update `DATABASE_URL`, `JWT_SECRET_KEY`, `JWT_REFRESH_SECRET_KEY`, and Razorpay test keys inside `.env`.

2. Apply Alembic database migrations and seed initial couture catalog:
   ```bash
   cd backend
   source .venv/bin/activate
   alembic upgrade head
   python -m app.utils.seed
   ```

3. Start the FastAPI server:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

4. Start the Next.js frontend (second terminal):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Seeded Demo Accounts (Development Only)
- **Admin:** `admin@vivaahcouture.in` / `VivaahAdmin#2026`
- **Customer:** `ananya@vivaahcouture.in` / `VivaahBride#2026`

---

## 2. Executing Automated Tests

### Backend (Pytest + Ruff)
```bash
cd backend
source .venv/bin/activate
ruff check app tests
pytest -v tests
```

### Frontend (TypeScript + Build + Playwright)
```bash
cd frontend
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

---

## 3. Containerized Production Deployment (Docker Compose + Nginx)

Build and launch PostgreSQL, Redis, FastAPI, Next.js, and Nginx on Ubuntu ARM64:

```bash
cp .env.example .env
# Edit .env with production secrets and set COOKIE_SECURE=true behind HTTPS
docker compose up -d --build
docker compose ps
```

Verify through Nginx reverse proxy:
- Storefront: `http://localhost/`
- API Health: `http://localhost/api/v1/health`
