# GLAnalytics

Web-based accounting analytics and forecasting application for associations.

## Features

- Transaction forecasting and tracking
- Budget planning by project
- Cash flow projections
- Expense submission workflow
- Integration with Paheko accounting system
- User management with role-based access

## Tech Stack

**Backend:** NestJS, TypeScript, SQLite, TypeORM, JWT
**Frontend:** React, TypeScript, Tailwind CSS, React Router, Axios

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Make (optional, for using Makefile commands)

### Installation

```bash
make install
```

Or manually:

```bash
cd backend && npm install
cd ../frontend && npm install
```

### Setup Database

```bash
make seed
```

This creates:
- Admin user (credentials: Admin User / admin123)
- Sample projects and categories

### Development

Run both frontend and backend:

```bash
make dev
```

Or run separately:

```bash
make dev-backend    # Backend on http://localhost:3000
make dev-frontend   # Frontend on http://localhost:3001
```

### Production Build

```bash
make build
```

## Available Commands

Run `make help` to see all available commands:

- `make install` - Install all dependencies
- `make dev` - Run in development mode
- `make build` - Build for production
- `make seed` - Seed database
- `make test` - Run tests
- `make clean` - Remove build artifacts

## Project Structure

```
/backend
  /src
    /auth         - JWT authentication
    /users        - User management
    /projects     - Project entities
    /categories   - Category entities
    /transactions - Transaction management
    /budgets      - Budget estimates
    /expenses     - Expense submissions
    /paheko       - Paheko API integration

/frontend
  /src
    /components   - Reusable UI components
    /pages        - Page components
    /services     - API services
    /config       - Configuration
```

## Environment Variables

### Backend (.env)

```env
DATABASE_PATH=./data/glanalytics.db
JWT_SECRET=your-secret-key
JWT_EXPIRATION=7d
PAHEKO_API_URL=https://your-instance.paheko.cloud/api
PAHEKO_API_USER=your-user
PAHEKO_API_PASSWORD=your-password
PAHEKO_ID_YEAR=1
PAHEKO_BANK_ACCOUNT=512A
```

### Frontend (.env)

```env
PORT=3001
REACT_APP_API_URL=http://localhost:3000/api
```

## Default Admin Credentials

After running `make seed`:

- Username: Admin User
- Password: admin123

## Documentation

See `CLAUDE.md` for detailed architectural documentation and development guidelines.

See `ROADMAP.md` for implementation phases and planned features.

## License

UNLICENSED - Private project
