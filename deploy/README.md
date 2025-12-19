# GLAnalytics Deployment Guide

Complete infrastructure deployment for Oracle Cloud Free Tier with Terraform, Ansible, and Docker.

## Features

- ✅ **Oracle Cloud Free Tier** - Always free VM.Standard.A1.Flex instance
- ✅ **Cloudflare DNS** - Free tier DNS with optional CDN/DDoS protection
- ✅ **Docker Containerization** - Frontend and backend in containers
- ✅ **Automated SSL** - Let's Encrypt certificates via Certbot
- ✅ **Infrastructure as Code** - Terraform for provisioning
- ✅ **Configuration Management** - Ansible for deployment
- ✅ **Nginx Reverse Proxy** - Production-ready web server

## Prerequisites

### 1. Oracle Cloud Account (Free Tier)
- Sign up at https://www.oracle.com/cloud/free/
- Create an API key: https://docs.oracle.com/en-us/iaas/Content/API/Concepts/apisigningkey.htm
- Note your tenancy OCID, user OCID, fingerprint, and compartment OCID

### 2. Cloudflare Account (Free Tier)
- Sign up at https://www.cloudflare.com/
- Add your domain to Cloudflare (update nameservers at your registrar)
- Create an API token with `Zone.DNS (Edit)` permissions

### 3. Local Tools
```bash
# macOS
brew install terraform ansible

# Ubuntu/Debian
sudo apt-get update
sudo apt-get install terraform ansible

# Verify installations
terraform --version
ansible --version
```

### 4. SSH Key Pair (PEM Format for Oracle Cloud)
```bash
# Option 1: Use the Makefile helper (recommended)
make generate-ssh-key

# Option 2: Manual generation
ssh-keygen -t rsa -b 4096 -m PEM -f ~/.ssh/glanalytics_oci.pem -N ""

# Note: The -m PEM flag is crucial for Oracle Cloud compatibility
```

## Quick Start

### Step 1: Configure Credentials

```bash
# Copy the example credentials file
cp credentials.sh.example credentials.sh

# Edit with your actual values
nano credentials.sh

# Load credentials
source credentials.sh
```

### Step 2: Deploy Infrastructure with Terraform

```bash
cd deploy/terraform

# Initialize Terraform
terraform init

# Review the plan
terraform plan

# Apply (create infrastructure)
terraform apply

# Note the output - you'll need the instance IP
```

This creates:
- Oracle Cloud compute instance (free tier)
- Virtual Cloud Network (VCN) and networking
- Security rules for HTTP/HTTPS/SSH
- Cloudflare DNS A records
- Ansible inventory file

### Step 3: Wait for Instance Initialization

```bash
# Wait ~5 minutes for cloud-init to complete
# You can check status with:
ssh -i ~/.ssh/glanalytics_rsa ubuntu@<instance-ip> "tail -f /var/log/cloud-init-output.log"
```

### Step 4: Deploy Application with Ansible

```bash
cd ../ansible

# Test connectivity
ansible -i inventory.ini all -m ping

# Deploy the application
ansible-playbook -i inventory.ini deploy.yml

# This will:
# - Install Docker
# - Setup Nginx
# - Obtain SSL certificate
# - Build and deploy containers
```

### Step 5: Access Your Application

```bash
# Your application is now live at:
https://your-domain.com
```

## Configuration Files

### credentials.sh
Contains all sensitive configuration:
- OCI credentials
- Cloudflare API token
- SSH keys
- JWT secret
- Domain name

**Important:** Never commit this file! It's in `.gitignore`.

### Terraform Variables
Defined in `deploy/terraform/variables.tf`:
- `oci_*` - Oracle Cloud configuration
- `cloudflare_*` - DNS configuration
- `domain_name` - Your domain
- `instance_shape` - VM shape (default: free tier)

### Ansible Variables
Defined in `deploy/ansible/vars/main.yml`:
- Application ports
- SSL email
- Directory paths

## Architecture

```
                                    Internet
                                       │
                                       ▼
                            ┌──────────────────┐
                            │  Cloudflare DNS  │
                            │   (Free Tier)    │
                            └──────────────────┘
                                       │
                                       ▼
                         ┌─────────────────────────┐
                         │  Oracle Cloud Instance  │
                         │  (Always Free A1.Flex)  │
                         └─────────────────────────┘
                                       │
                     ┌─────────────────┼─────────────────┐
                     ▼                 ▼                 ▼
              ┌───────────┐     ┌───────────┐    ┌──────────┐
              │   Nginx   │────▶│  Backend  │    │ Frontend │
              │  (SSL/TLS)│     │  (Docker) │    │ (Docker) │
              └───────────┘     └───────────┘    └──────────┘
                                       │
                                       ▼
                                 ┌──────────┐
                                 │  SQLite  │
                                 │    DB    │
                                 └──────────┘
```

