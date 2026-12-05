# VPN using your device's built-in VPN client (no app install)

Server: Oracle Cloud Always Free VM (Ubuntu). Carries UDP, so GeForce NOW can stream.

1. In the VM's subnet **Security List**, add ingress rules for **UDP 500** and **UDP 4500** (source 0.0.0.0/0).
2. SSH in: `git clone <your-repo-url> nova && cd nova/deploy/ipsec && sudo bash setup.sh`
3. It prints the server address, pre-shared key, username and password.
4. On your device, add a VPN in the built-in settings:
   - **Windows:** Settings > Network > VPN > Add. Type: *L2TP/IPsec with pre-shared key*.
   - **macOS:** System Settings > VPN > Add VPN Configuration > L2TP over IPsec.
   - **iPhone/iPad:** Settings > VPN > Add VPN Configuration > L2TP.
   - **Android:** Settings > Network > VPN. Newer Android versions removed L2TP/IPsec; choose *IPSec Xauth PSK* instead (group ID can stay empty).
   - **ChromeOS:** Settings > Network > Add built-in VPN > L2TP/IPsec + pre-shared key.
5. Connect, then open play.geforcenow.com in Chrome or Edge.

Notes
- Managed (school/work) devices often block adding VPNs even through built-in settings, and some networks block IPsec.
- Keep `vpn.env` private; it is the VPN's login. Not tested by the author: the server image is third-party, so review it before use.
- Extra hop adds lag; NVIDIA may restrict data-center addresses.
