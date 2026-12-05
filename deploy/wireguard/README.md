# Self-hosted WireGuard VPN (carries UDP, so GeForce NOW can stream)

1. Create an Oracle Cloud Always Free VM (Ubuntu, Ampere ARM `VM.Standard.A1.Flex`).
2. In the VM's subnet **Security List**, add an ingress rule: protocol **UDP**, destination port **51820**, source `0.0.0.0/0`. The script cannot do this part.
3. SSH in, then:
   ```
   git clone <your-repo-url> nova && cd nova/deploy/wireguard
   sudo bash setup.sh phone laptop
   ```
4. Install the free **WireGuard** app, then scan the QR code (phone) or import `clients/laptop.conf` (laptop). Switch the tunnel on.
5. Open play.geforcenow.com directly in Chrome or Edge. Your traffic now goes through the VPN.

Notes
- Anyone with a client `.conf` file can use your VPN. Keep those files private and don't commit them.
- Some networks (schools, workplaces) block VPNs or forbid them; check the rules first.
- The extra hop adds latency, and NVIDIA may limit connections from data-center addresses. I could not test this.
