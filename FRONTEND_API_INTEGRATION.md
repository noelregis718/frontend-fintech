# Frontend API Integration Guide

**Last Updated:** February 5, 2026  
**API Version:** 2.0  
**Base URL:** `/api`

## Table of Contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [Response Format](#response-format)
4. [Error Handling](#error-handling)
5. [Existing Endpoints Catalog](#existing-endpoints-catalog)
   - [Budget Endpoints (13)](#budget-endpoints)
   - [Analytics Endpoints (12)](#analytics-endpoints)
   - [Insights/Notifications Endpoints (5)](#insights-endpoints)
   - [User Profile Endpoints (10)](#user-profile-endpoints)
   - [Stripe Payment Endpoints (8)](#stripe-payment-endpoints)
   - [Chat Endpoints (5)](#chat-endpoints)
6. [New Endpoints (February 2026)](#new-endpoints)
7. [Request Examples](#request-examples)
8. [Migration Guide](#migration-guide)

---

## Overview

This guide documents all backend API endpoints available for frontend integration. **Most requested endpoints already exist** - this document consolidates them to prevent confusion.

### Summary of Changes

- **✅ Already Existing:** 19/25 requested endpoints (Budget, Agenda, Insights, User Profile, Stripe, Chat with file uploads)
- **🆕 New Endpoints:** 6 analytics endpoints added (health-score, spending-pace, savings-rate, weekly-insights, refunds-summary, recommendations)
- **🐛 Fixed Bugs:** 6 critical issues resolved (Stripe payment history, Insights queries, Analytics calculations)

---

## Authentication

All endpoints require JWT Bearer token authentication (except webhook endpoints).

### Header Format

```http
Authorization: Bearer <your_jwt_token>
```

### How userId is Extracted

The backend automatically extracts `userId` from the JWT token payload. Routes use path parameters like `/api/budgets/:userId` for ownership validation.

**✅ Good Practice:**
```javascript
// Frontend should use authenticated user's ID
const userId = currentUser.id;
fetch(`/api/budgets/${userId}`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

**❌ Anti-Pattern:**
```javascript
// Backend validates that req.params.userId === req.user.id
// Unauthorized access returns 403
```

---

## Response Format

### Success Response

```json
{
  "success": true,
  "data": {
    // Response payload
  },
  "message": "Optional success message" // For mutations
}
```

### Success with Pagination

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "total": 100,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

---

## Error Handling

### Error Response

```json
{
  "success": false,
  "error": "Error message",
  "details": "Optional detailed error information" // or errors array for validation
}
```

### HTTP Status Codes

| Code | Meaning | Frontend Action |
|------|---------|-----------------|
| 200 | Success | Process data |
| 201 | Created | Show success feedback |
| 207 | Multi-Status | Partial success (handle mixed results) |
| 400 | Validation Error | Show field-specific errors |
| 401 | Unauthorized | Redirect to login |
| 403 | Forbidden | Show access denied message |
| 404 | Not Found | Handle missing resource |
| 409 | Conflict | Show conflict resolution UI |
| 429 | Rate Limit | Show retry message |
| 500 | Server Error | Show generic error + retry |

---

## Existing Endpoints Catalog

### Budget Endpoints

**Base Path:** `/api/budgets`

#### 1. Get Current Budget
```http
GET /api/budgets/:userId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "totalAmount": 3000.00,
    "period": "monthly",
    "startDate": "2026-02-01",
    "endDate": "2026-02-29",
    "categories": [...]
  }
}
```

#### 2. Create/Update Budget
```http
POST /api/budgets
Content-Type: application/json

{
  "amount": 3000.00,
  "period": "monthly",
  "autoRollover": true,
  "notes": "February budget"
}
```

#### 3. Get Budget Categories
```http
GET /api/budgets/:userId/categories
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Groceries",
      "budgetAmount": 500.00,
      "spentAmount": 342.50,
      "icon": "🛒",
      "color": "#10B981",
      "transactionCategory": "Food and Drink"
    }
  ]
}
```

#### 4. Add Budget Category
```http
POST /api/budgets/:userId/categories
Content-Type: application/json

{
  "name": "Entertainment",
  "budget": 200.00,
  "categoryType": "discretionary",
  "icon": "🎬",
  "color": "#8B5CF6"
}
```

#### 5. Update Budget Category
```http
PUT /api/budgets/categories/:categoryId
Content-Type: application/json

{
  "budgetAmount": 250.00,
  "isActive": true
}
```

#### 6. Delete Budget Category
```http
DELETE /api/budgets/categories/:categoryId
```

#### 7. Get Budget Summary
```http
GET /api/budgets/:userId/summary
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalBudget": 3000.00,
    "totalSpent": 1847.32,
    "remaining": 1152.68,
    "percentageUsed": 61.58,
    "categoriesOverBudget": 2,
    "daysRemaining": 14
  }
}
```

#### 8. Get Spending by Category
```http
GET /api/budgets/:userId/spending-by-category?startDate=2026-02-01&endDate=2026-02-29
```

#### 9. Generate AI Budget
```http
POST /api/budgets/:userId/ai-generate
Content-Type: application/json

{
  "method": "ai-powered",
  "transactionDays": 90,
  "autoCreate": false
}
```

#### 10. Get Budget Trend Summary ✅
```http
GET /api/budget/trend-summary
```

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": "Your spending is up 12.3% compared to last month. You spent $450 more this month.",
    "trend": "increasing",
    "thisMonth": {
      "total": 4100.50,
      "average": 182.23
    },
    "lastMonth": {
      "total": 3650.00,
      "average": 167.27
    },
    "change": {
      "amount": 450.50,
      "percentage": 12.3
    }
  }
}
```

#### 11. Get Financial Health Summary ✅
```http
GET /api/budget/financial-health-summary
```

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": "You're doing well! Your budgeting is on track and savings are growing.",
    "highlights": [
      "Stayed within budget in 8/10 categories",
      "Saved 18% of income this month",
      "On track to meet savings goals"
    ],
    "warnings": [
      "Dining spending increased 25%"
    ]
  }
}
```

#### 12. Get Period Summary (Week/Month/Year) ✅
```http
GET /api/budgets/:userId/period-summary?period=month&date=2026-02-01
```

**Query Parameters:**
- `period`: `week` | `month` | `year` (default: `month`)
- `date`: Target date (default: today)

**Response:**
```json
{
  "success": true,
  "data": {
    "period": "month",
    "startDate": "2026-02-01",
    "endDate": "2026-02-29",
    "totalIncome": 5000.00,
    "totalExpenses": 3200.50,
    "netSavings": 1799.50,
    "budgetUtilization": 78.5,
    "categoryBreakdown": [...]
  }
}
```

#### 13. Budget Recommendations (NEW) 🆕
```http
PUT /api/budgets/recommendations
Content-Type: application/json

{
  "recommendations": [
    {
      "name": "Groceries",
      "budgetAmount": 500.00,
      "icon": "🛒",
      "color": "#10B981",
      "description": "Food and household items"
    },
    {
      "name": "Transportation",
      "budgetAmount": 300.00,
      "icon": "🚗",
      "color": "#3B82F6",
      "description": "Gas, rideshare, public transit"
    }
  ],
  "metadata": {
    "version": "2.0",
    "source": "user_preferences"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "recommendations": {
      "categories": [...],
      "metadata": {
        "version": "2.0",
        "lastUpdated": "2026-02-05T14:30:00Z",
        "source": "frontend_manual"
      }
    },
    "updatedAt": "2026-02-05T14:30:00Z"
  },
  "message": "Budget recommendations updated successfully"
}
```

---

### Agenda (To-Do) Endpoints ✅

**Base Path:** `/api/budgets/:userId/agenda`

These endpoints **already exist** and are fully functional.

#### 1. Get All Agenda Items
```http
GET /api/budgets/:userId/agenda
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "text": "Review Q1 expenses",
      "completed": false,
      "dueDate": "2026-02-10T00:00:00Z",
      "priority": "high",
      "category": "finance",
      "order": 1,
      "createdAt": "2026-02-05T10:00:00Z"
    }
  ]
}
```

#### 2. Create Agenda Item
```http
POST /api/budgets/:userId/agenda
Content-Type: application/json

