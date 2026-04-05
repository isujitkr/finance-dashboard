# Finance Dashboard Backend

A production-ready Node.js + MongoDB backend for a finance dashboard system with full Role-Based Access Control (RBAC), financial record management, and analytics APIs.

---

## 📋 Table of Contents

- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Features](#-features)
- [Setup & Installation](#-setup--installation)
- [Environment Variables](#-environment-variables)
- [Roles & Permissions](#-roles--permissions)
- [API Reference](#-api-reference)
- [Error Handling](#error-handling)
- [Data Models](#-data-models)
- [Trade-offs & Design Decisions](#tradeoffs)

---

## 🛠 Tech Stack

| Layer        | Technology                      |
|--------------|---------------------------------|
| Runtime      | Node.js                         |
| Framework    | Express.js                      |
| Database     | MongoDB                         |  
| Auth         | JWT + HttpOnly Cookies          |
| Validation   | express-validator               |
| Security     | cors, express-rate-limit        |
| Password     | bcryptjs                        |
| Cookies      | cookie-parser                   |

---

## 📁 Project Structure

```
finance-dashboard/
├── src/
│   ├── app.js                    # Entry point, Express setup
│   ├── config/
│   │   ├── db.js                 # MongoDB connection
│   │   └── constants.js          # Roles, permissions, categories
│   ├── models/
│   │   ├── User.js               # User schema + methods
│   │   └── FinancialRecord.js    # Financial record schema
│   ├── middleware/
│   │   ├── authenticate.js       # JWT authentication
│   │   ├── authorize.js          # RBAC authorization
│   ├── controllers/
│   │   ├── authController.js     # Login, register, tokens
│   │   ├── userController.js     # User CRUD
│   │   ├── recordController.js   # Financial records CRUD
│   │   └── dashboardController.js# Analytics endpoints
│   ├── services/
│   │   ├── authService.js        # Auth business logic
│   │   ├── userService.js        # User business logic
│   │   ├── recordService.js      # Record business logic
│   │   └── dashboardService.js   # Aggregation/analytics logic
│   ├── routes/
│   │   ├── index.js              # Root router
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── recordRoutes.js
│   │   └── dashboardRoutes.js
│   ├── validators/
│   │   └── index.js              # All express-validator chains
│   └── utils/
│       ├── apiResponse.js        # Standardized response helpers
│       ├── AppError.js           # Custom operational error class
│       ├── jwt.js                # Token generation & verification
│       ├── queryBuilder.js       # Filter/sort/paginate builder
│       └── seeder.js             # Database seeder
|       └── catchAsync.js         # catchAsync function
├── .env
├── package.json
└── README.md
```

---

## ✨ Features

### 1. User & Role Management
- Register, login, refresh token, logout, change password
- Three roles: **Viewer**, **Analyst**, **Admin**
- Status management: `active`, `inactive`, `suspended`
- Admin: create, update, delete users; assign roles; manage status
- Self-service profile update for non-admin users

### 2. Financial Records Management
- Full CRUD for financial entries
- Fields: amount, type (income/expense), category, date, description, currency, recurring
- Category validation tied to record type (income/expense categories are separate)
- Soft delete with `isDeleted` flag + hard delete for admins

### 3. Dashboard & Analytics APIs
- **Summary**: total income, expenses, net balance, savings rate
- **Category totals**: breakdown by category for income & expense
- **Monthly trends**: income vs expenses per month (last N months or specific year)
- **Weekly trends**: week-by-week breakdown
- **Daily breakdown**: per-day data for a specific year/month
- **Top categories**: ranked by total for income or expense
- **Recent activity**: latest N records
- **Period comparison**: compare two custom date ranges with % change

### 4. Access Control (RBAC)
| Action                      | Viewer | Analyst | Admin |
|-----------------------------|--------|---------|-------|
| View dashboard summary      | ✅     | ✅      | ✅    |
| View recent activity        | ✅     | ✅      | ✅    |
| View financial records      | ✅     | ✅      | ✅    |
| View analytics & trends     | ❌     | ✅      | ✅    |
| View users list             | ❌     | ✅      | ✅    |
| Create/Update/Delete records| ❌     | ❌      | ✅    |
| Assign roles                | ❌     | ❌      | ✅    |

### 5. Security & Validation
- CORS configured
- Rate limiting: 100 req/15min
- Input validation on all endpoints with descriptive error messages
- Passwords hashed with bcrypt (configurable rounds)
- JWT expiry + password-changed-after check
- JWT stored in HttpOnly cookies — not accessible to JavaScript (XSS safe)
- Refresh token cookie scoped to /api/auth path only
- Mongoose-level schema validation as a second layer

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js >= 16
- MongoDB >= 5.0 (local or Atlas)

### Steps

```bash
# 1. Clone and enter directory
cd finance-dashboard

# 2. Install dependencies
npm install

# 3. Create environment file
touch .env
# Edit .env with your values

# 4. Seed the database with sample data
npm run seed

# 5. Start in development mode
npm run dev
```

Server starts at: `http://localhost:5000`

---

## 🔧 Environment Variables

```env
PORT=5000

MONGODB_URI=mongodb://localhost:27017/finance_dashboard

JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your_refresh_secret_key
JWT_REFRESH_EXPIRES_IN=30d

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100

CORS_ORIGIN=http://localhost:5000

```

---

## 👥 Roles & Permissions

### Roles

| Role    | Description                                              |
|---------|----------------------------------------------------------|
| viewer  | Read-only access to records and basic dashboard summary  |
| analyst | All viewer permissions + full analytics and trends       |
| admin   | Full system access including user and record management  |

### Seeded Test Accounts (after `npm run seed`)

| Role    | Email                           | Password      |
|---------|---------------------------------|---------------|
| admin   | admin@zorvyn.com                | Admin@1234    |
| analyst | analyst@zorvyn.com              | Analyst@1234  |
| viewer  | viewer@zorvyn.com               | Viewer@1234   |

---
## 🍪 Cookie-Based Authentication

Tokens are stored in **HttpOnly cookies** set by the server, not returned in the response body. This means JavaScript running in the browser can never read them, which prevents XSS token theft.

### How it works

| Cookie         | Value         | Path        | Max Age |
|----------------|---------------|-------------|---------|
| `accessToken`  | JWT           | `/`         | 7 days  |
| `refreshToken` | Refresh JWT   | `/api/auth` | 30 days |

- On **login** or **register**, the server calls `res.cookie()` to set both cookies automatically.
- On every subsequent request, the browser sends the `accessToken` cookie automatically — no manual header needed.
- The `refreshToken` cookie is path-scoped to `/api/auth` so it is **only ever sent** to auth endpoints, not every API call.
- On **logout**, the server calls `res.clearCookie()` to remove both cookies.
- On **password change**, both cookies are also cleared to force re-login.
---
## 📡 API Reference

All API responses follow this structure:

```json
{
  "success": true | false,
  "message": "Human-readable message",
  "data": { ... } | null,
  "pagination": { ... }   // only on paginated responses
}
```

**Base URL**: `http://localhost:5000/api`

---

### 🔐 Auth Endpoints

#### POST `/auth/register`
Register a new user. Defaults to `viewer` role unless called by an admin.

**Body:**
```json
{
  "firstName": "Sujit",
  "lastName": "Kumar",
  "email": "sujit@example.com",
  "password": "Secure@123",
  "role": "analyst"     // optional, admin only
}
```

**Response `201`:**
```json
{
  "success": true,
  "message": "Account created successfully. Welcome!",
  "data": {
    "user": { "_id": "...", "email": "john@example.com", "role": "viewer" }
  }
}
```

---

#### POST `/auth/login`
Login with email and password.

**Body:**
```json
{
  "email": "admin@zorvyn.com",
  "password": "Admin@1234"
}
```

**Response `200`:**
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "user": { "_id": "...", "role": "admin", "lastLogin": "..." },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

---

#### POST `/auth/refresh-token`
Get a new access token using a refresh token.

**Body:** `{ "refreshToken": "eyJ..." }`

---

#### GET `/auth/me` 🔒
Get current user profile + their permissions list.

**Response `200`:**
```json
{
  "data": {
    "user": { ... },
    "permissions": ["read:records", "read:dashboard", ...]
  }
}
```

---

#### POST `/auth/change-password` 🔒
Change own password.

**Body:** `{ "currentPassword": "...", "newPassword": "NewPass@123" }`

---

#### POST `/auth/logout` 🔒
Logout (invalidates session on client side; stateless JWT).

---

### 👤 User Endpoints

All require authentication. Admin-only endpoints are marked 🛡️.

#### GET `/users` 🛡️ Admin
Get all users with optional filtering.

**Query Params:**
| Param  | Type   | Description              |
|--------|--------|--------------------------|
| page   | number | Page number (default: 1) |
| limit  | number | Per page (default: 20)   |
| role   | string | Filter by role           |
| status | string | Filter by status         |
| search | string | Search name/email        |

**Response `200`** (paginated)

---

#### GET `/users/stats` 🛡️ Admin
Get user count statistics broken down by role and status.

---

#### GET `/users/:id` 🔒
Get user by ID. Admins can get any user; others can only get their own.

---

#### POST `/users` 🛡️ Admin
Create a new user.

**Body:**
```json
{
  "firstName": "Test",
  "lastName": "User",
  "email": "test@example.com",
  "password": "Test@1234",
  "role": "analyst",
  "status": "active"
}
```

---

#### PATCH `/users/:id` 🔒
Update user. Admins can update any field; others can only update their own `firstName`, `lastName`, `email`.

---

#### DELETE `/users/:id` 🛡️ Admin
Permanently delete a user. Cannot delete yourself or the last admin.

---

#### PATCH `/users/:id/status` 🛡️ Admin
Update user status.

**Body:** `{ "status": "inactive" }` → `active | inactive | suspended`

---

#### PATCH `/users/:id/role` 🛡️ Admin
Assign a new role to a user.

**Body:** `{ "role": "analyst" }` → `viewer | analyst | admin`

---

### 💳 Financial Record Endpoints

#### GET `/records/meta/categories` (public)
Get all valid categories grouped by type.

```json
{
  "data": {
    "INCOME": ["salary", "freelance", "investment", ...],
    "EXPENSE": ["food", "transport", "housing", ...]
  }
}
```

---

#### GET `/records` 🔒 Viewer+
Get records with filtering, sorting, and pagination.

**Query Params:**
| Param      | Type   | Description                        |
|------------|--------|------------------------------------|
| type       | string | `income` or `expense`              |
| category   | string | Category name or comma-separated   |
| startDate  | date   | ISO date (e.g., `2024-01-01`)      |
| endDate    | date   | ISO date                           |
| minAmount  | number | Minimum amount filter              |
| maxAmount  | number | Maximum amount filter              |
| month      | string | Format: `YYYY-MM`                  |
| search     | string | Search in description and notes    |
| currency   | string | Currency code (e.g., `USD`)        |
| page       | number | Default: 1                         |
| limit      | number | Default: 20, max: 100              |
| sortBy     | string | `date`, `amount`, `category`, etc. |
| sortOrder  | string | `asc` or `desc` (default: `desc`)  |

---

#### GET `/records/:id` 🔒 Viewer+
Get a single record by ID.

---

#### POST `/records` 🛡️ Admin
Create a financial record.

**Body:**
```json
{
  "amount": 5000.00,
  "type": "income",
  "category": "salary",
  "date": "2024-06-01",
  "description": "Monthly salary",
  "currency": "USD",
  "isRecurring": true,
  "recurringFrequency": "monthly"
}
```

**Income categories:** `salary`, `freelance`, `investment`, `rental`, `business`, `gift`, `other_income`

**Expense categories:** `food`, `transport`, `housing`, `utilities`, `healthcare`, `entertainment`, `education`, `shopping`, `insurance`, `taxes`, `other_expense`

---

#### PATCH `/records/:id` 🛡️ Admin
Update a financial record. Only admin or the creator can update.

---

#### DELETE `/records/:id` 🛡️ Admin
Soft delete a record (sets `isDeleted: true`). Only admin or creator.

---

#### DELETE `/records/:id/permanent` 🛡️ Admin
Permanently delete a record from the database.

---

### 📊 Dashboard Endpoints

#### GET `/dashboard/summary` 🔒 Viewer+
Returns overall financial summary.

**Query Params:** `startDate`, `endDate`, `type`, `category`, `currency` (all optional)

**Response:**
```json
{
  "data": {
    "totalIncome": 45000.00,
    "totalExpenses": 28500.00,
    "netBalance": 16500.00,
    "incomeCount": 12,
    "expenseCount": 87,
    "totalTransactions": 99,
    "avgIncomeAmount": 3750.00,
    "avgExpenseAmount": 327.59,
    "savingsRate": 36.67
  }
}
```

---

#### GET `/dashboard/activity` 🔒 Viewer+
Recent financial activity.

**Query Params:** `limit` (default: 10, max: 50)

---

#### GET `/dashboard/categories` 🔒 Analyst+
Category-wise totals for income and expense.

**Query Params:** `startDate`, `endDate`, `type`

**Response:**
```json
{
  "data": {
    "income": [
      { "category": "salary", "total": 36000, "count": 6, "avgAmount": 6000 }
    ],
    "expense": [
      { "category": "housing", "total": 12000, "count": 6, "avgAmount": 2000 }
    ]
  }
}
```

---

#### GET `/dashboard/trends/monthly` 🔒 Analyst+
Monthly income vs expense trends.

**Query Params:**
- `year` — specific year (e.g., `2024`); omit for last N months
- `months` — number of past months (default: 12)

**Response:**
```json
{
  "data": [
    {
      "year": 2024,
      "month": 1,
      "monthLabel": "January 2024",
      "income": 6000,
      "expenses": 3200,
      "netBalance": 2800,
      "incomeCount": 2,
      "expenseCount": 18
    }
  ]
}
```

---

#### GET `/dashboard/trends/weekly` 🔒 Analyst+
Weekly income vs expense trends.

**Query Params:** `startDate`, `endDate`

---

#### GET `/dashboard/daily/:year/:month` 🔒 Analyst+
Day-by-day breakdown for a specific month.

**Example:** `GET /dashboard/daily/2024/6`

---

#### GET `/dashboard/top-categories` 🔒 Analyst+
Top N categories by total amount.

**Query Params:**
- `type` — `income` or `expense` (default: `expense`)
- `limit` — number of results (default: 5, max: 20)
- `startDate`, `endDate`

---

#### GET `/dashboard/compare` 🔒 Analyst+
Compare two custom date periods.

**Query Params:**
- `period1Start`, `period1End`
- `period2Start`, `period2End`

**Example:** `/dashboard/compare?period1Start=2024-01-01&period1End=2024-06-30&period2Start=2023-01-01&period2End=2023-06-30`

**Response:**
```json
{
  "data": {
    "period1": { "start": "2024-01-01", "end": "2024-06-30", "income": 30000, "expenses": 14000, "netBalance": 16000 },
    "period2": { "start": "2023-01-01", "end": "2023-06-30", "income": 25000, "expenses": 13000, "netBalance": 12000 },
    "changes": {
      "income": 20.0,
      "expenses": 7.69,
      "netBalance": 33.33,
      "transactions": 15.0
    }
  }
}
```

---

## ⚠️ Error Handling <a name="error-handling"></a>

All errors return a consistent structure:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "errors": [
    { "field": "email", "message": "Please provide a valid email address", "value": "bad-email" }
  ]
}
```

## 🗄 Data Models

### User
```
_id, firstName, lastName, email, password (hashed),
role (viewer|analyst|admin), status (active|inactive|suspended),
passwordChangedAt, createdBy, createdAt, updatedAt
```

### FinancialRecord
```
_id, amount, type (income|expense), category, date,
description, currency, isRecurring,
recurringFrequency (daily|weekly|monthly|yearly),
createdBy (ref: User), updatedBy (ref: User),
isDeleted, deletedAt, deletedBy, createdAt, updatedAt
```
## ⚖️ Trade-offs & Design Decisions <a name="tradeoffs"></a>

Every architectural decision in this project involved a trade-off. This document summarizes what was chosen, what was sacrificed, and why.

---

### 1. Security & Authentication
* **HttpOnly Cookies (vs. LocalStorage):** 
    * **Decision:** Tokens stored in `HttpOnly` cookies.
    * **Why:** Eliminates XSS-based token theft. 
    * **Trade-off:** Requires complex CORS/SameSite configuration and more server-side boilerplate.
* **Stateless JWT (vs. Sessions):** 
    * **Decision:** Stateless authentication using signed tokens.
    * **Why:** Allows horizontal scaling without a shared session store.
    * **Trade-off:** Account suspensions aren't "instant" until expiry (mitigated by status checks on every request).

### 2. Data Management & Integrity
* **Soft Delete (vs. Hard Delete):** 
    * **Decision:** Flag records as `isDeleted` rather than removing them.
    * **Why:** Financial data requires an audit trail and recovery options.
    * **Trade-off:** Increased storage and the need for global query filters.
* **Aggregation Pipelines:** 
    * **Decision:** Logic lives in `dashboardService.js` using MongoDB pipelines.
    * **Why:** Avoids the complexity of a separate analytics service while data volume is manageable.

### 3. Access Control & Patterns
* **RBAC (vs. ABAC):** 
    * **Decision:** Flat Role-Based Access Control (Viewer → Analyst → Admin).
    * **Why:** Transparent, auditable, and fits the current requirement perfectly.
* **Global Find Hooks:** 
    * **Decision:** Mongoose middleware filters out "deleted" records by default.
    * **Benefit:** Prevents developers from accidentally exposing deleted data.

---

### Summary Matrix

| Feature | Choice | Primary Driver |
| :--- | :--- | :--- |
| **Token Storage** | `HttpOnly` Cookies | XSS Prevention |
| **Auth Model** | Stateless JWT | Scalability |
| **Deletion** | Soft Delete | Audit Compliance |
| **Access Control** | RBAC | Simplicity |
