.PHONY: help install install-backend install-frontend dev dev-backend dev-frontend build build-backend build-frontend seed clean test start-backend start-frontend stop \
	docker-build docker-up docker-down docker-logs docker-ps docker-clean \
	terraform-init terraform-plan terraform-apply terraform-retry terraform-destroy terraform-output \
	ansible-ping ansible-deploy ansible-check \
	deploy-setup deploy-check deploy-full deploy-status generate-ssh-key \
	cleanup-categories reset-transactions

help:
	@echo "GLAnalytics - Available commands:"
	@echo ""
	@echo "Setup:"
	@echo "  make install          - Install all dependencies (backend + frontend)"
	@echo "  make install-backend  - Install backend dependencies only"
	@echo "  make install-frontend - Install frontend dependencies only"
	@echo ""
	@echo "Development:"
	@echo "  make dev              - Run backend and frontend in development mode"
	@echo "  make dev-backend      - Run backend in development mode"
	@echo "  make dev-frontend     - Run frontend in development mode"
	@echo ""
	@echo "Database:"
	@echo "  make seed                - Seed database with initial data"
	@echo "  make import-csv          - Import transactions from CSV file"
	@echo "  make reset-transactions  - Erase all transactions and reimport from CSV"
	@echo "  make cleanup-categories  - Clean up duplicate categories"
	@echo ""
	@echo "Build:"
	@echo "  make build            - Build both backend and frontend for production"
	@echo "  make build-backend    - Build backend only"
	@echo "  make build-frontend   - Build frontend only"
	@echo ""
	@echo "Cleanup:"
	@echo "  make clean            - Remove build artifacts and node_modules"
	@echo "  make clean-backend    - Clean backend only"
	@echo "  make clean-frontend   - Clean frontend only"
	@echo ""
	@echo "Testing:"
	@echo "  make test             - Run all tests"
	@echo "  make test-backend     - Run backend tests"
	@echo "  make test-frontend    - Run frontend tests"
	@echo ""
	@echo "Docker (Local):"
	@echo "  make docker-build     - Build Docker images"
	@echo "  make docker-up        - Start Docker containers"
	@echo "  make docker-down      - Stop Docker containers"
	@echo "  make docker-logs      - View Docker logs"
	@echo "  make docker-ps        - List running containers"
	@echo "  make docker-clean     - Remove containers and images"
	@echo ""
	@echo "Deployment - Infrastructure:"
	@echo "  make terraform-init   - Initialize Terraform"
	@echo "  make terraform-plan   - Preview infrastructure changes"
	@echo "  make terraform-apply  - Deploy infrastructure to Oracle Cloud"
	@echo "  make terraform-retry  - Auto-retry deployment until capacity available"
	@echo "  make terraform-output - Show infrastructure outputs (IP, domain, etc.)"
	@echo "  make terraform-destroy- Destroy infrastructure (WARNING!)"
	@echo ""
	@echo "Deployment - Application:"
	@echo "  make ansible-ping     - Test connection to server"
	@echo "  make ansible-deploy   - Deploy application to server"
	@echo "  make ansible-check    - Dry-run deployment (no changes)"
	@echo ""
	@echo "Deployment - Full Workflow:"
	@echo "  make generate-ssh-key - Generate SSH key for Oracle Cloud (PEM format)"
	@echo "  make deploy-setup     - Setup credentials and check prerequisites"
	@echo "  make deploy-check     - Validate deployment configuration"
	@echo "  make deploy-full      - Complete deployment (infrastructure + app)"
	@echo "  make deploy-status    - Check deployment status"

install: install-backend install-frontend
	@echo "All dependencies installed successfully"

install-backend:
	@echo "Installing backend dependencies..."
	cd backend && npm install

install-frontend:
	@echo "Installing frontend dependencies..."
	cd frontend && npm install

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

seed:
	@echo "Seeding database..."
	cd backend && npm run seed

