# Testing Guide

## Setup Complete

✅ Backend API running on http://localhost:3000
✅ Frontend builds successfully
✅ Database seeded with admin user

## Test Scenarios

### 1. Test Login Flow

**Admin Login:**
- First Name: `Admin`
- Last Name: `User`
- Password: `admin123`

Expected: Successfully login and redirect to dashboard

### 2. Test User Creation (Admin Only)

1. Navigate to Users page (sidebar)
2. Click "Create User"
3. Fill in details:
   - First Name: `Test`
   - Last Name: `Member`
   - Role: `Member`
   - Password: Leave empty or set one
4. Submit

Expected: User created and appears in list

### 3. Test First-Time Login Flow

If you created a user without password:

1. Logout
2. Login with:
   - First Name: `Test`
   - Last Name: `Member`
   - Password: Leave empty
3. Expected: Password setup screen appears
4. Set password (minimum 6 characters)
5. Expected: Redirected to dashboard

### 4. Test Protected Routes

1. While logged out, try accessing http://localhost:3001/users
2. Expected: Redirected to login page

### 5. Test Role-Based Access

1. Login as member user
2. Try accessing Users page
3. Expected: "Access Denied" message

### 6. Test Navigation

Click through all sidebar items:
- Dashboard
- Transactions (placeholder)
- Budget Forecasts (coming soon)
- Cash Flow Plan (coming soon)
- Expense Submissions (coming soon)
- Users (admin only)

## API Testing with curl

**Login:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Admin","lastName":"User","password":"admin123"}'
```

**Get Users (requires token):**
```bash
TOKEN="your-jwt-token-here"
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer $TOKEN"
```

**Create User:**
```bash
TOKEN="your-jwt-token-here"
curl -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"firstName":"New","lastName":"User","role":"member"}'
```

## Running the Application

### Start Development Servers

```bash
make dev
```

Or separately:
```bash
make dev-backend   # Terminal 1
make dev-frontend  # Terminal 2
```

### Access Points

- Frontend: http://localhost:3001
- Backend API: http://localhost:3000/api
- API Docs: Not yet implemented

## Known Issues

- Placeholder pages (Budgets, Treasury, Expenses) show "Coming soon"
- No transaction data yet
- Dashboard shows zero data (this is correct for fresh install)

## Next Steps

Phase 2 will implement:
- Transaction CRUD operations
- Projects and Categories management
- Budget estimates
- Cash flow calculations
- Charts and visualizations