## Useful Commands

### Terraform

```bash
# View current infrastructure
terraform show

# Destroy infrastructure (WARNING: deletes everything!)
terraform destroy

# Update a specific resource
terraform apply -target=oci_core_instance.glanalytics_instance

# View outputs
terraform output
```

### Ansible

```bash
# Run only specific role
ansible-playbook -i inventory.ini deploy.yml --tags docker-setup

# Check what would change (dry run)
ansible-playbook -i inventory.ini deploy.yml --check

# Verbose output
ansible-playbook -i inventory.ini deploy.yml -vvv
```

### Docker (on remote server)

```bash
# SSH into server
ssh -i ~/.ssh/glanalytics_rsa ubuntu@<instance-ip>

# View running containers
docker ps

# View logs
docker logs glanalytics-backend
docker logs glanalytics-frontend

# Restart containers
cd /opt/glanalytics
docker-compose restart

# Rebuild containers
docker-compose up -d --build

# View resource usage
docker stats
```

### SSL Certificate

```bash
# Renew certificate manually
sudo certbot renew

# Test renewal
sudo certbot renew --dry-run

# View certificate info
sudo certbot certificates
```

## Cost Breakdown

| Service | Cost | Notes |
|---------|------|-------|
| Oracle Cloud VM | **FREE** | Always Free A1.Flex (1 OCPU, 6GB RAM) |
| Oracle Cloud Storage | **FREE** | 200 GB total Always Free storage |
| Oracle Cloud Networking | **FREE** | 10TB outbound data transfer/month |
| Cloudflare DNS | **FREE** | Free tier includes DNS + basic DDoS |
| Let's Encrypt SSL | **FREE** | Automated SSL certificates |
| **Total** | **$0/month** | 🎉 |

Optional paid upgrades:
- Cloudflare Pro ($20/mo) - Advanced DDoS, WAF
- Oracle additional storage/compute - As needed

## Troubleshooting

### Terraform Issues

**Error: 404-NotAuthorizedOrNotFound**
- Check your OCI credentials in `credentials.sh`
- Verify your user has permissions in the compartment

**Error: Out of capacity**
- Try different availability domain
- Try different region
- Free tier resources may be limited in some regions

### Ansible Issues

**Error: Host key verification failed**
```bash
# Add instance to known hosts
ssh-keyscan -H <instance-ip> >> ~/.ssh/known_hosts
```

**Error: Permission denied (publickey)**
- Check SSH key paths in `credentials.sh`
- Verify key was added to instance (check Terraform)

### Application Issues

**Backend not responding**
```bash
# Check backend logs
ssh ubuntu@<instance-ip> "docker logs glanalytics-backend"

# Check if container is running
ssh ubuntu@<instance-ip> "docker ps"
```

**SSL certificate failed**
- Ensure DNS is properly configured and propagated
- Check SSL email in `credentials.sh`
- Verify ports 80 and 443 are open (check OCI security list)

**Database issues**
```bash
# Reinitialize database
ssh ubuntu@<instance-ip>
cd /opt/glanalytics
docker-compose exec backend npm run seed
```

## Security Considerations

1. **Credentials**: Never commit `credentials.sh` to git
2. **SSH Keys**: Use strong SSH keys, restrict access
3. **Firewall**: Security list only allows necessary ports
4. **SSL**: Always use HTTPS in production
5. **JWT Secret**: Use strong random secret
6. **Updates**: Regularly update packages and containers

## Updating the Application

```bash
# On your local machine
cd /path/to/GLAnalytics

# Make your code changes
# ...

# Re-run Ansible to deploy updates
cd deploy/ansible
ansible-playbook -i inventory.ini deploy.yml
```

This will:
1. Copy updated code to server
2. Rebuild Docker containers
3. Restart services with zero downtime

## Backup and Recovery

### Database Backup

```bash
# Backup database
ssh ubuntu@<instance-ip> "docker exec glanalytics-backend tar czf - /app/data" > backup-$(date +%Y%m%d).tar.gz

# Restore database
cat backup-20240101.tar.gz | ssh ubuntu@<instance-ip> "docker exec -i glanalytics-backend tar xzf - -C /"
```

## Support

- **Oracle Cloud Free Tier**: https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier.htm
- **Cloudflare Free Plan**: https://www.cloudflare.com/plans/free/
- **Terraform OCI Provider**: https://registry.terraform.io/providers/oracle/oci/latest/docs
- **Let's Encrypt**: https://letsencrypt.org/docs/

## License

This deployment configuration is part of the GLAnalytics project.
