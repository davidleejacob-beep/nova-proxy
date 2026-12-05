# VPN on Google Cloud (e2-micro) - nothing to install, use Cloud Shell in your browser

Free-tier e2-micro exists only in us-west1, us-central1 or us-east1, and includes just 1 GB/month
of outbound data. Game streaming uses far more, so expect to pay for the extra data
(the $300 new-customer credit can cover it for 90 days). Set a billing budget alert first.

1. Open console.cloud.google.com, click the **Activate Cloud Shell** button (top right).
2. Run (Cloud Shell already has gcloud):
   ```
   gcloud compute instances create nova-vpn --zone=us-central1-a --machine-type=e2-micro \
     --image-family=ubuntu-2404-lts-amd64 --image-project=ubuntu-os-cloud \
     --boot-disk-size=30GB --boot-disk-type=pd-standard --tags=nova-vpn
   gcloud compute firewall-rules create nova-vpn-udp --allow=udp:500,udp:4500 --target-tags=nova-vpn
   gcloud compute ssh nova-vpn --zone=us-central1-a
   ```
3. On the VM: `git clone <your-repo-url> nova && cd nova/deploy/ipsec && sudo bash setup.sh`
4. Add the VPN in your device's built-in VPN settings (see ../ipsec/README.md).
5. Delete everything when you are done so it stops costing money:
   `gcloud compute instances delete nova-vpn --zone=us-central1-a`

Servers are only in the US, so expect noticeably more lag from Europe.