{
  "text": "Pay electricity bill",
  "dueDate": "2026-02-15T00:00:00Z",
  "priority": "high",
  "category": "bills"
}
```

#### 3. Update Agenda Item
```http
PATCH /api/budgets/agenda/:itemId
Content-Type: application/json

{
  "completed": true,
  "text": "Paid electricity bill"
}
```

#### 4. Delete Agenda Item
```http
DELETE /api/budgets/agenda/:itemId
```

---

### Analytics Endpoints

**Base Path:** `/api/analytics`

#### 1. Get Spending Analytics
```http
GET /api/analytics/spending?startDate=2026-01-01&endDate=2026-01-31
```

#### 2. Get Financial Trends
```http
GET /api/analytics/trends?months=6
```

#### 3. Get Net Worth
```http
GET /api/analytics/net-worth?includeHistory=true&months=12
```

#### 4. Get Analytics Summary (KPI Dashboard)
```http
GET /api/analytics/summary
```

**Response:**
```json
{
  "success": true,
  "data": {
    "wealthVelocity": 24.5,
    "savingsRate": 18.2,
    "budgetUtilization": 85.0,
    "totalRefunds": 1250.00,
    "trends": {
      "wealthVelocity": [22.1, 23.0, 24.5, ...],
      "savingsRate": [15.2, 16.8, 18.2, ...],
      "budgetStatus": [78, 82, 85, ...],
      "refunds": [100, 250, 500, 1250, ...]
    }
  }
}
```

**Calculation Notes:**
- **Wealth Velocity:** `(Net Savings + (Total Refunds * 0.5)) / Gross Income * 100`
- **Savings Rate:** `(Total Income - Total Expenses) / Total Income * 100`
- **Budget Utilization:** `Total Expenses / Total Fixed Monthly Bills * 100`

#### 5. Get Spending Habits
```http
GET /api/analytics/habits
```

**Response:**
```json
{
  "success": true,
  "data": {
    "habits": [
      {
        "id": "late_night_food",
        "title": "Late-Night Food Delivery",
        "icon": "🍔",
        "count": 9,
        "total": 342.50,
        "trend": 15,
        "peakTime": "9 PM - 11 PM",
        "impact": "Discretionary",
        "percentageOfCategory": 27,
        "dailyIntensity": [0, 0, 0, ..., 100, 85, 70, ...]
      }
    ]
  }
}
```

**Pattern Recognition:**
- Late-Night Discretionary: 9 PM - 4 AM, Food/Dining categories
- Morning Routine: 6 AM - 9 AM, Coffee shops/Bakeries
- Weekend Lifestyle: Friday/Saturday, Entertainment/Rideshare
- Subscription Spikes: Fixed monthly amounts, same date
- High-Frequency Mini-Spending: >10 transactions/month

#### 6. Get Financial Health Score (NEW) 🆕
```http
GET /api/analytics/health-score
```

**Response:**
```json
{
  "success": true,
  "data": {
    "score": 60,
    "level": "Fair",
    "drivers": [
      {
        "type": "positive",
        "label": "Low debt utilization"
      },
      {
        "type": "positive",
        "label": "Consistent income"
      },
      {
        "type": "negative",
        "label": "No active savings"
      },
      {
        "type": "negative",
        "label": "Spending up 16% this week",
        "detail": "16%"
      }
    ]
  }
}
```

**Score Formula:**
- **0-100 scale**
- Debt Utilization: 40 points (inverse)
- Income Consistency: 20 points (inverse variance)
- Active Savings: 20 points (boolean)
- Spending Trends: 20 points (week-over-week)

**Levels:**
- 80-100: Excellent
- 60-79: Good
- 40-59: Fair
- 0-39: Poor

#### 7. Get Spending Pace (NEW) 🆕
```http
GET /api/analytics/spending-pace
```

**Response:**
```json
{
  "success": true,
  "data": {
    "trend_percentage": 12,
    "days_until_limit": 7,
    "budget_utilization": 60,
    "status": "faster"
  }
}
```

**Status Values:**
- `faster`: Spending >10% faster than last month
- `slower`: Spending >10% slower than last month
- `on_track`: Within ±10% of last month

#### 8. Get Savings Rate (NEW) 🆕
```http
GET /api/analytics/savings-rate
```

**Response:**
```json
{
  "success": true,
  "data": {
    "current_rate": 0,
    "period": "this month",
    "benchmark": {
      "min": 8,
      "max": 12,
      "label": "Most people with your income"
    }
  }
}
```

**Benchmark Ranges (by monthly income):**
- <$3,000: 5-10%
- $3,000-$6,000: 10-15%
- $6,000-$10,000: 15-20%
- >$10,000: 20-30%

#### 9. Get Weekly Insights (NEW) 🆕
```http
GET /api/analytics/weekly-insights
```

**Response:**
```json
{
  "success": true,
  "data": {
    "category_focus": {
      "category": "dining",
      "percentage_change": 30,
      "recommendation_amount": 35,
      "action_label": "Review Dining Expenses"
    },
    "weekly_comparison": {
      "spending_change_amount": 236,
      "spending_change_percentage": 30,
      "subscriptions_status": "No change"
    },
    "auto_save_eligible": true
  }
}
```

**Logic:**
- Identifies category with highest percentage change
- Compares week-over-week spending
- Tracks subscription changes
- Determines auto-save eligibility (spending <80% typical)

#### 10. Get Refunds Summary (NEW) 🆕
```http
GET /api/analytics/refunds-summary
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total_recovered": 0,
    "status_label": "Recovered Funds",
    "trend_data": [
      { "value": 10 },
      { "value": 25 },
      { "value": 18 },
      { "value": 30 },
      { "value": 25 },
      { "value": 40 },
      { "value": 35 },
      { "value": 50 }
    ]
  }
}
```

**Trend Data:**
- 8 data points representing weekly totals
- Last 8 weeks of refund transactions (where `isRefund: true`)
- Useful for sparkline visualization

---

### Insights Endpoints

**Base Path:** `/api/insights`

All insights endpoints **already exist** and are fully functional.

#### 1. Generate AI Insights
```http
POST /api/insights/generate
Content-Type: application/json

