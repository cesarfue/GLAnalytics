.PHONY: help install install-backend install-frontend dev dev-backend dev-frontend build build-backend build-frontend seed clean test start-backend start-frontend stop \
	docker-restart docker-logs \
	terraform-init terraform-plan terraform-apply terraform-retry terraform-destroy terraform-output terraform-status \
	ssh wait-for-ssh ansible-ping ansible-deploy ansible-check \
	deploy-setup deploy-check deploy-full deploy-status generate-ssh-key \
	cleanup-categories reset-transactions \
	open-prod setup-hosts prod-logs sync-db-to-prod prod-sql \
	gh-status gh-logs gh-watch

dev-backend:
	@echo "Starting backend in development mode..."
	cd backend && npm run start:dev

dev-frontend:
	@echo "Starting frontend in development mode..."
	cd frontend && npm start

dev:
	@echo "Starting both backend and frontend..."
	@echo "Backend will run on http://localhost:3000"
	@echo "Frontend will run on http://localhost:3001"
	@make -j2 dev-backend dev-frontend

build: build-backend build-frontend
	@echo "Build completed successfully"

build-backend:
	@echo "Building backend..."
	cd backend && npm run build

build-frontend:
	@echo "Building frontend..."
	cd frontend && npm run build

test: test-backend test-frontend

test-backend:
	@echo "Running backend tests..."
	cd backend && npm test

test-frontend:
	@echo "Running frontend tests..."
	cd frontend && npm test

# ============================================================================
# Docker Commands (Local Development)
# ============================================================================

docker-restart:
	@echo "Restarting Docker containers..."
	docker compose restart

docker-logs:
	@echo "Viewing Docker logs (Ctrl+C to exit)..."
	docker compose logs -f

# ============================================================================
# Terraform Commands (Infrastructure as Code)
# ============================================================================

terraform-apply:
	@bash -c 'source credentials.sh && cd deploy/terraform && terraform apply -auto-approve'

terraform-retry:
	@echo "Retrying Terraform deployment until capacity available..."
	@./deploy/retry-deploy.sh

terraform-destroy:
	@bash -c 'source credentials.sh && cd deploy/terraform && terraform destroy -auto-approve'

terraform-status:
	@echo "=========================================="
	@echo "Terraform Infrastructure Status"
	@echo "=========================================="
	@echo ""
	@if [ ! -f deploy/terraform/terraform.tfstate ]; then \
		echo "❌ No Terraform state found"; \
		echo "Run 'make terraform-apply' to create infrastructure"; \
		exit 0; \
	fi
	@echo "📋 Resources:"
	@echo "──────────────────────────────────────────"
	@bash -c 'cd deploy/terraform && terraform state list 2>/dev/null || echo "No resources found"'
	@echo ""
	@echo "📊 Outputs:"
	@echo "──────────────────────────────────────────"
	@bash -c 'cd deploy/terraform && terraform output 2>/dev/null || echo "No outputs available"'
	@echo ""
	@echo "=========================================="

# ============================================================================
# Ansible Commands (Configuration Management)
# ============================================================================

ssh:
	@echo "Connecting to server via SSH..."
	@if [ ! -f deploy/ansible/inventory.ini ]; then \
		echo "ERROR: inventory.ini not found!"; \
		echo "Run 'make terraform-apply' first to create infrastructure"; \
		exit 1; \
	fi
	@HOST=$$(grep -A1 '\[glanalytics\]' deploy/ansible/inventory.ini | tail -n1 | awk '{print $$1}'); \
	echo "Connecting to $$HOST..."; \
	ssh -i ~/.ssh/glanalytics_oci.pem ubuntu@$$HOST

