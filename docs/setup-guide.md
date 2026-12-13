# Ubuntu Linux ARM64 Environment Setup Guide

This guide covers installing all required software and initializing the **Vivaah Couture** development environment on **Ubuntu Linux ARM64** (24.04 LTS or 22.04 LTS running inside UTM on Apple Silicon).

---

## 1. System Update & Base Packages

Update package lists and install build essentials, curl, Git, and Python prerequisites:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y build-essential curl wget git unzip ca-certificates gnupg lsb-release software-properties-common
```

Verify architecture is ARM64 (`aarch64`):

```bash
uname -m
```

---

## 2. Python 3.12+ & Virtual Environment

Install Python, `pip`, and `venv` tools:

```bash
sudo apt install -y python3 python3-pip python3-venv python3-dev libpq-dev
python3 --version
```

Create and activate the backend virtual environment from the project root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

---

## 3. Node.js 22 LTS & npm

Install Node.js 22 LTS (ARM64 compatible) via NodeSource:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node --version
npm --version
```

---

## 4. PostgreSQL 16 & Database Initialization

Install PostgreSQL and start the service:

```bash
sudo apt install -y postgresql postgresql-contrib
sudo systemctl enable --now postgresql
sudo systemctl status postgresql --no-pager
```

Create the dedicated database user and database (replace the password with a strong secret matching your `.env`):

```bash
sudo -u postgres psql -c "CREATE USER vivaah_admin WITH PASSWORD 'change_me_strong_db_password';"
sudo -u postgres psql -c "CREATE DATABASE vivaah_couture OWNER vivaah_admin;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE vivaah_couture TO vivaah_admin;"
```

Verify database connection:

```bash
PGPASSWORD='change_me_strong_db_password' psql -h localhost -U vivaah_admin -d vivaah_couture -c "SELECT version();"
```

---

## 5. Redis 7

Install and enable Redis for caching, session/cart acceleration, and rate limiting:

```bash
sudo apt install -y redis-server
sudo systemctl enable --now redis-server
redis-cli ping
```

Expected output: `PONG`.

---

## 6. Docker & Docker Compose (Official ARM64 Repository)

Install Docker Engine and Compose v2 plugin:

```bash
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
newgrp docker
```

Verify Docker and Compose:

```bash
docker --version
docker compose version
```

---

## 7. Nginx

Install Nginx (used for production reverse proxy):

```bash
sudo apt install -y nginx
sudo systemctl enable nginx
nginx -v
```

---

## 8. Environment Variables & Local Run (Phase 1 Verification)

From the repository root:

```bash
cp .env.example .env
```

Start the Phase 1 FastAPI skeleton:

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Verify health endpoint:

```bash
curl -s http://localhost:8000/api/v1/health | python3 -m json.tool
```

In a second terminal, install frontend dependencies and start Next.js:

```bash
cd frontend
npm install
npm run dev
```
