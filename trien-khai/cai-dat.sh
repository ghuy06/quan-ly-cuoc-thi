#!/bin/bash
# Chạy MỘT LẦN trên máy chủ (Ubuntu 24.04): sudo bash cai-dat.sh <ten-mien> <mat-khau-seed>
# Điều kiện: mã đã có ở /opt/kma/he-thong và tệp kma.service ở /tmp (tôi sẽ tải lên trước bằng scp).
set -euo pipefail
MIEN=$1; MK=$2
fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt-get install -y nodejs caddy
useradd -r -m -d /opt/kma kma || true
mkdir -p /var/lib/kma/uploads /opt/kma && chown -R kma /var/lib/kma /opt/kma
cp /tmp/kma.service /etc/systemd/system/kma.service
echo "$MIEN { reverse_proxy 127.0.0.1:3000 }" > /etc/caddy/Caddyfile
# .env: JWT_SECRET ngẫu nhiên; khóa Gemini điền tay sau (nano /opt/kma/he-thong/.env)
cat > /opt/kma/he-thong/.env <<ENV
JWT_SECRET=$(openssl rand -hex 32)
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
AI_API_KEY=
AI_MODEL=
ENV
chown kma /opt/kma/he-thong/.env; chmod 600 /opt/kma/he-thong/.env
cd /opt/kma/he-thong && sudo -u kma npm ci --omit=dev
sudo -u kma env DB_FILE=/var/lib/kma/data.db UPLOADS=/var/lib/kma/uploads SEED_PASSWORD="$MK" node seed.js
systemctl daemon-reload && systemctl enable --now kma && systemctl restart caddy
