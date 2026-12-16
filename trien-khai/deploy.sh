#!/bin/bash
# Chạy trên máy bạn, trong thư mục gốc repo: ./trien-khai/deploy.sh user@dia-chi-may-chu
# Gửi mã đã commit lên máy chủ (không cần kho Git trên máy chủ), giữ nguyên .env và dữ liệu.
set -euo pipefail
git archive HEAD he-thong | ssh "$1" 'sudo tar -x -C /opt/kma --exclude=he-thong/.env && sudo chown -R kma /opt/kma && cd /opt/kma/he-thong && sudo -u kma npm ci --omit=dev && sudo systemctl restart kma'
