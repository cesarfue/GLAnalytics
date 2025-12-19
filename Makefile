.PHONY: help install install-backend install-frontend dev dev-backend dev-frontend build build-backend build-frontend seed clean test start-backend start-frontend stop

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
	@echo "  make seed             - Seed database with initial data"
	@echo "  make import-csv       - Import transactions from CSV file"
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
