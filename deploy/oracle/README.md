# Deploy NOVA on Oracle Cloud (Always Free)

1. Create an Oracle Cloud account and a VM: **Compute → Instances → Create**.
   Image: Ubuntu. Shape: Ampere (ARM) `VM.Standard.A1.Flex`, 1-4 OCPUs. If it says
   "out of capacity", try again later or another availability domain.
2. In the VM's subnet **Security List**, add ingress rules for TCP **80** and **443**
   (source `0.0.0.0/0`). The script cannot do this part.
3. SSH in, then:
   ```
   git clone <your-repo-url> nova && cd nova
   bash deploy/oracle/setup.sh            # uses a free <ip>.sslip.io name
   # or: bash deploy/oracle/setup.sh nova.example.com   (point its DNS A record at the VM first)
   ```
4. Open the https:// address it prints. HTTPS is required for the service worker.

Update later with `git pull && sudo docker compose -f docker-compose.oracle.yml up -d --build`.

Note: this hosts the web proxy. It still cannot carry GeForce NOW's UDP/WebRTC game stream.