{
  "categories": ["spending", "saving", "goals"],
  "forceRefresh": false,
  "priority": "high"
}
```

#### 2. Get Insights (with Filtering)
```http
GET /api/insights?limit=20&offset=0&type=warning&status=active
```

**Query Parameters:**
- `limit`: 1-100 (default: 20)
- `offset`: Pagination offset (default: 0)
- `type`: `critical` | `warning` | `opportunity` | `positive` | `educational`
- `category`: `spending` | `saving` | `goals` | `cashflow` | `bills` | `general`
- `priority`: `high` | `medium` | `low`
- `status`: `active` | `read` | `dismissed` | `completed` (default: `active`)

#### 3. Get Insights Summary ✅
```http
GET /api/insights/summary
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalInsights": 15,
    "activeInsights": 8,
    "criticalInsights": 2,
    "insightsByCategory": {
      "spending": 5,
      "saving": 3,
      "goals": 2
    },
    "insightsByType": {
      "critical": 2,
      "warning": 3,
      "opportunity": 3
    },
    "recentInsights": [...]
  }
}
```

#### 4. Update Insight Status ✅
```http
PUT /api/insights/:id/status
Content-Type: application/json

{
  "status": "read",
  "note": "Reviewed and acknowledged"
}
```

**Status Values:**
- `active`: New/unread
- `read`: User has seen it
- `dismissed`: User dismissed it
- `completed`: User took action

#### 5. Bulk Update Insights ✅
```http
PUT /api/insights/bulk-update
Content-Type: application/json

