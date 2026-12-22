#!/usr/bin/env bash
set -euo pipefail

# Always run from repository root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/.."

# LogLens Ubuntu 24.04 EC2 Setup Script
sudo apt-get update -y
sudo apt-get install -y curl git nginx python3 python3-pip certbot python3-certbot-nginx

# Install Node.js 22 LTS & PM2
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2

# Install dependencies & build
npm ci
python3 -m pip install --break-system-packages -r pipeline/requirements.txt
npm run build

# Start Next.js with PM2
pm2 delete loglens || true
pm2 start npm --name "loglens" -- start -- -p 3000 -H 127.0.0.1
pm2 save
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u "$USER" --hp "$HOME"
