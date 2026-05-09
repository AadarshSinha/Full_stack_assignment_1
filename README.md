# Smart Expense Tracker for Remote Teams

**SE ZG503 - Full Stack Application Development (FSAD) Assignment**

## Problem Statement

Remote teams struggle to track, submit, and approve expenses across different currencies and categories. Manual processes lead to delayed reimbursements, lost receipts, and lack of visibility into team spending patterns.

This application provides a web-based **Smart Expense Tracker** that allows:
- **Employees** to submit and track expense reports
- **Managers** to approve or reject expense requests
- **Admins** to manage categories, view analytics, and oversee all expenses

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6, Axios |
| Backend | Node.js, Express.js |
| Database | SQLite (via better-sqlite3) |
| Authentication | JWT (JSON Web Tokens) |
| Validation | express-validator |

## Architecture

```
┌─────────────┐     HTTP/REST      ┌─────────────────┐     SQL      ┌──────────┐
│  React SPA   │ ◄──────────────► │  Express.js API  │ ◄──────────► │  SQLite  │
│  (Port 3000) │                  │   (Port 5000)    │              │   DB     │
└─────────────┘                   └─────────────────┘              └──────────┘
```

## Features

### Core Features
1. **User Authentication & Roles** - JWT-based login/signup with role-based access (employee, manager, admin)
2. **Expense Management** - Full CRUD operations for expenses with multi-currency support
3. **Approval Workflow** - Managers/admins can approve or reject pending expenses
4. **Dashboard & Analytics** - Role-based statistics, category breakdown, monthly trends, top spenders
5. **Category Management** - Admin-controlled expense categories
6. **Search & Filters** - Filter expenses by status, category, and search by title

### Role-Based Access
| Feature | Employee | Manager | Admin |
|---------|----------|---------|-------|
| Submit Expenses | Yes | Yes | Yes |
| View Own Expenses | Yes | Yes | Yes |
| View All Expenses | No | Yes | Yes |
| Approve/Reject | No | Yes | Yes |
| Manage Categories | No | No | Yes |
| View Analytics | Own only | Team | All |

## Project Structure

```
FSAD_Assignment/
├── backend/
│   ├── server.js              # Entry point
│   ├── package.json
│   ├── .env
│   └── src/
│       ├── config/database.js # SQLite setup & schema
│       ├── middleware/
│       │   ├── auth.js        # JWT auth & role middleware
│       │   └── errorHandler.js
│       ├── routes/
│       │   ├── auth.js        # Login/Register APIs
│       │   ├── expenses.js    # Expense CRUD + approve/reject
│       │   ├── categories.js  # Category management
│       │   └── dashboard.js   # Analytics APIs
│       └── seed.js            # Sample data seeder
├── frontend/
│   ├── package.json
│   └── src/
│       ├── App.js             # Router setup
│       ├── App.css            # Global styles
│       ├── context/AuthContext.js  # Auth state management
│       ├── components/
│       │   ├── Navbar.js      # Navigation bar
│       │   └── PrivateRoute.js # Route protection
│       ├── pages/
│       │   ├── Login.js
│       │   ├── Register.js
│       │   ├── Dashboard.js
│       │   ├── ExpenseList.js
│       │   ├── ExpenseForm.js
│       │   └── Categories.js
│       └── services/api.js    # Axios instance
└── documentation/
    ├── API_DOCUMENTATION.md
    ├── AI_USAGE_REPORT.md
    └── ARCHITECTURE.md
```

## Setup & Run

### Prerequisites
- Node.js v16+
- npm v8+

### Backend Setup
```bash
cd backend
npm install
npm run seed    # Seed database with sample data
npm start       # Starts on http://localhost:5000
```

### Frontend Setup
```bash
cd frontend
npm install
npm start       # Starts on http://localhost:3000
```

### Demo Credentials
| Role | Email | Password |
|------|-------|----------|
| Employee | employee@test.com | password123 |
| Manager | manager@test.com | password123 |
| Admin | admin@test.com | password123 |

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/auth/register | Register new user | No |
| POST | /api/auth/login | Login | No |
| GET | /api/auth/me | Get current user | Yes |
| GET | /api/expenses | List expenses (filtered) | Yes |
| POST | /api/expenses | Create expense | Yes |
| GET | /api/expenses/:id | Get expense details | Yes |
| PUT | /api/expenses/:id | Update expense | Yes (owner) |
| DELETE | /api/expenses/:id | Delete expense | Yes (owner/admin) |
| PUT | /api/expenses/:id/approve | Approve expense | Manager/Admin |
| PUT | /api/expenses/:id/reject | Reject expense | Manager/Admin |
| GET | /api/categories | List categories | Yes |
| POST | /api/categories | Create category | Admin |
| GET | /api/dashboard/stats | Get dashboard stats | Yes |

## Database Schema

### Users
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| name | TEXT | Full name |
| email | TEXT | Unique email |
| password | TEXT | Bcrypt hashed |
| role | TEXT | employee/manager/admin |
| created_at | DATETIME | Timestamp |

### Categories
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| name | TEXT | Unique name |
| description | TEXT | Optional |

### Expenses
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| user_id | INTEGER | FK to users |
| category_id | INTEGER | FK to categories |
| title | TEXT | Expense title |
| amount | REAL | Amount |
| currency | TEXT | USD/EUR/GBP/INR/JPY/CAD |
| expense_date | TEXT | Date of expense |
| description | TEXT | Optional details |
| receipt_url | TEXT | Optional receipt link |
| status | TEXT | pending/approved/rejected |
| created_at | DATETIME | Timestamp |
| updated_at | DATETIME | Timestamp |

## Author
BITS Pilani - SE ZG503 FSAD Assignment 2026
