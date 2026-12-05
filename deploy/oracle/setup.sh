#!/usr/bin/env bash
# Run on a fresh Ubuntu Oracle Cloud VM:  bash deploy/oracle/setup.sh [your.domain.com]
set -euo pipefail
cd "$(dirname "$0")/../.."

# 1. Docker
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER" || true
fi

# 2. Oracle's Ubuntu images block 80/443 in iptables by default
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo sh -c 'command -v netfilter-persistent >/dev/null && netfilter-persistent save || true'

# 3. Hostname: your domain, or a free sslip.io name built from the public IP
HOST="${1:-}"
if [ -z "$HOST" ]; then
  IP="$(curl -fsS https://api.ipify.org)"
  HOST="${IP//./-}.sslip.io"
fi
printf '%s {\n\treverse_proxy nova:8080\n}\n' "$HOST" > deploy/oracle/Caddyfile

# 4. Build and start (Caddy gets the HTTPS certificate automatically)
sudo docker compose -f docker-compose.oracle.yml up -d --build
echo
echo "Done. Open https://$HOST in a minute or two."
