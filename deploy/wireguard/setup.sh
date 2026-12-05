#!/usr/bin/env bash
# Self-hosted WireGuard VPN for a fresh Ubuntu VM (e.g. Oracle Always Free).
# Usage: sudo bash setup.sh [client-name ...]      (default client: phone laptop)
# It prints a QR code and saves a .conf file for each client in ./clients/
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo."; exit 1; }

PORT=51820
NET=10.8.0
CLIENTS=("$@"); [ ${#CLIENTS[@]} -gt 0 ] || CLIENTS=(phone laptop)
DIR="$(cd "$(dirname "$0")" && pwd)"

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y wireguard qrencode curl iptables iptables-persistent

IFACE="$(ip route show default | awk '{print $5; exit}')"
PUBIP="$(curl -fsS https://api.ipify.org)"

echo 'net.ipv4.ip_forward=1' > /etc/sysctl.d/99-wireguard.conf
sysctl --system >/dev/null

umask 077
mkdir -p /etc/wireguard "$DIR/clients"
if [ ! -f /etc/wireguard/server.key ]; then
  wg genkey | tee /etc/wireguard/server.key | wg pubkey > /etc/wireguard/server.pub
fi
SKEY="$(cat /etc/wireguard/server.key)"; SPUB="$(cat /etc/wireguard/server.pub)"

# Oracle's Ubuntu images block everything but SSH in iptables, so open the VPN port
iptables -C INPUT -p udp --dport $PORT -j ACCEPT 2>/dev/null || iptables -I INPUT 6 -p udp --dport $PORT -j ACCEPT
netfilter-persistent save >/dev/null

{
  echo "[Interface]"
  echo "Address = $NET.1/24"
  echo "ListenPort = $PORT"
  echo "PrivateKey = $SKEY"
  echo "PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -A FORWARD -o wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o $IFACE -j MASQUERADE"
  echo "PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -D FORWARD -o wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o $IFACE -j MASQUERADE"
} > /etc/wireguard/wg0.conf

n=2
for c in "${CLIENTS[@]}"; do
  CK="$(wg genkey)"; CP="$(echo "$CK" | wg pubkey)"
  {
    echo; echo "[Peer]  # $c"
    echo "PublicKey = $CP"
    echo "AllowedIPs = $NET.$n/32"
  } >> /etc/wireguard/wg0.conf
  cat > "$DIR/clients/$c.conf" <<CONF
[Interface]
PrivateKey = $CK
Address = $NET.$n/32
DNS = 1.1.1.1
MTU = 1380

[Peer]
PublicKey = $SPUB
Endpoint = $PUBIP:$PORT
AllowedIPs = 0.0.0.0/0, ::/0
PersistentKeepalive = 25
CONF
  n=$((n+1))
done

systemctl enable --now wg-quick@wg0 || systemctl restart wg-quick@wg0
echo
echo "VPN is running on $PUBIP:$PORT/udp"
for c in "${CLIENTS[@]}"; do
  echo "===== $c ====="
  qrencode -t ansiutf8 < "$DIR/clients/$c.conf"
  echo "(config file: $DIR/clients/$c.conf)"
done
echo "Scan the QR code in the WireGuard app (phone), or import the .conf file (laptop)."