wait-for-ssh:
	@echo "Waiting for SSH to be available on server..."
	@if [ ! -f deploy/ansible/inventory.ini ]; then \
		echo "ERROR: inventory.ini not found!"; \
		echo "Run 'make terraform-apply' first to create infrastructure"; \
		exit 1; \
	fi
	@HOST=$$(grep -A1 '\[glanalytics\]' deploy/ansible/inventory.ini | tail -n1 | awk '{print $$1}'); \
	echo "Checking SSH connection to $$HOST..."; \
	MAX_ATTEMPTS=60; \
	ATTEMPT=1; \
	while [ $$ATTEMPT -le $$MAX_ATTEMPTS ]; do \
		echo "Attempt $$ATTEMPT/$$MAX_ATTEMPTS: Testing SSH connection..."; \
		if ssh -i ~/.ssh/glanalytics_oci.pem -o ConnectTimeout=5 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$$HOST "exit" 2>/dev/null; then \
			echo "✓ SSH connection successful!"; \
			break; \
		fi; \
		if [ $$ATTEMPT -eq $$MAX_ATTEMPTS ]; then \
			echo "ERROR: SSH connection failed after $$MAX_ATTEMPTS attempts (5 minutes)"; \
			exit 1; \
		fi; \
		echo "  Connection refused, waiting 5 seconds..."; \
		sleep 5; \
		ATTEMPT=$$((ATTEMPT + 1)); \
	done

ansible-ping:
	@echo "Testing connection to server..."
	@if [ ! -f deploy/ansible/inventory.ini ]; then \
		echo "ERROR: inventory.ini not found!"; \
		echo "Run 'make terraform-apply' first to create infrastructure"; \
		exit 1; \
	fi
	cd deploy/ansible && ansible -i inventory.ini all -m ping

ansible-check:
	@echo "Dry-run deployment (checking what would change)..."
	@bash -c 'source credentials.sh && cd deploy/ansible && ansible-playbook -i inventory.ini deploy.yml --check'

ansible-deploy:
	@echo "Deploying application to server..."
	@if [ ! -f deploy/ansible/inventory.ini ]; then \
		echo "ERROR: inventory.ini not found!"; \
		echo "Run 'make terraform-apply' first"; \
		exit 1; \
	fi
	@bash -c 'source credentials.sh && cd deploy/ansible && ansible-playbook -i inventory.ini deploy.yml'
	@echo ""
	@echo "Deployment complete! Check your domain"

# ============================================================================
# Deployment Helpers
# ============================================================================

generate-ssh-key:
	@echo "════════════════════════════════════════════════════════════════"
	@echo "Generating SSH keys for Oracle Cloud"
	@echo "════════════════════════════════════════════════════════════════"
	@echo ""
	@echo "⚠️  IMPORTANT: Two different uses for the SAME key pair:"
	@echo ""
	@echo "1️⃣  API Authentication (MANUAL setup required)"
	@echo "   → For Terraform to manage Oracle Cloud resources"
	@echo "   → You MUST add this to Oracle Cloud Console → API Keys"
	@echo ""
	@echo "2️⃣  SSH Access to Instance (AUTOMATIC via Terraform)"
	@echo "   → For connecting to the server after creation"
	@echo "   → Terraform automatically adds this to the instance"
	@echo ""
	@echo "════════════════════════════════════════════════════════════════"
	@echo ""
	@if [ -f ~/.ssh/glanalytics_oci.pem ]; then \
		echo "⚠️  SSH key already exists at ~/.ssh/glanalytics_oci.pem"; \
		echo "Delete it first if you want to generate a new one:"; \
		echo "  rm ~/.ssh/glanalytics_oci.pem*"; \
		exit 1; \
	fi
	@echo "Generating RSA key pair..."
	@ssh-keygen -t rsa -b 4096 -m PEM -f ~/.ssh/glanalytics_oci.pem -N "" -C "glanalytics-oci-key"
	@chmod 600 ~/.ssh/glanalytics_oci.pem
	@echo "Extracting public key in PEM format (for Oracle API authentication)..."
	@openssl rsa -in ~/.ssh/glanalytics_oci.pem -pubout -out ~/.ssh/glanalytics_oci_api_public.pem 2>/dev/null
	@chmod 644 ~/.ssh/glanalytics_oci_api_public.pem
	@echo "Extracting public key in OpenSSH format (for instance SSH access)..."
	@ssh-keygen -y -f ~/.ssh/glanalytics_oci.pem > ~/.ssh/glanalytics_oci_public.pem
	@chmod 644 ~/.ssh/glanalytics_oci_public.pem
	@echo ""
	@echo "✅ Key pair generated successfully!"
	@echo ""
	@echo "📁 Files created:"
	@echo "   Private key:      ~/.ssh/glanalytics_oci.pem"
	@echo "   Public key (PEM): ~/.ssh/glanalytics_oci_api_public.pem (for Oracle Console)"
	@echo "   Public key (SSH): ~/.ssh/glanalytics_oci_public.pem (for Terraform)"
	@echo ""
	@echo "════════════════════════════════════════════════════════════════"
	@echo "🔑 REQUIRED: Add this API key to Oracle Cloud Console"
	@echo "════════════════════════════════════════════════════════════════"
	@echo ""
	@cat ~/.ssh/glanalytics_oci_api_public.pem
	@echo ""
	@echo "════════════════════════════════════════════════════════════════"
	@echo ""
	@echo "📋 Steps to add API key:"
	@echo "   1. Go to: https://cloud.oracle.com/identity/domains/my-profile/api-keys"
	@echo "   2. Click 'Add API Key'"
	@echo "   3. Select 'Paste Public Key'"
	@echo "   4. Paste the key above"
	@echo "   5. Copy the fingerprint and update credentials.sh"
	@echo ""
	@echo "⚡ The SAME key will be automatically used by Terraform for SSH access"
	@echo "   to the instance (no manual setup needed for SSH access)"
	@echo ""
	@echo "Next: Update credentials.sh with the fingerprint, then run 'make deploy-full'"
	@echo "════════════════════════════════════════════════════════════════"