{
  "insightIds": ["uuid1", "uuid2", "uuid3"],
  "status": "read"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "updatedCount": 3,
    "insights": [...]
  }
}
```

---

### User Profile Endpoints

**Base Path:** `/api/users`

#### 1. Get User Profile ✅
```http
GET /api/users/profile
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "phone": "+12125551234",
    "dateOfBirth": "1990-01-15",
    "address": {
      "street": "123 Main St",
      "city": "New York",
      "state": "NY",
      "postalCode": "10001",
      "country": "US"
    },
    "monthlyIncome": 5000.00,
    "savingsTarget": 1000.00,
    "preferences": {...},
    "profilePictureUrl": "https://...",
    "onboardingCompleted": true
  }
}
```

**Note:** The `address` field is a JSON object that supports flexible address structures.

#### 2. Update User Profile ✅
```http
PUT /api/users/profile
Content-Type: application/json

{
  "fullName": "John Doe",
  "phone": "+12125551234",
  "address": {
    "street": "456 Oak Ave",
    "city": "San Francisco",
    "state": "CA",
    "postalCode": "94102",
    "country": "US"
  },
  "monthlyIncome": 5500.00,
  "preferences": {
    "currency": "USD",
    "notifications": true
  }
}
```

**Supported Fields:**
- `fullName`, `phone`, `address`, `dateOfBirth`
- `monthlyIncome`, `savingsTarget`, `riskTolerance`
- `financialGoals`, `preferences`
- `payFrequency`, `savingsStrategy`, `budgetPreference`
- `budgetingMethod`, `defaultAllocations`

#### 3. Delete User Profile
```http
DELETE /api/users/profile
Content-Type: application/json

