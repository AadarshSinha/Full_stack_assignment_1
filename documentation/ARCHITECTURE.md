# Architecture & Design Document

## System Architecture

```
                        ┌─────────────────────────────────────┐
                        │          CLIENT BROWSER             │
                        │                                     │
                        │  ┌─────────────────────────────┐   │
                        │  │     React SPA (Port 3000)    │   │
                        │  │                              │   │
                        │  │  ┌────────┐  ┌───────────┐  │   │
                        │  │  │ Router │  │ AuthCtx   │  │   │
                        │  │  └────┬───┘  └─────┬─────┘  │   │
                        │  │       │            │         │   │
                        │  │  ┌────┴────────────┴─────┐  │   │
                        │  │  │       PAGES            │  │   │
                        │  │  │  Dashboard│ExpenseList │  │   │
                        │  │  │  ExpenseForm│Categories│  │   │
                        │  │  │  Login    │ Register   │  │   │
                        │  │  └────────────┬──────────┘  │   │
                        │  │               │             │   │
                        │  │  ┌────────────┴──────────┐  │   │
                        │  │  │   Axios API Service    │  │   │
                        │  │  │   (JWT Interceptor)    │  │   │
                        │  │  └────────────┬──────────┘  │   │
                        │  └───────────────┼─────────────┘   │
                        └──────────────────┼─────────────────┘
                                           │ HTTP/REST
                                           │ (JSON)
                        ┌──────────────────┼─────────────────┐
                        │  EXPRESS.JS SERVER (Port 5000)      │
                        │                  │                  │
                        │  ┌───────────────┴──────────────┐  │
                        │  │         MIDDLEWARE            │  │
                        │  │  CORS → Auth → Validation     │  │
                        │  └───────────────┬──────────────┘  │
                        │                  │                  │
                        │  ┌───────────────┴──────────────┐  │
                        │  │          ROUTES               │  │
                        │  │  /auth │ /expenses            │  │
                        │  │  /categories │ /dashboard     │  │
                        │  └───────────────┬──────────────┘  │
                        │                  │                  │
                        │  ┌───────────────┴──────────────┐  │
                        │  │     Error Handler             │  │
                        │  └───────────────┬──────────────┘  │
                        └──────────────────┼─────────────────┘
                                           │ SQL
                        ┌──────────────────┼─────────────────┐
                        │  ┌───────────────┴──────────────┐  │
                        │  │         SQLite DB             │  │
                        │  │  ┌───────┐ ┌──────────┐      │  │
                        │  │  │ users │ │categories│      │  │
                        │  │  └───┬───┘ └────┬─────┘      │  │
                        │  │      │          │             │  │
                        │  │  ┌───┴──────────┴─────┐      │  │
                        │  │  │     expenses        │      │  │
                        │  │  └────────────────────┘      │  │
                        │  └──────────────────────────────┘  │
                        └────────────────────────────────────┘
```

## Database Schema (ER Diagram)

```
┌─────────────────┐       ┌──────────────────┐       ┌─────────────────┐
│     USERS       │       │    EXPENSES      │       │   CATEGORIES    │
├─────────────────┤       ├──────────────────┤       ├─────────────────┤
│ id (PK)         │──┐    │ id (PK)          │    ┌──│ id (PK)         │
│ name            │  │    │ user_id (FK)  ───┼────┘  │ name (UNIQUE)   │
│ email (UNIQUE)  │  └───►│ category_id (FK) │       │ description     │
│ password (hash) │       │ title            │       └─────────────────┘
│ role            │       │ amount           │
│ created_at      │       │ currency         │
└─────────────────┘       │ expense_date     │
                          │ description      │
                          │ receipt_url      │
                          │ status           │
                          │ created_at       │
                          │ updated_at       │
                          └──────────────────┘
```

## Component Hierarchy (Frontend)

```
App
├── AuthProvider (Context)
├── Router
│   ├── Navbar
│   ├── Login
│   ├── Register
│   └── PrivateRoute
│       ├── Dashboard
│       ├── ExpenseList
│       ├── ExpenseForm (New/Edit)
│       └── Categories (Admin only)
└── api.js (Axios service with JWT interceptor)
```

## Authentication Flow

```
1. User submits login form
2. POST /api/auth/login → Server validates credentials
3. Server creates JWT token (24h expiry) with { id, role }
4. Token returned to client → Stored in localStorage
5. Axios interceptor attaches token to all subsequent requests
6. Server middleware validates token on protected routes
7. Role-based middleware checks user.role for restricted endpoints
```

## Request-Response Flow

```
Client Request
    │
    ▼
Express Router ─── matches route
    │
    ▼
CORS Middleware ─── allows cross-origin
    │
    ▼
Auth Middleware ─── validates JWT token
    │
    ▼
Role Middleware ─── checks permission (if required)
    │
    ▼
Validation ─── express-validator checks input
    │
    ▼
Route Handler ─── business logic + DB query
    │
    ▼
Response (JSON) ─── or Error Handler
```

## Design Decisions & Assumptions

1. **SQLite over PostgreSQL/MongoDB**: Chosen for zero-config setup and portability. The database file is self-contained, making it easy to demo and evaluate.

2. **JWT over Sessions**: Stateless authentication suits the REST API architecture. Tokens expire after 24 hours.

3. **Role-based access at API level**: Authorization is enforced server-side, not just in the UI. Even if someone bypasses the frontend, the API rejects unauthorized requests.

4. **Single-page application**: React SPA with client-side routing provides a smooth, app-like experience without full page reloads.

5. **Currency support**: Expenses store the currency code. Actual conversion is out of scope but the schema supports multi-currency tracking.

6. **No file upload**: Receipts are stored as URLs (links to externally hosted images/PDFs) to keep the system simple.

7. **Pagination**: The expenses endpoint supports server-side pagination for scalability.

## Security Measures

- Passwords hashed with bcrypt (10 salt rounds)
- JWT tokens with expiry
- Input validation on all endpoints
- SQL parameterized queries (no injection risk)
- CORS configured for frontend origin
- Role-based authorization middleware