deploy-full:
	@make terraform-init
	@make terraform-apply
	@make wait-for-ssh
	@make ansible-ping
	@make ansible-deploy
	@echo ""
	@echo "=========================================="
	@echo "Deployment Complete! 🎉"
	@echo "=========================================="
	@make terraform-output

# ============================================================================
# Database Commands
# ============================================================================

refresh-db:
	@echo "⚠️  WARNING: This will erase ALL transactions and reimport from CSV!"
	@echo "Press Enter to continue or Ctrl+C to cancel..."
	@read confirm
	@echo "Removing database..."
	rm -f backend/data/*.db
	@echo "Recreating database schema..."
	cd backend && npm run seed
	@echo "Importing transactions from CSV..."
	cd backend && npm run import:csv
	@echo "✓ Database reset and transactions reimported successfully!"

# ============================================================================
# Production Access Commands
# ============================================================================

open-prod:
	@HOST=$$(grep -A1 '\[glanalytics\]' deploy/ansible/inventory.ini 2>/dev/null | tail -n1 | awk '{print $$1}' || echo "89.168.43.247"); \
	echo "Opening production app at http://$$HOST"; \
	open "http://$$HOST" || xdg-open "http://$$HOST" || echo "Visit: http://$$HOST"

setup-hosts:
	@HOST=$$(grep -A1 '\[glanalytics\]' deploy/ansible/inventory.ini 2>/dev/null | tail -n1 | awk '{print $$1}' || echo "89.168.43.247"); \
	echo "════════════════════════════════════════════════════════════════"; \
	echo "Add this line to your /etc/hosts file for easy access:"; \
	echo "════════════════════════════════════════════════════════════════"; \
	echo ""; \
	echo "$$HOST glanalytics.local gl-analytics"; \
	echo ""; \
	echo "════════════════════════════════════════════════════════════════"; \
	echo "Then run: sudo nano /etc/hosts"; \
	echo "Or:       echo '$$HOST glanalytics.local gl-analytics' | sudo tee -a /etc/hosts"; \
	echo ""; \
	echo "After adding, you can access the app at:"; \
	echo "  - http://glanalytics.local"; \
	echo "  - http://gl-analytics"

prod-logs:
	@echo "Viewing production logs (Ctrl+C to exit)..."
	@HOST=$$(grep -A1 '\[glanalytics\]' deploy/ansible/inventory.ini | tail -n1 | awk '{print $$1}'); \
	ssh -i ~/.ssh/glanalytics_oci.pem ubuntu@$$HOST "docker compose -f /opt/glanalytics/docker-compose.yml logs -f"

sync-db-to-prod:
	@echo "════════════════════════════════════════════════════════════════"
	@echo "⚠️  WARNING: This will replace the production database!"
	@echo "════════════════════════════════════════════════════════════════"
	@echo "This will copy your local database to production."
	@echo "All production data will be lost."
	@echo ""
	@echo "Press Enter to continue or Ctrl+C to cancel..."
	@read confirm
	@HOST=$$(grep -A1 '\[glanalytics\]' deploy/ansible/inventory.ini | tail -n1 | awk '{print $$1}'); \
	DB_FILE=$$(ls backend/data/*.db 2>/dev/null | head -1); \
	if [ -z "$$DB_FILE" ]; then \
		echo "❌ No database file found in backend/data/"; \
		exit 1; \
	fi; \
	echo "📦 Found database: $$DB_FILE"; \
	echo "📤 Uploading to production..."; \
	scp -i ~/.ssh/glanalytics_oci.pem "$$DB_FILE" ubuntu@$$HOST:/tmp/glanalytics-new.db; \
	echo "🛑 Stopping backend..."; \
	ssh -i ~/.ssh/glanalytics_oci.pem ubuntu@$$HOST "cd /opt/glanalytics && docker compose stop backend"; \
	echo "📋 Copying database via Docker volume..."; \
	ssh -i ~/.ssh/glanalytics_oci.pem ubuntu@$$HOST "sudo cp /tmp/glanalytics-new.db /var/lib/docker/volumes/glanalytics_backend-data/_data/glanalytics.db && sudo chown 1000:1000 /var/lib/docker/volumes/glanalytics_backend-data/_data/glanalytics.db"; \
	echo "♻️  Starting backend..."; \
	ssh -i ~/.ssh/glanalytics_oci.pem ubuntu@$$HOST "cd /opt/glanalytics && docker compose start backend"; \
	echo "⏳ Waiting for backend to be ready..."; \
	sleep 8; \
	if ssh -i ~/.ssh/glanalytics_oci.pem ubuntu@$$HOST "curl -f http://localhost:3000/api > /dev/null 2>&1"; then \
		echo "✅ Database synced successfully!"; \
		echo "🌐 Production is now using your local database"; \
	else \
		echo "⚠️  Backend may still be starting up. Check logs with: make prod-logs"; \
	fi

prod-sql:
	@echo "Opening SQLite shell for production database..."
	@echo "Common commands:"
	@echo "  .tables                    - List all tables"
	@echo "  .schema users              - Show users table structure"
	@echo "  SELECT * FROM users;       - List all users"
	@echo "  .quit                      - Exit"
	@echo ""
	@HOST=$$(grep -A1 '\[glanalytics\]' deploy/ansible/inventory.ini | tail -n1 | awk '{print $$1}'); \
	ssh -i ~/.ssh/glanalytics_oci.pem -t ubuntu@$$HOST "cd /opt/glanalytics && docker compose exec backend sqlite3 /app/data/glanalytics.db"

# ============================================================================
# GitHub Actions Commands
# ============================================================================

gh-status:
	@echo "════════════════════════════════════════════════════════════════"
	@echo "GitHub Actions - Recent Workflow Runs"
	@echo "════════════════════════════════════════════════════════════════"
	@gh run list --limit 10

gh-logs:
	@echo "════════════════════════════════════════════════════════════════"
	@echo "GitHub Actions - Latest Workflow Logs"
	@echo "════════════════════════════════════════════════════════════════"
	@gh run view --log

gh-watch:
	@echo "════════════════════════════════════════════════════════════════"
	@echo "GitHub Actions - Watch Latest Workflow (live updates)"
	@echo "════════════════════════════════════════════════════════════════"
	@gh run watch