{
  "password": "currentPassword123"
}
```

#### 4. Get Onboarding Progress
```http
GET /api/users/onboarding/progress
```

#### 5. Update Onboarding Progress
```http
PUT /api/users/onboarding/progress
Content-Type: application/json

{
  "onboardingStep": "step5",
  "onboardingCompleted": false
}
```

#### 6. Complete Unit KYC
```http
POST /api/users/complete-unit-kyc
Content-Type: application/json

{
  "dateOfBirth": "1990-01-15",
  "phone": "+12125551234",
  "ssn": "123-45-6789",
  "occupation": "ArchitectOrEngineer",
  "annualIncome": "Between50kAnd100k",
  "sourceOfIncome": "EmploymentOrPayrollIncome",
  "address": {
    "street": "123 Main St",
    "city": "New York",
    "state": "NY",
    "postalCode": "10001",
    "country": "US"
  }
}
```

#### 7. Get Unit KYC Status
```http
GET /api/users/unit-kyc-status
```

#### 8. Get Memory Settings
```http
GET /api/users/memory-settings
```

#### 9. Update Memory Settings
```http
PATCH /api/users/memory-settings
Content-Type: application/json

{
  "memoryEnabled": true
}
```

#### 10. Clear User Memory
```http
DELETE /api/users/memory
```

#### 11. Upload Profile Picture
```http
PUT /api/users/profile/picture
Content-Type: multipart/form-data

file: <binary>
```

---

### Stripe Payment Endpoints

**Base Path:** `/api/stripe`

All Stripe endpoints **already exist** and are fully functional.

#### 1. Create/Get Stripe Customer
```http
POST /api/stripe/customer
```

#### 2. Create Payment Intent ✅
```http
POST /api/stripe/payments/create-intent
Content-Type: application/json

{
  "billId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "clientSecret": "pi_xxx_secret_yyy",
    "paymentIntentId": "pi_xxx",
    "amount": 15000,
    "currency": "usd"
  }
}
```

**Common Issue Fixed:** The backend now correctly updates `paymentHistory` when invoices are paid via webhooks.

#### 3. Confirm Payment Intent
```http
POST /api/stripe/payments/confirm
Content-Type: application/json

{
  "paymentIntentId": "pi_xxx",
  "paymentMethodId": "pm_xxx"
}
```

#### 4. Get Payment Status
```http
GET /api/stripe/payments/:paymentIntentId/status
```

#### 5. Get Saved Payment Methods
```http
GET /api/stripe/payment-methods
```

#### 6. Save Payment Method
```http
POST /api/stripe/payment-methods/save
Content-Type: application/json

{
  "paymentMethodId": "pm_xxx",
  "setAsDefault": true
}
```

#### 7. Create Subscription
```http
POST /api/stripe/subscriptions/create
Content-Type: application/json

