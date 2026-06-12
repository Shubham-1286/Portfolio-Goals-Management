# Backend API Specification

## Base URL
`http://localhost:5000/api`

## Authentication
All protected endpoints require the header:

```
Authorization: Bearer <JWT_TOKEN>
```

## Auth Routes

### POST /api/auth/register
Register a new user.

Request body:
```json
{
  "username": "johndoe",
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "123-456-7890",
  "password": "securepass"
}
```

Response:
```json
{
  "success": true,
  "token": "jwt_token_here",
  "user": {
    "id": "u1",
    "username": "johndoe",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "123-456-7890",
    "joinDate": "2024-03-21"
  }
}
```

### POST /api/auth/login
Authenticate a user.

Request body:
```json
{
  "username": "johndoe",
  "password": "securepass"
}
```

Response:
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "u1",
    "username": "johndoe",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "123-456-7890",
    "joinDate": "2024-03-21"
  }
}
```

### GET /api/auth/me
Return the authenticated user profile.

Response example:
```json
{
  "id": "u1",
  "username": "johndoe",
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "123-456-7890",
  "joinDate": "2024-03-21"
}
```

---

## Portfolio Routes

### GET /api/portfolios
Return all portfolios for the logged-in user.

### POST /api/portfolios
Create a new portfolio.

Request body:
```json
{
  "name": "Growth Fund",
  "description": "High growth portfolio",
  "color": "#059669"
}
```

Response example:
```json
{
  "id": "p2",
  "user_id": "u1",
  "name": "Growth Fund",
  "description": "High growth portfolio",
  "color": "#059669",
  "created_at": "2024-06-10T00:00:00",
  "updated_at": "2024-06-10T00:00:00"
}
```

---

## Asset Routes

### GET /api/assets
Return all asset reference data.

Response example:
```json
[
  {
    "id": "a1",
    "ticker": "AAPL",
    "name": "Apple Inc.",
    "currentPrice": 215.45,
    "sector": "Technology",
    "dayChange": 2.34,
    "dayChangePercent": 1.1,
    "lastUpdated": "2024-06-10T00:00:00"
  }
]
```

---

## Transaction Routes

### GET /api/transactions
Return all transactions for the authenticated user.

Optional query parameters:
- `portfolioId` — filter by portfolio ID

### POST /api/transactions
Create a new transaction.

Request body:
```json
{
  "portfolioId": "p1",
  "assetId": "a1",
  "type": "buy",
  "quantity": 10,
  "price": 215.45,
  "date": "2024-06-10",
  "notes": "Initial position"
}
```

Response example:
```json
{
  "id": "t1",
  "portfolioId": "p1",
  "assetId": "a1",
  "type": "buy",
  "quantity": 10,
  "price": 215.45,
  "costBasis": null,
  "gainLoss": null,
  "date": "2024-06-10",
  "notes": "Initial position"
}
```

---

## Goal Routes

### GET /api/goals
Return all goals for the authenticated user.

Optional query parameter:
- `status` — `active`, `completed`, or `failed`

### POST /api/goals
Create a new goal.

Request body:
```json
{
  "name": "Retirement Fund",
  "targetAmount": 1000000,
  "targetDate": "2045-01-01",
  "description": "Build wealth for retirement",
  "color": "#2563eb",
  "icon": "🎯"
}
```

### GET /api/goals/<goal_id>
Return a single goal owned by the authenticated user.

### PUT /api/goals/<goal_id>
Update goal fields.

Example request body:
```json
{
  "name": "New Retirement Goal",
  "targetAmount": 1200000,
  "status": "active"
}
```

### DELETE /api/goals/<goal_id>
Delete a goal.

### PUT /api/goals/<goal_id>/status
Update goal status.

Request body:
```json
{ "status": "completed" }
```

---

## Allocation Routes

### GET /api/allocations
Return all allocations for the authenticated user.

### POST /api/allocations
Create or update an allocation.

Request body:
```json
{
  "holdingId": "p1_a1",
  "goalId": "g1",
  "percentage": 80
}
```

### PUT /api/allocations/<allocation_id>
Update an existing allocation percentage.

Request body:
```json
{ "percentage": 75 }
```

---

## Analytics Routes

### GET /api/analytics/portfolio-performance
Get portfolio performance metrics.

### GET /api/analytics/top-assets
Get top performing assets by gain percentage.

### GET /api/analytics/sector-allocation
Get allocation by asset sector.

---

## Export & Search Routes

### GET /api/export/transactions-csv
Export transaction data in a JSON payload suitable for CSV conversion.

### GET /api/transactions/advanced-search
Advanced transaction search with filters.

Query parameters:
- `ticker`
- `type` (`buy` or `sell`)
- `minDate`
- `maxDate`

Response example:
```json
{
  "success": true,
  "count": 12,
  "data": [ /* transaction objects */ ]
}
```

---

## Error Responses

Error responses typically look like:
```json
{
  "error": "Resource not found"
}
```

Common status codes:
- `400` — Bad request
- `401` — Unauthorized
- `404` — Not found
- `500` — Server error
