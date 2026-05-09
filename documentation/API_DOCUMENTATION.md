# API Documentation - Smart Expense Tracker

**Base URL:** `http://localhost:5000/api`

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## Auth Endpoints

### POST /auth/register
Register a new user.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "employee"
}
```

**Validation Rules:**
- `name`: Required, 2-100 characters
- `email`: Required, valid email format, unique
- `password`: Required, minimum 6 characters
- `role`: Optional, one of `employee`, `manager`, `admin` (defaults to `employee`)

**Response (201):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "employee"
  }
}
```

**Error (400):**
```json
{
  "message": "Email already registered"
}
```

---

### POST /auth/login
Authenticate and receive a JWT token.

**Request Body:**
```json
{
  "email": "employee@test.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "name": "Alice Employee",
    "email": "employee@test.com",
    "role": "employee"
  }
}
```

**Error (401):**
```json
{
  "message": "Invalid credentials"
}
```

---

### GET /auth/me
Get current authenticated user's profile.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "id": 1,
  "name": "Alice Employee",
  "email": "employee@test.com",
  "role": "employee",
  "created_at": "2026-05-09T..."
}
```

---

## Expense Endpoints

### GET /expenses
List expenses with optional filters. Employees see only their own; managers/admins see all.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| status | string | Filter by status: `pending`, `approved`, `rejected` |
| category | string | Filter by category name |
| start_date | string | Filter expenses from this date (YYYY-MM-DD) |
| end_date | string | Filter expenses up to this date (YYYY-MM-DD) |
| page | number | Page number (default: 1) |
| limit | number | Items per page (default: 50) |

**Response (200):**
```json
{
  "expenses": [
    {
      "id": 1,
      "user_id": 1,
      "title": "Team Lunch",
      "amount": 45.50,
      "currency": "USD",
      "category_id": 1,
      "category_name": "Food & Dining",
      "expense_date": "2026-05-01",
      "description": "Team lunch meeting",
      "receipt_url": null,
      "status": "pending",
      "user_name": "Alice Employee",
      "created_at": "2026-05-09T...",
      "updated_at": "2026-05-09T..."
    }
  ],
  "total": 10,
  "page": 1,
  "limit": 50
}
```

---

### POST /expenses
Create a new expense.

**Request Body:**
```json
{
  "title": "Office Supplies",
  "amount": 125.00,
  "currency": "USD",
  "category_id": 3,
  "expense_date": "2026-05-09",
  "description": "Printer paper and ink cartridges",
  "receipt_url": "https://receipts.example.com/123"
}
```

**Validation Rules:**
- `title`: Required, 2-200 characters
- `amount`: Required, positive number
- `currency`: Required, one of USD/EUR/GBP/INR/JPY/CAD
- `category_id`: Required, integer, must exist
- `expense_date`: Required, valid date (YYYY-MM-DD)
- `description`: Optional, max 1000 characters
- `receipt_url`: Optional, valid URL

**Response (201):**
```json
{
  "id": 11,
  "message": "Expense created successfully"
}
```

---

### GET /expenses/:id
Get a single expense by ID.

**Response (200):** Single expense object (same shape as list item)

---

### PUT /expenses/:id
Update an expense. Only the owner can update, and only if status is `pending`.

**Request Body:** Same as POST (all fields optional)

**Response (200):**
```json
{
  "message": "Expense updated successfully"
}
```

---

### DELETE /expenses/:id
Delete an expense. Owner can delete pending expenses; admins can delete any.

**Response (200):**
```json
{
  "message": "Expense deleted successfully"
}
```

---

### PUT /expenses/:id/approve
Approve a pending expense. **Manager/Admin only.**

**Response (200):**
```json
{
  "message": "Expense approved"
}
```

---

### PUT /expenses/:id/reject
Reject a pending expense. **Manager/Admin only.**

**Response (200):**
```json
{
  "message": "Expense rejected"
}
```

---

## Category Endpoints

### GET /categories
List all categories. Requires authentication.

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Food & Dining",
    "description": "Meals, snacks, and beverages"
  },
  {
    "id": 2,
    "name": "Travel",
    "description": "Flights, hotels, and transportation"
  }
]
```

---

### POST /categories
Create a new category. **Admin only.**

**Request Body:**
```json
{
  "name": "Marketing",
  "description": "Marketing and advertising expenses"
}
```

**Response (201):**
```json
{
  "id": 9,
  "message": "Category created"
}
```

---

## Dashboard Endpoints

### GET /dashboard/stats
Get role-based dashboard statistics.

**Response (200) - Employee:**
```json
{
  "summary": {
    "total_expenses": 5,
    "pending": 2,
    "approved": 2,
    "rejected": 1,
    "total_amount": 450.00
  },
  "by_category": [
    { "category": "Food & Dining", "count": 3, "total": 180.00 }
  ],
  "monthly_trend": [
    { "month": "2026-05", "count": 5, "total": 450.00 }
  ]
}
```

**Additional fields for Manager/Admin:** `top_spenders` array with name, count, total.

---

## Error Responses

All errors follow this format:
```json
{
  "message": "Error description"
}
```

Or for validation errors:
```json
{
  "errors": [
    { "msg": "Title must be between 2 and 200 characters", "param": "title" }
  ]
}
```

**Common HTTP Status Codes:**
| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request / Validation Error |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient role) |
| 404 | Not Found |
| 500 | Internal Server Error |
