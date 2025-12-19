# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

GLAnalytics is a web-based accounting analytics and forecasting application for associations. It replaces a Google Sheets-based system with a robust multi-user application that provides:
- Transaction forecasting and tracking
- Budget planning by project
- Cash flow projections
- Expense submission workflow
- Integration with Paheko accounting system

## Architecture

### Stack

**Backend**: NestJS
- TypeScript-based Node.js framework
- RESTful API architecture
- SQLite database with TypeORM
- JWT authentication

**Frontend**: React
- Component-based UI with TypeScript
- Tailwind CSS for styling
- React Router for navigation
- Axios for API communication

**Database**: SQLite
- Lightweight, file-based database
- Suitable for association-scale deployments
- Easy backup and migration

### Project Structure

```
/backend          NestJS application
  /src
    /auth         Authentication module
    /users        User management
    /transactions Transaction entities and services
    /budgets      Budget forecasting
    /treasury     Cash flow planning
    /expenses     Public expense submissions
    /paheko       Paheko API integration

/frontend         React application
  /src
    /components   Reusable UI components
    /pages        Page-level components
    /services     API client services
    /hooks        Custom React hooks
    /config       Theme and configuration
```

## Data Model

### Core Entities

**User**
- id, firstName, lastName, passwordHash
- role: 'admin' | 'member'
- requiresPasswordReset: boolean

**Transaction** (Certain movements)
- id, date, amount, type (income/expense)
- category, project, label, reference, comment
- completed: boolean (marks if exported to Paheko)
- createdBy: User

**BudgetEstimate** (Uncertain movements)
- id, project, category, estimatedAmount
- startMonth, endMonth (for recurring estimates)
- notes

**ExpenseSubmission** (Public form submissions)
- id, label, submitterName, amount, date
- attachmentUrl, status ('pending' | 'processed' | 'rejected')
- processedBy: User, processedAt: Date

**Project**
- id, name, paheko_id
- year, status ('active' | 'archived')

**Category**
- id, code, label
- type: 'expense' | 'revenue'

## Key Features

### User Management

**Authentication**
- Simple login with first name + last name
- Optional password (set by admin or on first login)
- JWT-based session management

**Authorization**
- Admin: Full CRUD on all data
- Member: Read-only access to analytics and budgets
- Public: Can submit expenses via public form

### Transaction Management

**Certain Transactions** (Mouvements certains)
- Known expenses/income with confirmed amounts
- Detailed metadata (category, project, reference, etc.)
- Can be marked as "completed" to export to Paheko
- Displayed in upcoming transactions list

**Budget Estimates** (Estimations budgétaires)
- Uncertain movements for budget planning
- Associated with projects for forecast budgets view
- Not exported to Paheko
- Used for treasury planning alongside certain transactions

### Views

**Upcoming Transactions**
- List of certain transactions not yet completed
- Filter by date range, project, category
- Sort by date, amount
- Mark as completed (exports to Paheko if admin)

**Forecast Budgets**
- Aggregated view by project
- Shows both certain transactions and budget estimates
- Grouped by expense/revenue categories
- Filterable by fiscal year

**Cash Flow Plan** (Plan de trésorerie)
- Month-by-month account balance projection
- Combines certain transactions + budget estimates
- Shows running balance evolution
- Color-coded for positive/negative cash flow

**Expense Submissions**
- Public form (no authentication required)
- Attachments stored in uploads directory
- Admin review and processing workflow

## Styling Guidelines

### Color Palette

Defined in `/frontend/src/config/theme.ts`:
- Primary: Orange tones
- Neutral: Gray scale (backgrounds, borders, text)
- Accents: White for cards and highlights
- Avoid: Red, green, blue (no traffic light colors)

### Component Design

- Sidebar navigation (left side, persistent)
- Card-based layouts for content sections
- Consistent spacing using Tailwind spacing scale
- Reusable components for tables, forms, buttons
- No emojis in UI

### Code Style

- No code comments (code should be self-documenting)
- DRY principle: extract repeated logic to utilities
- Reusable components over duplication
- TypeScript strict mode enabled
- Consistent naming conventions

## Paheko Integration

### Export Workflow

**Transaction Export**
- POST to `/api/accounting/transaction`
- Basic Auth with configured credentials
- Payload mapping:
  - Income: debit = bank account, credit = category account
  - Expense: debit = category account, credit = bank account
  - Project mapping via PROJECT_MAP

**Configuration**
- Paheko URL, credentials stored in backend environment
- Project name to Paheko ID mapping in database
- Category code mapping to Paheko chart of accounts

**Status Tracking**
- Transactions marked as "completed" after successful export
- Export errors logged for admin review
- Retry mechanism for failed exports

## Development Workflow

### Backend Development

**Running locally**
```bash
cd backend
npm install
npm run start:dev
```

**Database migrations**
```bash
npm run migration:generate -- -n MigrationName
npm run migration:run
```

**Testing**
```bash
npm run test
npm run test:e2e
```

### Frontend Development

**Running locally**
```bash
cd frontend
npm install
npm start
```

**Building for production**
```bash
npm run build
```

### Environment Configuration

**Backend** (`.env`)
- DATABASE_PATH
- JWT_SECRET
- PAHEKO_API_URL
- PAHEKO_API_USER
- PAHEKO_API_PASSWORD
- PAHEKO_ID_YEAR
- PAHEKO_BANK_ACCOUNT

**Frontend** (`.env`)
- REACT_APP_API_URL

## Security Considerations

- API credentials not hardcoded (use environment variables)
- JWT tokens with expiration
- Role-based access control on all endpoints
- File upload validation and sanitization
- SQL injection prevention via ORM
- XSS protection in React (automatic escaping)

## Roadmap

See `ROADMAP.md` for detailed implementation phases and task breakdown.