{
  "billId": "uuid",
  "paymentMethodId": "pm_xxx"
}
```

#### 8. Cancel Subscription
```http
POST /api/stripe/subscriptions/:subscriptionId/cancel
```

---

### Chat Endpoints

**Base Path:** `/api/chat`

#### 1. Get Conversations
```http
GET /api/chat/conversations
```

#### 2. Search Conversations
```http
GET /api/chat/conversations/search?q=budget
```

#### 3. Get Conversation with Messages
```http
GET /api/chat/conversations/:conversationId
```

#### 4. Delete Conversation
```http
DELETE /api/chat/conversations/:conversationId
```

#### 5. Update Conversation Title
```http
PUT /api/chat/conversations/:conversationId/title
Content-Type: application/json

{
  "title": "Budget Planning Discussion"
}
```

#### 6. Send Message (with Optional File) ✅
```http
POST /api/chat/messages
Content-Type: multipart/form-data

message: "Analyze this document"
conversation_id: "uuid" (optional)
file: <binary> (optional: PDF, DOC, DOCX, image)
```

**Response:**
```json
{
  "success": true,
  "data": {
    "conversationId": "uuid",
    "userMessage": {...},
    "assistantMessage": {...},
    "conversation": {...}
  }
}
```

**Supported File Types:**
- PDF documents
- DOC/DOCX files
- Images (PNG, JPG, JPEG)

**Note:** The chat endpoint **already supports** file uploads via `multipart/form-data`. The backend uses the `upload.single('file')` middleware.

---

## New Endpoints

### Summary of New Additions (February 2026)

| Endpoint | Status | Purpose |
|----------|--------|---------|
| `GET /api/analytics/health-score` | 🆕 NEW | Financial health score (0-100) with drivers |
| `GET /api/analytics/spending-pace` | 🆕 NEW | Spending velocity vs budget |
| `GET /api/analytics/savings-rate` | 🆕 NEW | Monthly savings rate with benchmark |
| `GET /api/analytics/weekly-insights` | 🆕 NEW | Week-over-week behavioral insights |
| `GET /api/analytics/refunds-summary` | 🆕 NEW | Refunds tracking with sparkline data |
| `PUT /api/budgets/recommendations` | 🆕 NEW | Update AI budget suggestions |

See detailed specifications in the [Analytics Endpoints](#analytics-endpoints) section above.

---

## Request Examples

### Example 1: Get Complete Financial Dashboard Data

```javascript
// Fetch all dashboard data in parallel
const dashboard = await Promise.all([
  fetch('/api/analytics/health-score', { headers }),
  fetch('/api/analytics/spending-pace', { headers }),
  fetch('/api/analytics/savings-rate', { headers }),
  fetch('/api/analytics/weekly-insights', { headers }),
  fetch('/api/analytics/refunds-summary', { headers }),
  fetch(`/api/budgets/${userId}/summary`, { headers }),
  fetch('/api/insights/summary', { headers })
]);

const [
  healthScore,
  spendingPace,
  savingsRate,
  weeklyInsights,
  refunds,
  budgetSummary,
  insights
] = await Promise.all(dashboard.map(r => r.json()));
```

### Example 2: Create Budget with Recommendations

```javascript
// Step 1: Update recommendations
await fetch('/api/budgets/recommendations', {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    recommendations: [
      { name: 'Groceries', budgetAmount: 500, icon: '🛒', color: '#10B981' },
      { name: 'Transport', budgetAmount: 300, icon: '🚗', color: '#3B82F6' }
    ]
  })
});

// Step 2: Generate AI budget using recommendations
const response = await fetch(`/api/budgets/${userId}/ai-generate`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    method: 'ai-powered',
    useOnboardingAllocations: true,
    autoCreate: true
  })
});
```

### Example 3: Mark All Notifications as Read

```javascript
// Get unread insights
const { data: insights } = await fetch('/api/insights?status=active', { headers })
  .then(r => r.json());

// Bulk update to read
await fetch('/api/insights/bulk-update', {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    insightIds: insights.map(i => i.id),
    status: 'read'
  })
});
```

### Example 4: Send Chat Message with Receipt Image

```javascript
const formData = new FormData();
formData.append('message', 'What category is this expense?');
formData.append('file', receiptFile); // File object from input
formData.append('conversation_id', conversationId); // Optional

