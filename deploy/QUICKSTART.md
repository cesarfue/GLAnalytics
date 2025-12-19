# Quick Start - 5 Minutes to Production

Deploy GLAnalytics to Oracle Cloud Free Tier in 5 simple steps.

## Prerequisites (5 minutes)

1. **Oracle Cloud Account**: https://www.oracle.com/cloud/free/
2. **Cloudflare Account**: https://www.cloudflare.com/ (add your domain)
3. **Install tools**: `brew install terraform ansible` (macOS) or `apt install terraform ansible` (Linux)
4. **Generate SSH Key**: `make generate-ssh-key` (creates PEM-format key for OCI)

## Deployment Steps

### 1. Setup Credentials (2 minutes)

```bash
# Generate SSH key (PEM format for Oracle Cloud)
make generate-ssh-key

# Copy example file
cp credentials.sh.example credentials.sh

# Edit with your values
nano credentials.sh
```

Fill in:
- Oracle Cloud credentials (get from OCI console)
- Cloudflare API token (create at dash.cloudflare.com)
- Your domain name
- Your email for SSL

```bash
# Load credentials
source credentials.sh
```

### 2. Deploy Infrastructure (2 minutes)

```bash
cd deploy/terraform
terraform init
terraform apply -auto-approve
```

This creates your server and configures DNS. ☕ Take a coffee break.

### 3. Deploy Application (5 minutes)

```bash
cd ../ansible
# Wait 5 minutes for server initialization
sleep 300
# Deploy
ansible-playbook -i inventory.ini deploy.yml
```

### 4. Done! 🎉

Your app is live at: `https://your-domain.com`

Default credentials:
- Username: `admin`
- Password: (set on first login)

## Cost: $0/month

Everything runs on free tier! 🆓

## Problems?

- **Terraform fails**: Check OCI credentials in `credentials.sh`
- **Ansible timeout**: Wait longer for server init (check SSH: `ssh -i ~/.ssh/glanalytics_rsa ubuntu@<ip>`)
- **SSL fails**: Ensure DNS propagated (use `dig your-domain.com` to check)
- **App not loading**: Check logs: `ssh ubuntu@<ip> "docker logs glanalytics-backend"`

See [README.md](README.md) for detailed troubleshooting.
