# GLAnalytics - Roadmap

Implementation roadmap for the GLAnalytics web application.

## Phase 1: Foundation & Authentication

### 1.1 Project Setup
- Initialize NestJS backend project
- Initialize React frontend project with TypeScript
- Configure TypeORM with SQLite
- Setup Tailwind CSS in frontend
- Configure ESLint and Prettier for both projects
- Create base folder structure
- Setup environment variable management

### 1.2 Database Schema
- Create User entity (id, firstName, lastName, passwordHash, role, requiresPasswordReset)
- Create Project entity (id, name, paheko_id, year, status)
- Create Category entity (id, code, label, type)
- Create initial migration
- Seed script for default admin user and basic categories

### 1.3 Authentication System
- JWT strategy implementation in NestJS
- Auth module with login endpoint
- Password hashing with bcrypt
- Auth guard for protected routes
- Role-based authorization decorator
- Login page in React
- First login password setup flow
- JWT storage and axios interceptor in frontend
- Protected route wrapper component

### 1.4 User Management (Admin Only)
- User CRUD endpoints
- User list page with table component
- Create user form
- Edit user modal
- Delete confirmation dialog
- Role assignment interface

## Phase 2: Core Data Models & UI Framework

### 2.1 Design System
- Create theme configuration file with color palette (orange, gray, white)
- Reusable Button component with variants
- Reusable Input/Select/Textarea components
- Card component for content sections
- Table component with sorting
- Modal/Dialog component
- Form validation utilities
- Loading states and skeleton loaders

### 2.2 Layout & Navigation
- Sidebar navigation component
- Main layout wrapper with sidebar
- Route configuration
- Navigation items with active states
- Responsive sidebar (collapsible on mobile)
- Header component with user info and logout

### 2.3 Project & Category Management
- Project CRUD endpoints
- Category CRUD endpoints
- Projects list page
- Project form (create/edit)
- Categories list page
- Category form (create/edit)
- Project/Category selection dropdowns for forms

## Phase 3: Transaction Management

### 3.1 Transaction Backend
- Transaction entity (id, date, amount, type, category, project, label, reference, comment, completed, createdBy)
- Transaction module with CRUD operations
- Filtering by date range, project, category
- Sorting by date, amount
- Pagination support
- Validation rules (label required, amount > 0, etc.)

### 3.2 Transaction Frontend
- Transaction list page
- Filter panel (date range picker, project filter, category filter)
- Transaction table with sorting
- Create transaction form
- Edit transaction modal
- Delete confirmation
- Mark as completed action (admin only)
- Transaction detail view

### 3.3 Transaction Form Enhancements
- Date picker component
- Amount input with currency formatting
- Category autocomplete with account codes
- Project selector with active projects only
- Reference and comment fields
- Form validation feedback
- Success/error notifications

## Phase 4: Budget Estimates

### 4.1 Budget Estimate Backend
- BudgetEstimate entity (id, project, category, estimatedAmount, startMonth, endMonth, notes)
- BudgetEstimate CRUD endpoints
- Filtering and aggregation queries
- Monthly breakdown calculation
- Association with projects

### 4.2 Budget Estimate Frontend
- Budget estimates list page
- Create/edit budget estimate form
- Month range selector
- Budget estimate summary cards by project
- Recurring estimate handling
- Allocation to specific months

## Phase 5: Analytics Views

### 5.1 Forecast Budgets View
- Backend aggregation query combining transactions + estimates
- Group by project and category
- Calculate totals for income/expense
- Filter by fiscal year
- Forecast budgets page layout
- Project budget cards
- Expense/revenue breakdown by category
- Total summary section
- Year selector

### 5.2 Cash Flow Plan View
- Backend monthly aggregation
- Combine certain transactions + budget estimates
- Calculate running balance month by month
- Starting balance configuration
- Cash flow plan page layout
- Month-by-month table/chart
- Balance evolution visualization
- Color coding for positive/negative
- Export to CSV functionality

### 5.3 Visualization Enhancements
- Chart library integration (recharts or similar)
- Line chart for balance evolution
- Bar chart for monthly income/expense
- Pie chart for expense categories
- Interactive tooltips
- Responsive charts

## Phase 6: Expense Submission Workflow

### 6.1 Public Expense Form
- ExpenseSubmission entity (id, label, submitterName, amount, date, attachmentUrl, status, processedBy, processedAt)
- Public POST endpoint (no auth required)
- File upload handling (multer)
- File type validation (images, PDFs)
- File size limits
- Storage in uploads directory
- Public expense submission page (standalone route)
- Simple form with label, name, amount, attachment
- Success confirmation message

### 6.2 Expense Review Dashboard (Admin)
- Expense submissions list endpoint with filtering
- Pending submissions page
- Submission detail view
- Approve/reject actions
- Convert to transaction action
- Attachment preview/download
- Status badges
- Processing history

## Phase 7: Paheko Integration

### 7.1 Paheko Service Setup
- Paheko configuration in environment
- HTTP client for Paheko API
- Basic auth implementation
- Test connection endpoint
- Error handling and logging

### 7.2 Transaction Export
- Export transaction to Paheko function
- Payload mapping (income/expense to debit/credit)
- Project name to Paheko ID mapping
- Category code to account number parsing
- Handle export on "mark as completed"
- Export status tracking
- Retry failed exports
- Export history logging

### 7.3 Export Management UI
- Export status indicators in transaction list
- Manual export retry button
- Export log viewer
- Paheko sync status dashboard
- Configuration test page

## Phase 8: Polish & Deployment

### 8.1 Testing
- Unit tests for critical backend services
- Integration tests for API endpoints
- Frontend component tests
- E2E tests for critical workflows
- Error boundary components

### 8.2 Performance & UX
- Loading states throughout application
- Optimistic UI updates
- Debounced search inputs
- Pagination for large lists
- Caching strategies
- Mobile responsiveness verification

### 8.3 Documentation & Deployment
- API documentation (Swagger)
- User guide for administrators
- User guide for members
- Deployment guide
- Database backup strategy
- Environment setup documentation
- Docker configuration (optional)

### 8.4 Data Migration
- Export script for Google Sheets data
- Import script to populate database
- Transaction mapping (with/without label)
- Project and category extraction
- Data validation during import
- Migration testing

## Future Enhancements (Post-MVP)

### Advanced Features
- Email notifications for expense submissions
- Recurring transaction templates
- Budget vs actual comparison
- Multi-year historical analysis
- Advanced filtering and search
- Bulk operations
- Data export (Excel, PDF reports)
- Audit trail for all changes
- Two-factor authentication
- API rate limiting
- Automatic Paheko sync scheduling

### Integration Improvements
- Bidirectional Paheko sync (import from Paheko)
- Bank statement import
- Receipt OCR for expense submissions
- Calendar integration for deadline tracking

## Implementation Order

Recommended sequence for development:

1. Phase 1: Foundation (required for everything else)
2. Phase 2.1-2.2: Design system and layout (enables parallel frontend work)
3. Phase 2.3 + Phase 3: Projects/Categories + Transactions (core functionality)
4. Phase 4: Budget Estimates (analytical foundation)
5. Phase 5: Analytics Views (delivers main value)
6. Phase 6: Expense Workflow (nice-to-have, can be done in parallel)
7. Phase 7: Paheko Integration (can be last, system works without it)
8. Phase 8: Polish and deploy

## Current Status

Phase 1.1 in progress: Backend initialized, configuring dependencies.