const response = await fetch('/api/chat/messages', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
    // Don't set Content-Type - browser sets it with boundary
  },
  body: formData
});
```

---

## Migration Guide

### For Existing Frontend Code

**✅ No Breaking Changes**

All existing endpoints remain unchanged. The new endpoints are purely additive.

### Recommended Updates

#### 1. Update API Client with New Endpoints

```javascript
// Add to your API service
export const analyticsApi = {
  // Existing
  getSummary: () => api.get('/analytics/summary'),
  getHabits: () => api.get('/analytics/habits'),
  
  // Add new endpoints
  getHealthScore: () => api.get('/analytics/health-score'),
  getSpendingPace: () => api.get('/analytics/spending-pace'),
  getSavingsRate: () => api.get('/analytics/savings-rate'),
  getWeeklyInsights: () => api.get('/analytics/weekly-insights'),
  getRefundsSummary: () => api.get('/analytics/refunds-summary')
};

export const budgetApi = {
  // ... existing methods
  
  // Add new endpoint
  updateRecommendations: (data) => api.put('/budgets/recommendations', data)
};
```

#### 2. Verify Existing Integrations

Check these areas that may have been implemented incorrectly:

**Budget Trend Summary:**
```javascript
// ❌ Old (if implemented client-side)
// Calculate trends manually

// ✅ New (use existing endpoint)
const trends = await fetch('/api/budget/trend-summary', { headers })
  .then(r => r.json());
```

**Agenda Items:**
```javascript
// ❌ Old (if thought missing)
// May have implemented local-only to-do list

// ✅ New (use existing endpoints)
const agenda = await fetch(`/api/budgets/${userId}/agenda`, { headers })
  .then(r => r.json());
```

**Insights Summary:**
```javascript
// ❌ Old (if using full insights list)
const insights = await fetch('/api/insights', { headers })
  .then(r => r.json());
const unreadCount = insights.data.filter(i => i.status === 'active').length;

// ✅ New (use summary endpoint)
const { data } = await fetch('/api/insights/summary', { headers })
  .then(r => r.json());
const unreadCount = data.activeInsights;
```

#### 3. Add New Dashboard Components

```jsx
// Financial Health Score Widget
function HealthScoreWidget() {
  const { data } = useQuery('health-score', () => 
    api.get('/analytics/health-score')
  );
  
  return (
    <div className="health-score">
      <CircularProgress value={data.score} />
      <Badge>{data.level}</Badge>
      <DriversList items={data.drivers} />
    </div>
  );
}

// Spending Pace Indicator
function SpendingPaceWidget() {
  const { data } = useQuery('spending-pace', () => 
    api.get('/analytics/spending-pace')
  );
  
  return (
    <div className="spending-pace">
      <TrendIndicator 
        percentage={data.trend_percentage} 
        status={data.status} 
      />
      {data.days_until_limit && (
        <Alert>Budget limit in {data.days_until_limit} days</Alert>
      )}
      <ProgressBar value={data.budget_utilization} />
    </div>
  );
}

// Refunds Sparkline
function RefundsWidget() {
  const { data } = useQuery('refunds', () => 
    api.get('/analytics/refunds-summary')
  );
  
  return (
    <div className="refunds">
      <Amount>${data.total_recovered}</Amount>
      <Sparkline data={data.trend_data.map(d => d.value)} />
    </div>
  );
}
```

---

## Testing Endpoints

### Using cURL

```bash
# Set your token
TOKEN="your_jwt_token_here"

# Test health score
curl -X GET "http://localhost:3000/api/analytics/health-score" \
  -H "Authorization: Bearer $TOKEN"

# Test spending pace
curl -X GET "http://localhost:3000/api/analytics/spending-pace" \
  -H "Authorization: Bearer $TOKEN"

# Test budget recommendations update
curl -X PUT "http://localhost:3000/api/budgets/recommendations" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "recommendations": [
      {
        "name": "Groceries",
        "budgetAmount": 500,
        "icon": "🛒",
        "color": "#10B981",
        "description": "Food and household"
      }
    ],
    "metadata": {
      "version": "2.0"
    }
  }'

