#!/usr/bin/env bash
# IPsec VPN (L2TP/IPsec + Cisco IPsec/XAuth) that works with the VPN client built into
# Windows, macOS, iOS, Android and ChromeOS. Uses the hwdsl2/ipsec-vpn-server Docker image.
# Usage: sudo bash setup.sh
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo."; exit 1; }
DIR="$(cd "$(dirname "$0")" && pwd)"

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl iptables iptables-persistent openssl
command -v docker >/dev/null || curl -fsSL https://get.docker.com | sh

# Oracle's Ubuntu images block everything but SSH in iptables
for p in 500 4500; do
  iptables -C INPUT -p udp --dport $p -j ACCEPT 2>/dev/null || iptables -I INPUT 6 -p udp --dport $p -j ACCEPT
done
netfilter-persistent save >/dev/null
modprobe af_key || true

PUBIP="$(curl -fsS https://api.ipify.org)"
if [ ! -f "$DIR/vpn.env" ]; then
  umask 077
  {
    echo "VPN_IPSEC_PSK=$(openssl rand -hex 12)"
    echo "VPN_USER=nova"
    echo "VPN_PASSWORD=$(openssl rand -hex 10)"
  } > "$DIR/vpn.env"
fi

docker rm -f ipsec-vpn >/dev/null 2>&1 || true
docker run -d --name ipsec-vpn --restart=always --env-file "$DIR/vpn.env" \
  -p 500:500/udp -p 4500:4500/udp --privileged \
  -v ikev2-vpn-data:/etc/ipsec.d -v /lib/modules:/lib/modules:ro \
  hwdsl2/ipsec-vpn-server

set -a; . "$DIR/vpn.env"; set +a
echo
echo "VPN is starting on $PUBIP (UDP 500 and 4500)."
echo "Server address : $PUBIP"
echo "IPsec PSK      : $VPN_IPSEC_PSK"
echo "Username       : $VPN_USER"
echo "Password       : $VPN_PASSWORD"
echo "(saved in $DIR/vpn.env - keep it private)"