import-csv:
	@echo "Importing transactions from CSV..."
	cd backend && npm run import:csv

build: build-backend build-frontend
	@echo "Build completed successfully"

build-backend:
	@echo "Building backend..."
	cd backend && npm run build

build-frontend:
	@echo "Building frontend..."
	cd frontend && npm run build

start-backend:
	@echo "Starting backend in production mode..."
	cd backend && npm run start:prod

test: test-backend test-frontend

test-backend:
	@echo "Running backend tests..."
	cd backend && npm test

test-frontend:
	@echo "Running frontend tests..."
	cd frontend && npm test

clean: clean-backend clean-frontend
	@echo "Cleaned all build artifacts"

clean-backend:
	@echo "Cleaning backend..."
	rm -rf backend/node_modules backend/dist backend/data/*.db

clean-frontend:
	@echo "Cleaning frontend..."
	rm -rf frontend/node_modules frontend/build

clean-deps:
	@echo "Removing all node_modules..."
	rm -rf backend/node_modules frontend/node_modules

reset: clean install seed
	@echo "Project reset complete"

# ============================================================================
# Docker Commands (Local Development)
# ============================================================================

docker-build:
	@echo "Building Docker images..."
	docker-compose build

docker-up:
	@echo "Starting Docker containers..."
	@echo "Backend: http://localhost:3000"
	@echo "Frontend: http://localhost:80"
	docker-compose up -d
	@echo ""
	@echo "Containers started! Use 'make docker-logs' to view logs"

docker-down:
	@echo "Stopping Docker containers..."
	docker-compose down

docker-logs:
	@echo "Viewing Docker logs (Ctrl+C to exit)..."
	docker-compose logs -f

docker-ps:
	@echo "Running containers:"
	docker-compose ps

docker-restart:
	@echo "Restarting Docker containers..."
	docker-compose restart

docker-clean:
	@echo "Cleaning Docker containers and images..."
	docker-compose down -v --rmi all
	@echo "Docker cleanup complete"

docker-shell-backend:
	@echo "Opening shell in backend container..."
	docker-compose exec backend sh

docker-shell-frontend:
	@echo "Opening shell in frontend container..."
	docker-compose exec frontend sh

# ============================================================================
# Terraform Commands (Infrastructure as Code)
# ============================================================================

terraform-init:
	@echo "Initializing Terraform..."
	@if [ ! -f credentials.sh ]; then \
		echo "ERROR: credentials.sh not found!"; \
		echo "Copy credentials.sh.example to credentials.sh and fill in your values"; \
		exit 1; \
	fi
	cd deploy/terraform && terraform init

terraform-validate:
	@echo "Validating Terraform configuration..."
	cd deploy/terraform && terraform validate

terraform-plan:
	@echo "Planning Terraform changes..."
	@if [ ! -f credentials.sh ]; then \
		echo "ERROR: credentials.sh not found!"; \
		exit 1; \
	fi
	@bash -c 'source credentials.sh && cd deploy/terraform && terraform plan'

terraform-apply:
	@echo "Applying Terraform changes..."
	@echo "This will create infrastructure on Oracle Cloud"
	@if [ ! -f credentials.sh ]; then \
		echo "ERROR: credentials.sh not found!"; \
		exit 1; \
	fi
	@bash -c 'source credentials.sh && cd deploy/terraform && terraform apply'
	@echo ""
	@echo "Infrastructure deployed! Run 'make terraform-output' to see details"

terraform-apply-auto:
	@echo "Auto-applying Terraform changes (no confirmation)..."
	@bash -c 'source credentials.sh && cd deploy/terraform && terraform apply -auto-approve'

terraform-retry:
	@echo "Retrying Terraform deployment until capacity available..."
	@./deploy/retry-deploy.sh

terraform-output:
	@echo "Terraform outputs:"
	@cd deploy/terraform && terraform output

terraform-show:
	@echo "Current Terraform state:"
	@cd deploy/terraform && terraform show

terraform-destroy:
	@echo "WARNING: This will destroy all infrastructure!"
	@echo "Press Ctrl+C to cancel, or Enter to continue..."
	@read confirm
	@bash -c 'source credentials.sh && cd deploy/terraform && terraform destroy'

terraform-destroy-auto:
	@echo "Auto-destroying infrastructure (no confirmation)..."
	@bash -c 'source credentials.sh && cd deploy/terraform && terraform destroy -auto-approve'

# ============================================================================
# Ansible Commands (Configuration Management)
# ============================================================================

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

ansible-deploy-verbose:
	@echo "Deploying with verbose output..."
	@bash -c 'source credentials.sh && cd deploy/ansible && ansible-playbook -i inventory.ini deploy.yml -vvv'

ansible-facts:
	@echo "Gathering server facts..."
	cd deploy/ansible && ansible -i inventory.ini all -m setup

# ============================================================================
# Deployment Helpers
# ============================================================================

generate-ssh-key:
	@echo "Generating SSH key for Oracle Cloud..."
	@if [ -f ~/.ssh/glanalytics_oci.pem ]; then \
		echo "⚠️  SSH key already exists at ~/.ssh/glanalytics_oci.pem"; \
		echo "Delete it first if you want to generate a new one:"; \
		echo "  rm ~/.ssh/glanalytics_oci.pem*"; \
		exit 1; \
	fi
	@ssh-keygen -t rsa -b 4096 -m PEM -f ~/.ssh/glanalytics_oci.pem -N "" -C "glanalytics-oci-key"
	@chmod 600 ~/.ssh/glanalytics_oci.pem
	@chmod 644 ~/.ssh/glanalytics_oci.pem.pub
	@cp ~/.ssh/glanalytics_oci.pem.pub ~/.ssh/glanalytics_oci_public.pem
	@chmod 644 ~/.ssh/glanalytics_oci_public.pem
	@echo ""
	@echo "✓ SSH key generated successfully!"
	@echo ""
	@echo "Private key: ~/.ssh/glanalytics_oci.pem"
	@echo "Public key:  ~/.ssh/glanalytics_oci_public.pem (Oracle Cloud format)"
	@echo "             ~/.ssh/glanalytics_oci.pem.pub (standard format)"
	@echo ""
	@echo "📋 Copy this public key to Oracle Cloud:"
	@echo "════════════════════════════════════════"
	@cat ~/.ssh/glanalytics_oci_public.pem
	@echo "════════════════════════════════════════"
	@echo ""
	@echo "Note: Oracle Cloud requires public key file to have .pem extension"
	@echo ""
	@echo "Next steps:"
	@echo "1. Go to Oracle Cloud Console"
	@echo "2. Navigate to Compute > Instances > Create Instance"
	@echo "3. Paste the public key above in 'SSH Keys' section"
	@echo "4. Or use 'make deploy-setup' to continue deployment"

deploy-setup:
	@echo "Deployment Setup Wizard"
	@echo "======================="
	@echo ""
	@if [ ! -f credentials.sh ]; then \
		echo "Creating credentials.sh from example..."; \
		cp credentials.sh.example credentials.sh; \
		echo "✓ credentials.sh created"; \
		echo ""; \
		echo "NEXT STEPS:"; \
		echo "1. Edit credentials.sh with your actual values"; \
		echo "2. Run 'make deploy-check' to validate configuration"; \
		echo "3. Run 'make deploy-full' to deploy everything"; \
	else \
		echo "✓ credentials.sh already exists"; \
	fi

deploy-check:
	@echo "Checking deployment prerequisites..."
	@echo ""
	@echo "1. Checking credentials file..."
	@if [ -f credentials.sh ]; then \
		echo "   ✓ credentials.sh exists"; \
	else \
		echo "   ✗ credentials.sh not found"; \
		echo "   Run 'make deploy-setup' first"; \
		exit 1; \
	fi
	@echo ""
	@echo "2. Checking required tools..."
	@command -v terraform >/dev/null 2>&1 && echo "   ✓ terraform installed" || echo "   ✗ terraform not found (install: brew install terraform)"
	@command -v ansible >/dev/null 2>&1 && echo "   ✓ ansible installed" || echo "   ✗ ansible not found (install: brew install ansible)"
	@command -v docker >/dev/null 2>&1 && echo "   ✓ docker installed" || echo "   ✗ docker not found (install: brew install docker)"
	@command -v ssh >/dev/null 2>&1 && echo "   ✓ ssh installed" || echo "   ✗ ssh not found"
	@echo ""
	@echo "3. Checking SSH keys..."
	@bash -c 'source credentials.sh && \
		if [ -f "$$TF_VAR_ssh_public_key_path" ]; then \
			echo "   ✓ SSH public key found"; \
		else \
			echo "   ✗ SSH public key not found at $$TF_VAR_ssh_public_key_path"; \
		fi && \
		if [ -f "$$TF_VAR_ssh_private_key_path" ]; then \
			echo "   ✓ SSH private key found"; \
		else \
			echo "   ✗ SSH private key not found at $$TF_VAR_ssh_private_key_path"; \
		fi'
	@echo ""
	@echo "All checks passed! Ready to deploy."

deploy-full:
	@echo "Starting full deployment..."
	@echo "==========================="
	@echo ""
	@echo "This will:"
	@echo "1. Initialize Terraform"
	@echo "2. Deploy infrastructure to Oracle Cloud"
	@echo "3. Wait for server initialization"
	@echo "4. Deploy application with Ansible"
	@echo ""
	@echo "Press Enter to continue or Ctrl+C to cancel..."
	@read confirm
	@make terraform-init
	@make terraform-apply
	@echo ""
	@echo "Waiting 5 minutes for server initialization..."
	@sleep 300
	@make ansible-ping
	@make ansible-deploy
	@echo ""
	@echo "=========================================="
	@echo "Deployment Complete! 🎉"
	@echo "=========================================="
	@make terraform-output

deploy-status:
	@echo "Deployment Status"
	@echo "================="
	@echo ""
	@if [ -f deploy/terraform/terraform.tfstate ]; then \
		echo "Infrastructure: ✓ Deployed"; \
		make terraform-output; \
	else \
		echo "Infrastructure: ✗ Not deployed"; \
	fi
	@echo ""
	@if [ -f deploy/ansible/inventory.ini ]; then \
		echo "Inventory: ✓ Generated"; \
		make ansible-ping 2>/dev/null && echo "Server: ✓ Reachable" || echo "Server: ✗ Not reachable"; \
	else \
		echo "Inventory: ✗ Not generated"; \
	fi

deploy-ssh:
	@echo "Connecting to server via SSH..."
	@bash -c 'source credentials.sh && ssh -i $$TF_VAR_ssh_private_key_path ubuntu@$$(cd deploy/terraform && terraform output -raw instance_public_ip)'

deploy-logs-backend:
	@echo "Viewing backend logs on server..."
	@bash -c 'source credentials.sh && ssh -i $$TF_VAR_ssh_private_key_path ubuntu@$$(cd deploy/terraform && terraform output -raw instance_public_ip) "docker logs -f glanalytics-backend"'

deploy-logs-frontend:
	@echo "Viewing frontend logs on server..."
	@bash -c 'source credentials.sh && ssh -i $$TF_VAR_ssh_private_key_path ubuntu@$$(cd deploy/terraform && terraform output -raw instance_public_ip) "docker logs -f glanalytics-frontend"'

# ============================================================================
# Database Commands
# ============================================================================

cleanup-categories:
	@echo "Cleaning up duplicate categories..."
	cd backend && npm run cleanup:categories

reset-transactions:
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