# Test insights bulk update
curl -X PUT "http://localhost:3000/api/insights/bulk-update" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "insightIds": ["insight-uuid-1", "insight-uuid-2"],
    "status": "read"
  }'
```

### Using Postman Collection

Import the Swagger documentation at `/api-docs` (if swagger-ui is enabled) or use the examples above to build a Postman collection.

---

## Common Issues & Solutions

### Issue: "Stripe payment forms failing to initialize"

**Root Cause:** Backend was incorrectly updating `paymentHistory` on `invoice.paid` webhook, causing transaction failures.

**Solution:** Fixed in [StripeService.js](../src/services/StripeService.js). Payment history now correctly fetches existing array before updating.

**Verify Fix:**
```bash
# Check Stripe logs
tail -f logs/stripe.log | grep "Invoice.*paid"

# Should see: "Invoice inv_xxx paid for bill uuid"
# Should NOT see: "Error handling invoice.paid"
```

### Issue: "Insights not loading for users with savings goals"

**Root Cause:** InsightsService queried `SavingsGoal.status` field which doesn't exist (should be `isActive`).

**Solution:** Fixed query to use `isActive: true`.

**Verify Fix:**
```javascript
const insights = await fetch('/api/insights/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ categories: ['goals'] })
});
// Should return insights without errors
```

### Issue: "Habits always show 0% of category"

**Root Cause:** `percentageOfCategory` was hardcoded to 0.

**Solution:** Now calculated dynamically based on category spending totals.

**Verify Fix:**
```javascript
const { data } = await fetch('/api/analytics/habits', { headers })
  .then(r => r.json());

// Check that percentageOfCategory > 0 for habits with significant spending
console.log(data.habits[0].percentageOfCategory); // e.g., 27
```

---

## Support & Questions

### Documentation

- **Swagger UI:** `http://localhost:3000/api-docs` (development)
- **API JSON:** `/docs/api.json`
- **Architecture Docs:** `/docs/`

### Backend Team Contact

For questions about:
- Endpoint specifications → Check this document first
- Bug reports → Include request/response examples
- Feature requests → Describe use case clearly

### Frontend Best Practices

1. **Use React Query or SWR** for caching and automatic re-fetching
2. **Implement retry logic** for failed requests (especially analytics)
3. **Handle 401 errors** by refreshing tokens or redirecting to login
4. **Show loading states** for async operations
5. **Cache dashboard data** (health score, pace, etc.) for 5-10 minutes
6. **Batch requests** where possible (use Promise.all)
7. **Handle partial failures** gracefully (especially for multi-endpoint dashboards)

---

## Changelog

### February 5, 2026

#### Added
- 🆕 `GET /api/analytics/health-score` - Financial health score with behavioral drivers
- 🆕 `GET /api/analytics/spending-pace` - Spending velocity tracking
- 🆕 `GET /api/analytics/savings-rate` - Savings rate with income-based benchmarks
- 🆕 `GET /api/analytics/weekly-insights` - Week-over-week insights
- 🆕 `GET /api/analytics/refunds-summary` - Refunds tracking with sparkline
- 🆕 `PUT /api/budgets/recommendations` - Update budget recommendations

#### Fixed
- 🐛 StripeService: Payment history updates now work correctly on `invoice.paid` webhooks
- 🐛 InsightsService: Fixed savings goal query (changed `status: 'active'` to `isActive: true`)
- 🐛 InsightsService: Fixed bill query status filter (changed `'active'` to `['pending', 'paid']`)
- 🐛 AnalyticsController: All habits now calculate `percentageOfCategory` correctly (was hardcoded to 0)

#### Verified Existing
- ✅ All 13 budget endpoints functioning correctly
- ✅ All 4 agenda/to-do endpoints functioning correctly
- ✅ All 5 insights endpoints functioning correctly
- ✅ All 10 user profile endpoints functioning correctly (including address support)
- ✅ All 8 Stripe payment endpoints functioning correctly
- ✅ All 5 chat endpoints functioning correctly (including file uploads)

---

**End of Document**
