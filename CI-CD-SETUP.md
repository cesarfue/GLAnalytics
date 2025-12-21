# CI/CD Setup Guide

This project uses GitHub Actions for continuous deployment to Oracle Cloud.

## How It Works

1. **Push to Main**: When you push code to the `main` branch, GitHub Actions automatically deploys it
2. **Server Pull**: The workflow SSHs into the server and pulls the latest code
3. **Rebuild**: Docker containers are rebuilt with the new code
4. **Health Check**: Backend and frontend are verified before completing

## Setup Instructions

### 1. Configure GitHub Secrets

Go to your GitHub repository → Settings → Secrets and variables → Actions → New repository secret

Add these three secrets:

#### SSH_PRIVATE_KEY
```bash
# Copy your SSH private key
cat ~/.ssh/glanalytics_oci.pem
```
Paste the entire content (including `-----BEGIN RSA PRIVATE KEY-----` and `-----END RSA PRIVATE KEY-----`)

#### SERVER_HOST
```
89.168.43.247
```
(Or get it from: `make terraform-output`)

#### SERVER_USER
```
ubuntu
```

### 2. Push Your Code

```bash
git push origin main
```

### 3. Monitor Deployment

Go to: https://github.com/cesarfue/GLAnalytics/actions

You'll see the deployment running. It takes about 2-3 minutes.

## Local Access Setup

### Add Hosts Entry

Run this command to see the instructions:
```bash
make setup-hosts
```

Then add the line to your `/etc/hosts` file:
```bash
echo '89.168.43.247 glanalytics.local gl-analytics' | sudo tee -a /etc/hosts
```

Now you can access the app at:
- http://glanalytics.local
- http://gl-analytics
- http://89.168.43.247

## Useful Commands

### Access Production
```bash
make open-prod          # Open production app in browser
make ssh               # SSH into production server
make prod-logs         # View live production logs
```

### Manual Deployment
```bash
make ansible-deploy    # Re-deploy without pushing to GitHub
```

### Check Status
```bash
make terraform-status  # Show infrastructure status
ssh -i ~/.ssh/glanalytics_oci.pem ubuntu@89.168.43.247 "docker compose -f /opt/glanalytics/docker-compose.yml ps"
```

## Deployment Flow

```
┌─────────────────┐
│  git push main  │
└────────┬────────┘
         │
         v
┌─────────────────────┐
│  GitHub Actions     │
│  - Checkout code    │
│  - Setup SSH        │
│  - Connect to server│
└────────┬────────────┘
         │
         v
┌─────────────────────────┐
│  Production Server      │
│  - Pull latest code     │
│  - Rebuild containers   │
│  - Restart services     │
│  - Health checks        │
└────────┬────────────────┘
         │
         v
┌─────────────────┐
│  App Updated    │
│  ✅ Live        │
└─────────────────┘
```

## Troubleshooting

### Deployment Failed

Check the GitHub Actions logs:
1. Go to https://github.com/cesarfue/GLAnalytics/actions
2. Click on the failed workflow
3. Check which step failed

Common issues:
- **SSH connection failed**: Check SERVER_HOST secret
- **Permission denied**: Check SSH_PRIVATE_KEY secret
- **Build failed**: Check code for errors locally first
- **Health check failed**: View logs with `make prod-logs`

### Container Not Starting

```bash
make ssh
docker compose -f /opt/glanalytics/docker-compose.yml logs
```

### Reset Deployment

```bash
# On server
cd /opt/glanalytics
git reset --hard origin/main
docker compose down
docker compose up -d --build
```

## Security Notes

- Never commit the `credentials.sh` file (it's in .gitignore)
- SSH private keys are stored as GitHub Secrets (encrypted)
- The deployment only works on the `main` branch
- Only authorized team members with push access can deploy

## Next Steps

1. ✅ Set up GitHub Secrets
2. ✅ Push code to trigger first deployment
3. ✅ Add hosts entry for local access
4. Configure DNS for custom domain (optional)
5. Re-run deployment to enable SSL (after DNS is configured)
