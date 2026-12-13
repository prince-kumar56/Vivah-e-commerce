#!/usr/bin/env bash
set -euo pipefail

echo "=== Vivaah Couture Ubuntu Linux ARM64 Environment Bootstrap ==="

sudo apt update && sudo apt upgrade -y
sudo apt install -y build-essential curl git unzip libpq-dev \
  python3 python3-pip python3-venv python3-dev \
  postgresql postgresql-contrib redis-server nginx

if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt install -y nodejs
fi

sudo systemctl enable --now postgresql redis-server

echo "Bootstrap complete. Configure .env from .env.example before running migrations."
