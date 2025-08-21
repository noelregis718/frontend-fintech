# Frontend Restructuring Guide for Backend Integration

## Overview

This guide outlines the necessary changes to convert the current mock-based React frontend into a production-ready application that integrates with the Ankfin backend API. The restructuring focuses on scalability, maintainability, and seamless API integration.

---

## Table of Contents

1. [Current State Analysis](#current-state-analysis)
2. [New Directory Structure](#new-directory-structure)
3. [API Integration Layer](#api-integration-layer)
4. [State Management](#state-management)
5. [Authentication System](#authentication-system)
6. [Component Updates](#component-updates)
7. [Error Handling](#error-handling)
8. [Performance Optimizations](#performance-optimizations)
9. [Testing Strategy](#testing-strategy)
10. [Migration Plan](#migration-plan)

---

## Current State Analysis

### What Needs to Change

#### **Current Mock System**
```javascript
// Current: src/entities/index.js
export class User extends MockEntity {
  static async me() {
    await new Promise(resolve => setTimeout(resolve, 300));
    return hardcodedUserData;
  }
}
```

#### **Target Real API Integration** 
```javascript
// New: src/services/api/userService.js
export class UserService {
  static async getProfile() {
    return apiClient.get('/api/users/profile');
  }
}
```

### Frontend Components Requiring Updates

| Component/Page | Current Data Source | New API Integration | Priority |
|---------------|-------------------|-------------------|----------|
| **Dashboard** | Mock entities (User, Transaction, etc.) | Multiple API endpoints | High |
| **Transactions** | `Transaction.list()` | `GET /api/transactions` | High |
| **Goals** | `SavingsGoal.list()` | `GET /api/savings-goals` | High |
| **Bills** | `Bill.list()` | `GET /api/bills` | High |
| **Chat** | `ChatMessage.list()`, `InvokeLLM` | WebSocket + REST API | Medium |
| **Receipts** | Local OCR processing | `POST /api/receipts/upload` | Medium |
| **CashFlow** | Mock forecast data | `GET /api/cash-flow/forecast` | High |
| **Marketplace** | Mock products | `GET /api/products` | Low |

---

## New Directory Structure

### Recommended Production Structure

```
src/
├── components/
│   ├── common/           # Reusable UI components
│   │   ├── LoadingSpinner.js
│   │   ├── ErrorBoundary.js
│   │   ├── ConfirmDialog.js
│   │   └── DataTable.js
│   ├── forms/            # Form components with validation
│   │   ├── LoginForm.js
│   │   ├── TransactionForm.js
│   │   ├── GoalForm.js
│   │   └── BillForm.js
│   ├── dashboard/        # Dashboard-specific components (keep existing)
│   └── ui/               # shadcn/ui components (keep existing)
├── pages/               # Page components (keep existing structure)
├── services/
│   ├── api/             # API service layer
│   │   ├── apiClient.js       # Axios configuration
│   │   ├── authService.js     # Authentication APIs
│   │   ├── userService.js     # User management APIs
│   │   ├── transactionService.js
│   │   ├── goalService.js
│   │   ├── billService.js
│   │   ├── receiptService.js
│   │   ├── chatService.js
│   │   ├── plaidService.js
│   │   └── index.js           # Service exports
│   ├── auth/            # Authentication logic
│   │   ├── AuthContext.js     # React Context
│   │   ├── AuthProvider.js    # Context Provider
│   │   ├── useAuth.js         # Custom hook
│   │   └── ProtectedRoute.js  # Route protection
│   ├── storage/         # Local storage utilities
│   │   ├── tokenStorage.js    # JWT token management
│   │   └── cacheStorage.js    # API response caching
│   └── validation/      # Form validation schemas
│       ├── userSchema.js
│       ├── transactionSchema.js
│       └── goalSchema.js
├── hooks/               # Custom React hooks
│   ├── useApi.js              # Generic API hook
│   ├── useTransactions.js     # Transaction-specific logic
│   ├── useGoals.js            # Goals-specific logic
│   ├── useBills.js            # Bills-specific logic
│   ├── useWebSocket.js        # WebSocket connection
│   ├── useLocalStorage.js     # Local storage hook
│   ├── useDebounce.js         # Debounced search
│   └── usePagination.js       # Pagination logic
├── store/               # State management (Redux Toolkit or Zustand)
│   ├── slices/          # Redux slices or Zustand stores
│   │   ├── authSlice.js
│   │   ├── userSlice.js
│   │   ├── transactionSlice.js
│   │   ├── goalSlice.js
│   │   └── uiSlice.js
│   ├── middleware/      # Redux middleware
│   │   ├── apiMiddleware.js
│   │   └── errorMiddleware.js
│   └── index.js         # Store configuration
├── utils/
│   ├── api/             # API utilities
│   │   ├── errorHandler.js    # Centralized error handling
│   │   ├── responseHandler.js # Response formatting
│   │   └── retryLogic.js      # API retry logic
│   ├── formatting/      # Data formatting utilities
│   │   ├── currency.js        # Currency formatting
│   │   ├── date.js            # Date formatting
│   │   └── numbers.js         # Number formatting
│   ├── constants/       # Application constants
│   │   ├── api.js             # API endpoints
│   │   ├── routes.js          # Route constants
│   │   ├── categories.js      # Transaction categories
│   │   └── errors.js          # Error messages
│   └── helpers/         # Utility functions
│       ├── analytics.js       # Analytics tracking
│       ├── notifications.js   # Toast notifications
│       └── storage.js         # Storage utilities
├── types/               # TypeScript definitions (if using TS)
│   ├── api.ts
│   ├── user.ts
│   ├── transaction.ts
│   └── common.ts
└── config/              # Configuration files
    ├── api.js                 # API configuration
    ├── environment.js         # Environment variables
    └── constants.js           # App-wide constants
```

---

## API Integration Layer

### 1. API Client Setup

Create a centralized HTTP client with interceptors:

```javascript
// src/services/api/apiClient.js
import axios from 'axios';
import { getToken, removeToken } from '../storage/tokenStorage';
import { toast } from 'react-hot-toast';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for auth tokens
apiClient.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const { status, data } = error.response || {};
    
    switch (status) {
      case 401:
        removeToken();
        window.location.href = '/login';
        break;
      case 403:
        toast.error('You do not have permission to perform this action');
        break;
      case 429:
        toast.error('Too many requests. Please try again later');
        break;
      case 500:
        toast.error('Server error. Please try again later');
        break;
      default:
        toast.error(data?.message || 'An error occurred');
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;
```

### 2. API Response Formats

All API endpoints follow consistent response formats matching the backend specifications:

#### Authentication API Contract

**POST /api/auth/register** - User Registration:
```json
{
  "full_name": "John Smith",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "phone": "+1234567890",
  "date_of_birth": "1990-05-15",
  "marketing_consent": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "full_name": "John Smith",
      "email": "john@example.com",
      "avatar_url": "https://api.dicebear.com/7.x/avataaars/svg?seed=john",
      "phone": "+1234567890",
      "date_of_birth": "1990-05-15",
      "subscription_tier": "free",
      "is_email_verified": false,
      "created_at": "2023-12-01T10:00:00Z"
    },
    "tokens": {
      "access_token": "jwt_token_here",
      "refresh_token": "refresh_token_here",
      "expires_in": 3600,
      "token_type": "Bearer"
    }
  }
}
```

**POST /api/auth/login** - User Login:
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "full_name": "John Smith",
      "email": "john@example.com",
      "avatar_url": "https://api.dicebear.com/7.x/avataaars/svg?seed=john",
      "phone": "+1234567890",
      "subscription_tier": "free",
      "last_login": "2024-01-15T14:30:00Z",
      "created_at": "2023-12-01T10:00:00Z"
    },
    "tokens": {
      "access_token": "jwt_token_here",
      "refresh_token": "refresh_token_here",
      "expires_in": 3600,
      "token_type": "Bearer"
    }
  }
}
```

**GET /api/users/profile** - User Profile Response:
```json
{
  "success": true,
  "data": {
    "id": "user_123",
    "full_name": "John Smith", 
    "email": "john@example.com",
    "avatar_url": "https://api.dicebear.com/7.x/avataaars/svg?seed=john",
    "phone": "+1234567890",
    "date_of_birth": "1990-05-15",
    "subscription_tier": "free",
    "financial_profile": {
      "monthly_income": 5000,
      "primary_bank": "Chase",
      "risk_tolerance": "moderate"
    },
    "preferences": {
      "currency": "USD",
      "notifications_enabled": true,
      "data_sharing_consent": true
    },
    "created_at": "2023-12-01T10:00:00Z",
    "updated_at": "2024-01-15T14:30:00Z"
  }
}
```

**PUT /api/users/profile** - Update Profile Request:
```json
{
  "full_name": "John Smith Updated",
  "phone": "+1234567890",
  "date_of_birth": "1990-05-15",
  "avatar_url": "https://api.dicebear.com/7.x/avataaars/svg?seed=john",
  "financial_profile": {
    "monthly_income": 5500,
    "primary_bank": "Chase",
    "risk_tolerance": "moderate"
  },
  "preferences": {
    "currency": "USD",
    "notifications_enabled": true
  }
}
```

#### Transaction API Contract

**GET /api/transactions** - List Transactions:
```
Query Parameters:
- page: 1 (default)
- limit: 20 (default, max 100)
- category: food, transportation, etc.
- type: income, expense, transfer
- start_date: 2024-01-01 (YYYY-MM-DD format)
- end_date: 2024-01-31
- search: "starbucks" (merchant/description search)
- is_recurring: true/false
- tax_deductible: true/false
- merchant: "Starbucks"
- account: checking, savings, credit
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "txn_456",
      "amount": -45.67,
      "merchant": "Starbucks Coffee",
      "description": "Coffee and pastry",
      "category": "food",
      "subcategory": "coffee_shops",
      "date": "2024-01-15",
      "account": "checking",
      "type": "expense",
      "is_recurring": false,
      "tax_deductible": false,
      "tags": ["coffee", "breakfast"],
      "plaid_transaction_id": "plaid_txn_123",
      "receipt_id": null,
      "created_at": "2024-01-15T08:30:00Z",
      "updated_at": "2024-01-15T08:30:00Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 15,
    "total_items": 289,
    "items_per_page": 20,
    "has_next": true,
    "has_previous": false
  }
}
```

**POST /api/transactions** - Create Transaction Request:
```json
{
  "amount": -45.67,
  "merchant": "Local Coffee Shop",
  "description": "Morning coffee",
  "category": "food",
  "subcategory": "coffee_shops",
  "date": "2024-01-15",
  "account": "checking",
  "type": "expense",
  "is_recurring": false,
  "tax_deductible": false,
  "tags": ["coffee", "manual_entry"],
  "notes": "Cash payment"
}
```

**PUT /api/transactions/{id}** - Update Transaction Request:
```json
{
  "category": "entertainment",
  "subcategory": "movies",
  "tax_deductible": false,
  "tags": ["date_night", "weekend"],
  "notes": "Updated category"
}
```

#### Savings Goals API Contract

**GET /api/savings-goals** - Goals List Response:
```json
{
  "success": true,
  "data": [
    {
      "id": "goal_789",
      "title": "Emergency Fund",
      "description": "Save for unexpected expenses",
      "target_amount": 10000,
      "current_amount": 2750,
      "target_date": "2024-12-31",
      "category": "emergency",
      "priority": "high",
      "monthly_contribution": 500,
      "is_active": true,
      "is_locked": false,
      "progress_percentage": 27.5,
      "projected_completion": "2024-11-15",
      "milestones": [
        {
          "amount": 2500,
          "achieved": true,
          "achieved_date": "2024-01-10"
        }
      ],
      "created_at": "2023-12-01T10:00:00Z",
      "updated_at": "2024-01-15T14:30:00Z"
    }
  ]
}
```

**POST /api/savings-goals** - Create Goal Request:
```json
{
  "title": "Vacation Fund",
  "description": "Save for summer vacation to Europe",
  "target_amount": 5000,
  "target_date": "2024-07-01",
  "category": "travel",
  "priority": "medium",
  "monthly_contribution": 400,
  "auto_contribute": true,
  "linked_account": "savings"
}
```

**POST /api/savings-goals/{id}/contribute** - Contribution Request:
```json
{
  "amount": 250,
  "source_account": "checking",
  "contribution_type": "manual",
  "notes": "Extra contribution from bonus"
}
```

#### Bills API Contract

**GET /api/bills** - Bills List Response:
```json
{
  "success": true,
  "data": [
    {
      "id": "bill_101",
      "name": "Electric Bill",
      "description": "Monthly electricity",
      "amount": 125.50,
      "due_date": "2024-02-01",
      "category": "utilities",
      "subcategory": "electricity",
      "is_recurring": true,
      "is_variable": true,
      "autopay_enabled": false,
      "reminder_days": 3,
      "ai_detected": true,
      "confidence_score": 0.87,
      "vendor": {
        "name": "City Electric Company",
        "logo_url": "https://logos.com/city-electric.png",
        "website": "cityelectric.com"
      },
      "payment_history": [
        {
          "date": "2024-01-01",
          "amount": 118.75,
          "status": "paid"
        }
      ],
      "suggested_optimizations": ["Enable autopay", "Switch to budget billing"],
      "next_due_date": "2024-02-01",
      "created_at": "2024-01-01T12:00:00Z",
      "updated_at": "2024-01-15T14:30:00Z"
    }
  ]
}
```

**POST /api/bills** - Create Bill Request:
```json
{
  "name": "Internet Service",
  "description": "Monthly internet bill",
  "amount": 79.99,
  "due_date": "2024-02-15",
  "category": "utilities",
  "subcategory": "internet",
  "is_recurring": true,
  "is_variable": false,
  "autopay_enabled": true,
  "reminder_days": 3,
  "vendor_name": "Comcast"
}
```

**POST /api/bills/ai-detect** - AI Bill Detection Response:
```json
{
  "success": true,
  "data": {
    "detected_bills": [
      {
        "merchant": "Netflix",
        "amount": 15.99,
        "frequency": "monthly",
        "confidence_score": 0.95,
        "suggested_category": "entertainment",
        "last_payment_date": "2024-01-15",
        "suggested_due_date": "2024-02-15"
      }
    ],
    "total_detected": 5,
    "processing_time": "2.3s"
  }
}
```

**POST /api/bills/{id}/pay** - Pay a Bill:

```json
{
  "amount": 79.99,
  "payment_method": "bank_transfer",
  "pay_date": "2024-02-14",
  "account_id": "plaid_account_123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "payment_id": "pay_123",
    "status": "paid",
    "paid_at": "2024-02-14T09:30:00Z",
    "confirmation_number": "CNF-567890"
  }
}
```

**PUT /api/bills/{id}/autopay** - Toggle Autopay:

```json
{
  "autopay_enabled": true,
  "payment_account_id": "plaid_account_123",
  "day_of_month": 15
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "bill_101",
    "autopay_enabled": true,
    "payment_account_id": "plaid_account_123",
    "updated_at": "2024-01-20T10:00:00Z"
  }
}
```

#### Cash Flow API Contract

**GET /api/cash-flow/forecast** - Cash Flow Forecast:
```
Query Parameters:
- period: daily, weekly, monthly (default: monthly)
- months_ahead: 3 (default, max 12)
- scenario: base, optimistic, pessimistic
- include_goals: true/false
```

**Response:**
```json
{
  "success": true,
  "data": {
    "current_balance": 5240.30,
    "forecast_period": "monthly",
    "scenarios": {
      "base": {
        "projected_balances": [
          {
            "date": "2024-02-01",
            "balance": 4890.45,
            "income": 3500.00,
            "expenses": 2850.85,
            "savings_contributions": 500.00,
            "confidence": 0.87
          }
        ],
        "summary": {
          "total_income": 21000,
          "total_expenses": 17105,
          "net_change": 3895,
          "runway_months": 15
        }
      }
    },
    "insights": [
      "Your cash flow looks healthy for the next 6 months",
      "Consider increasing emergency fund contributions"
    ],
    "risk_factors": [
      {
        "type": "large_expense",
        "description": "Car insurance due in March",
        "amount": 800,
        "impact": "medium"
      }
    ]
  }
}
```

**POST /api/cash-flow/scenarios** - Create Custom Scenario Request:
```json
{
  "name": "Home Purchase Scenario",
  "description": "Impact of buying a house next year",
  "timeline_months": 12,
  "one_time_expenses": [
    {
      "name": "Down Payment",
      "amount": 50000,
      "date": "2024-08-01"
    }
  ],
  "recurring_changes": [
    {
      "name": "Mortgage Payment",
      "amount": 2200,
      "start_date": "2024-08-01",
      "frequency": "monthly"
    }
  ]
}
```

#### Receipt API Contract

**POST /api/receipts/upload** - Upload Receipt Request:
```json
{
  "image": "base64_encoded_image_data_here...",
  "metadata": {
    "filename": "receipt_grocery_2024_01_15.jpg",
    "upload_source": "mobile_app",
    "location": {
      "latitude": 40.7128,
      "longitude": -74.0060
    },
    "timestamp": "2024-01-15T14:30:00Z"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "receipt_456",
    "status": "processed",
    "extracted_data": {
      "merchant": "Target Store #1234",
      "total_amount": 47.85,
      "tax_amount": 3.25,
      "date": "2024-01-15",
      "category": "shopping",
      "line_items": [
        {
          "description": "Household Items",
          "amount": 44.60,
          "quantity": 1,
          "tax_deductible": false
        }
      ],
      "payment_method": "Credit Card *1234"
    },
    "confidence_score": 0.92,
    "suggested_transaction": {
      "merchant": "Target",
      "amount": 47.85,
      "category": "shopping",
      "subcategory": "household",
      "tax_deductible": false,
      "tags": ["receipt_upload", "household"]
    },
    "image_url": "https://storage.ankfin.com/receipts/user_123/receipt_456.jpg",
    "created_at": "2024-01-15T14:30:00Z"
  }
}
```

**GET /api/receipts** - List Receipts Response:
```json
{
  "success": true,
  "data": [
    {
      "id": "receipt_456",
      "merchant": "Target Store #1234",
      "amount": 47.85,
      "date": "2024-01-15",
      "category": "shopping",
      "image_url": "https://storage.ankfin.com/receipts/user_123/receipt_456.jpg",
      "status": "processed",
      "confidence_score": 0.92,
      "linked_transaction_id": "txn_789",
      "created_at": "2024-01-15T14:30:00Z"
    }
  ]
}
```

**POST /api/receipts/{id}/create-transaction** - Create From Receipt:

```json
{
  "category": "shopping",
  "subcategory": "household",
  "account": "checking",
  "tax_deductible": false,
  "notes": "Created from receipt"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "transaction": {
      "id": "txn_999",
      "amount": 47.85,
      "description": "Target Store #1234",
      "category": "shopping",
      "subcategory": "household",
      "date": "2024-01-15",
      "receipt_id": "receipt_456",
      "created_at": "2024-01-15T14:35:00Z"
    }
  }
}
```

#### Chat API Contract

**GET /api/chat/conversations** - List Conversations:
```json
{
  "success": true,
  "data": [
    {
      "id": "conv_123",
      "title": "January Spending Analysis",
      "last_message": "You spent $385 on dining out last month...",
      "last_message_at": "2024-01-15T14:30:00Z",
      "message_count": 12,
      "created_at": "2024-01-10T09:15:00Z"
    }
  ]
}
```

**POST /api/chat/messages** - Send Message Request:
```json
{
  "message": "How much did I spend on dining out last month?",
  "conversation_id": "conv_123",
  "context": {
    "current_page": "transactions",
    "selected_category": "food"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message_id": "msg_456",
    "response": "Based on your January spending, you spent $385 on dining out, which is 23% over your usual $315 average. Your highest expense was $67 at Olive Garden on the 15th. Would you like me to set up a dining budget alert for February?",
    "insights": [
      {
        "type": "budget_variance",
        "category": "dining",
        "variance_amount": 70.00,
        "variance_percentage": 23,
        "recommendation": "Consider setting a monthly dining budget of $350"
      }
    ],
    "suggested_actions": [
      {
        "action": "create_budget_alert",
        "description": "Set dining budget alert for $350/month",
        "endpoint": "/api/budgets",
        "params": {
          "category": "dining",
          "limit": 350,
          "alert_threshold": 0.8
        }
      }
    ],
    "conversation_id": "conv_123",
    "created_at": "2024-01-15T14:30:00Z"
  }
}
```

**GET /api/chat/insights** - Insights:

```
Query Parameters:
- period: last_7_days, last_30_days, ytd, custom
- focus: overspending, budgets, subscriptions, cash_flow
```

```json
{
  "success": true,
  "data": [
    {
      "type": "overspending",
      "title": "Dining spending up 23% vs. average",
      "detail": "Consider a $350 budget",
      "severity": "medium",
      "actions": [
        {
          "type": "create_budget",
          "category": "dining",
          "limit": 350
        }
      ]
    }
  ]
}
```

#### Financial Products API Contract

**GET /api/products** - List Products:
```
Query Parameters:
- category: credit_cards, loans, savings, investment
- user_eligible: true/false
- min_rating: 4.0
- sort: rating, apr, features
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "prod_123",
      "name": "Chase Sapphire Preferred",
      "provider": "Chase",
      "category": "credit_cards",
      "subcategory": "travel_rewards",
      "description": "Premium travel rewards credit card",
      "key_features": [
        "2x points on travel and dining",
        "60,000 point signup bonus",
        "No foreign transaction fees"
      ],
      "eligibility": {
        "min_credit_score": 670,
        "min_income": 0,
        "user_eligible": true,
        "eligibility_score": 0.85
      },
      "terms": {
        "apr": "15.99% - 22.99%",
        "annual_fee": 95,
        "signup_bonus": "60,000 points",
        "rewards_rate": "2x on travel/dining, 1x on other"
      },
      "ratings": {
        "overall": 4.3,
        "rewards": 4.5,
        "fees": 3.8,
        "customer_service": 4.2
      },
      "pros": [
        "Excellent travel benefits",
        "High signup bonus",
        "Good customer service"
      ],
      "cons": [
        "Annual fee required",
        "High APR for balance transfers"
      ],
      "user_match_score": 0.87,
      "affiliate_url": "https://partner.chase.com/apply?ref=ankfin",
      "created_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

**GET /api/products/{id}** - Product Detail:

```json
{
  "success": true,
  "data": {
    "id": "prod_123",
    "name": "Chase Sapphire Preferred",
    "provider": {
      "name": "Chase Bank",
      "logo": "https://logos.com/chase.png",
      "rating": 4.5
    },
    "category": "credit_cards",
    "subcategory": "travel_rewards",
    "description": "Premium travel rewards credit card with excellent benefits",
    "detailed_terms": "Standard purchase APR: 15.99%-22.99% Variable. Annual fee: $95.",
    "key_benefits": [
      "2x points on travel and dining",
      "60,000 point signup bonus after $4,000 spend",
      "No foreign transaction fees",
      "Primary car rental insurance"
    ],
    "eligibility": {
      "min_credit_score": 670,
      "min_income": 0,
      "user_eligible": true,
      "eligibility_score": 0.85
    },
    "terms": {
      "apr": "15.99% - 22.99%",
      "annual_fee": 95,
      "signup_bonus": "60,000 points",
      "rewards_rate": "2x on travel/dining, 1x on other purchases"
    },
    "ratings": {
      "overall": 4.3,
      "rewards": 4.5,
      "fees": 3.8,
      "customer_service": 4.2
    },
    "affiliate_url": "https://partner.chase.com/apply?ref=ankfin"
  }
}
```

**POST /api/products/{id}/apply-interest** - Interest Projection Request:

```json
{
  "amount": 10000,
  "term_months": 12,
  "payment_frequency": "monthly"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "product_id": "prod_123",
    "principal_amount": 10000,
    "term_months": 12,
    "apy": 0.0425,
    "projected_interest": 425.00,
    "maturity_amount": 10425.00,
    "monthly_payment": 868.75,
    "assumptions": {
      "compounding": "monthly",
      "payment_frequency": "monthly"
    }
  }
}
```

#### Analytics API Contract

**GET /api/analytics/spending** - Spending Analytics:
```
Query Parameters:
- period: weekly, monthly, yearly
- start_date: 2024-01-01
- end_date: 2024-01-31
- group_by: category, merchant, day, month
- compare_previous: true/false
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total_spending": 2847.50,
    "spending_by_category": [
      {
        "category": "food",
        "amount": 485.75,
        "percentage": 17.1,
        "change_from_previous": 15.2,
        "trend": "increasing"
      }
    ],
    "spending_by_merchant": [
      {
        "merchant": "Starbucks",
        "amount": 127.50,
        "transaction_count": 15,
        "average_amount": 8.50
      }
    ],
    "daily_spending": [
      {
        "date": "2024-01-15",
        "amount": 95.25,
        "transaction_count": 3
      }
    ],
    "insights": [
      "Your food spending increased by 15% this month",
      "You visited Starbucks 15 times - consider making coffee at home"
    ]
  }
}
```

#### Plaid Integration API Contract

**POST /api/plaid/create-link-token** - Create Link Token:
```json
{
  "products": ["transactions", "auth"],
  "country_codes": ["US"],
  "webhook_url": "https://api.ankfin.com/api/plaid/webhook"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "link_token": "link-sandbox-12345678-1234-1234-1234-123456789012",
    "expiration": "2024-01-15T15:30:00Z",
    "request_id": "req_12345"
  }
}
```

**POST /api/plaid/exchange-public-token** - Exchange Public Token:
```json
{
  "public_token": "public-sandbox-12345678-1234-1234-1234-123456789012",
  "institution_id": "ins_109508",
  "account_ids": ["account1", "account2"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "item_id": "item_12345",
    "access_token": "access-sandbox-encrypted-token",
    "accounts": [
      {
        "account_id": "account1",
        "name": "Plaid Checking",
        "mask": "0000",
        "type": "depository",
        "subtype": "checking",
        "balance": {
          "available": 1000.50,
          "current": 1100.75,
          "iso_currency_code": "USD"
        }
      }
    ],
    "institution": {
      "name": "Chase",
      "institution_id": "ins_109508"
    }
  }
}
```

**GET /api/plaid/accounts** - Get Linked Accounts:
```json
{
  "success": true,
  "data": [
    {
      "account_id": "account1",
      "name": "Chase Checking",
      "mask": "0000",
      "type": "depository",
      "subtype": "checking",
      "balance": {
        "available": 1000.50,
        "current": 1100.75,
        "iso_currency_code": "USD"
      },
      "institution": {
        "name": "Chase",
        "institution_id": "ins_109508"
      },
      "is_active": true,
      "last_sync": "2024-01-15T14:30:00Z"
    }
  ]
}
```

**POST /api/plaid/sync-transactions** - Sync Transactions:
```json
{
  "item_id": "item_12345",
  "cursor": "cursor_string_for_incremental_sync"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "added": [
      {
        "transaction_id": "plaid_txn_123",
        "account_id": "account1",
        "amount": 45.67,
        "merchant_name": "Starbucks",
        "name": "STARBUCKS STORE #12345",
        "date": "2024-01-15",
        "category": ["Food and Drink", "Restaurants", "Coffee Shop"],
        "pending": false
      }
    ],
    "modified": [],
    "removed": [],
    "cursor": "new_cursor_string",
    "has_next": false
  }
}
```

**DELETE /api/plaid/accounts/{item_id}** - Unlink Account:
```json
{
  "success": true,
  "data": {
    "message": "Account successfully unlinked",
    "item_id": "item_12345"
  }
}
```

#### Standard Error Responses

All API endpoints return consistent error formats:

**400 Bad Request:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field": "email",
      "reason": "Invalid email format"
    }
  }
}
```

**401 Unauthorized:**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or expired token"
  }
}
```

**403 Forbidden:**
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_PERMISSIONS",
    "message": "Premium feature requires subscription upgrade"
  }
}
```

**404 Not Found:**
```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Transaction not found"
  }
}
```

**429 Rate Limited:**
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Try again in 60 seconds.",
    "retry_after": 60
  }
}
```

**500 Internal Server Error:**
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "An unexpected error occurred. Please try again later."
  }
}
```

### 3. Service Layer Implementation

Replace mock entities with real API services:

```javascript
// src/services/api/transactionService.js
import apiClient from './apiClient';

export class TransactionService {
  // Replace Transaction.list() calls
  static async getTransactions(params = {}) {
    const queryString = new URLSearchParams({
      page: params.page || 1,
      limit: params.limit || 20,
      category: params.category || '',
      type: params.type || '',
      start_date: params.start_date || '',
      end_date: params.end_date || '',
      search: params.search || '',
    }).toString();

    return apiClient.get(`/transactions?${queryString}`);
  }

  // Replace manual transaction creation  
  static async createTransaction(transactionData) {
    // Ensure data matches backend snake_case format
    const formattedData = {
      amount: transactionData.amount,
      merchant: transactionData.merchant,
      description: transactionData.description,
      category: transactionData.category,
      date: transactionData.date,
      account: transactionData.account,
      type: transactionData.type,
      is_recurring: transactionData.is_recurring || false,
      tax_deductible: transactionData.tax_deductible || false,
      tags: transactionData.tags || []
    };
    
    return apiClient.post('/transactions', formattedData);
  }

  // Replace transaction updates
  static async updateTransaction(id, updates) {
    return apiClient.put(`/transactions/${id}`, updates);
  }

  // Replace transaction categorization
  static async categorizeTransaction(id, category) {
    return apiClient.put(`/transactions/${id}/categorize`, { category });
  }

  // New functionality - bulk operations
  static async bulkCategorize(transactionIds, category) {
    return apiClient.post('/transactions/bulk-categorize', {
      transactionIds,
      category,
    });
  }

  // New functionality - analytics
  static async getAnalytics(period = 'monthly') {
    return apiClient.get(`/transactions/analytics?period=${period}`);
  }
}
```

```javascript
// src/services/api/userService.js
import apiClient from './apiClient';

export class UserService {
  // Replace User.me() calls
  static async getProfile() {
    return apiClient.get('/users/profile');
  }

  // Replace user updates with snake_case format
  static async updateProfile(profileData) {
    const formattedData = {
      full_name: profileData.full_name,
      email: profileData.email,
      phone: profileData.phone,
      date_of_birth: profileData.date_of_birth,
      avatar_url: profileData.avatar_url
    };
    
    return apiClient.put('/users/profile', formattedData);
  }

  // New functionality - preferences
  static async getPreferences() {
    return apiClient.get('/users/preferences');
  }

  static async updatePreferences(preferences) {
    return apiClient.put('/users/preferences', preferences);
  }

  // New functionality - subscription management
  static async getSubscription() {
    return apiClient.get('/users/subscription');
  }
}
```

```javascript
// src/services/api/savingsGoalService.js
import apiClient from './apiClient';

export class SavingsGoalService {
  // Replace SavingsGoal.list() calls
  static async getGoals() {
    return apiClient.get('/savings-goals');
  }

  // Create new savings goal with snake_case format
  static async createGoal(goalData) {
    const formattedData = {
      title: goalData.title,
      description: goalData.description,
      target_amount: goalData.target_amount,
      target_date: goalData.target_date,
      category: goalData.category,
      priority: goalData.priority,
      monthly_contribution: goalData.monthly_contribution
    };
    
    return apiClient.post('/savings-goals', formattedData);
  }

  // Update existing goal
  static async updateGoal(id, updates) {
    return apiClient.put(`/savings-goals/${id}`, updates);
  }

  // Make contribution to goal
  static async contribute(id, amount) {
    return apiClient.post(`/savings-goals/${id}/contribute`, { amount });
  }
}
```

```javascript
// src/services/api/billService.js
import apiClient from './apiClient';

export class BillService {
  // Replace Bill.list() calls
  static async getBills() {
    return apiClient.get('/bills');
  }

  // Create new bill with snake_case format
  static async createBill(billData) {
    const formattedData = {
      name: billData.name,
      description: billData.description,
      amount: billData.amount,
      due_date: billData.due_date,
      category: billData.category,
      is_recurring: billData.is_recurring || false,
      is_variable: billData.is_variable || false,
      autopay_enabled: billData.autopay_enabled || false,
      reminder_days: billData.reminder_days || 3
    };
    
    return apiClient.post('/bills', formattedData);
  }

  // AI-powered bill detection
  static async detectBills() {
    return apiClient.post('/bills/ai-detect');
  }

  // Update bill
  static async updateBill(id, updates) {
    return apiClient.put(`/bills/${id}`, updates);
  }
}
```

### 3. Custom API Hooks

Create reusable hooks for common API patterns:

```javascript
// src/hooks/useApi.js
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';

export function useApi(serviceMethod, dependencies = [], options = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const {
    immediate = true,
    onSuccess = () => {},
    onError = () => {},
    showErrorToast = true,
  } = options;

  const execute = useCallback(async (...args) => {
    try {
      setLoading(true);
      setError(null);
      const result = await serviceMethod(...args);
      setData(result.data);
      onSuccess(result);
      return result;
    } catch (err) {
      setError(err);
      if (showErrorToast) {
        toast.error(err.response?.data?.message || 'An error occurred');
      }
      onError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [serviceMethod, onSuccess, onError, showErrorToast]);

  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, dependencies);

  return {
    data,
    loading,
    error,
    execute,
    refetch: execute,
  };
}
```

```javascript
// src/hooks/useTransactions.js
import { useApi } from './useApi';
import { TransactionService } from '../services/api/transactionService';
import { useState, useCallback } from 'react';

export function useTransactions(initialParams = {}) {
  const [params, setParams] = useState({
    page: 1,
    limit: 20,
    ...initialParams,
  });

  const {
    data: transactions,
    loading,
    error,
    execute: fetchTransactions,
  } = useApi(
    () => TransactionService.getTransactions(params),
    [params],
    { immediate: true }
  );

  const updateFilters = useCallback((newFilters) => {
    setParams(prev => ({
      ...prev,
      ...newFilters,
      page: 1, // Reset to first page when filtering
    }));
  }, []);

  const loadMore = useCallback(() => {
    setParams(prev => ({
      ...prev,
      page: prev.page + 1,
    }));
  }, []);

  const createTransaction = useCallback(async (transactionData) => {
    try {
      const result = await TransactionService.createTransaction(transactionData);
      // Refresh the transaction list
      fetchTransactions();
      return result;
    } catch (error) {
      throw error;
    }
  }, [fetchTransactions]);

  return {
    transactions: transactions?.data || [],
    pagination: transactions?.pagination || {},
    loading,
    error,
    params,
    updateFilters,
    loadMore,
    createTransaction,
    refetch: fetchTransactions,
  };
}
```

---

## State Management

### Redux Toolkit Implementation

```javascript
// src/store/slices/authSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { AuthService } from '../services/api/authService';
import { setToken, removeToken } from '../services/storage/tokenStorage';

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await AuthService.login(credentials);
      setToken(response.data.tokens.access_token);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Login failed');
    }
  }
);

export const fetchUserProfile = createAsyncThunk(
  'auth/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await UserService.getProfile();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch profile');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: null,
    isAuthenticated: false,
    loading: false,
    error: null,
  },
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      removeToken();
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.tokens.access_token;
        state.isAuthenticated = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;
```

---

## Authentication System

### 1. Auth Context and Provider

```javascript
// src/services/auth/AuthContext.js
import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { getToken } from '../storage/tokenStorage';
import { UserService } from '../api/userService';

const AuthContext = createContext();

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN_START':
      return { ...state, loading: true, error: null };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        loading: false,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
      };
    case 'LOGIN_FAILURE':
      return { ...state, loading: false, error: action.payload };
    case 'LOGOUT':
      return { ...state, user: null, token: null, isAuthenticated: false };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    default:
      return state;
  }
};

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    token: getToken(),
    isAuthenticated: false,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const initializeAuth = async () => {
      const token = getToken();
      if (token) {
        try {
          const response = await UserService.getProfile();
          dispatch({
            type: 'LOGIN_SUCCESS',
            payload: { user: response.data, token },
          });
        } catch (error) {
          dispatch({ type: 'LOGOUT' });
        }
      } else {
        dispatch({ type: 'LOGOUT' });
      }
    };

    initializeAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, dispatch }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
```

### 2. Protected Route Component

```javascript
// src/services/auth/ProtectedRoute.js
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function ProtectedRoute({ children, requiredSubscription = null }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredSubscription && user?.subscriptionTier !== requiredSubscription) {
    return <Navigate to="/upgrade" replace />;
  }

  return children;
}
```

---

## Component Updates

### 1. Dashboard Page Migration

```javascript
// src/Pages/Dashboard.js - Updated version
import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDashboardData } from '../store/slices/dashboardSlice';
import { useTransactions } from '../hooks/useTransactions';
import { useGoals } from '../hooks/useGoals';
import { useBills } from '../hooks/useBills';
import { useCashFlow } from '../hooks/useCashFlow';

// Import existing components
import HeroSection from '../components/dashboard/HeroSection';
import AIInsights from '../components/dashboard/AIInsights';
import CashFlowPreview from '../components/dashboard/CashFlowPreview';
import SmartAutomations from '../components/dashboard/SmartAutomations';
import SmartNudges from '../components/dashboard/SmartNudges';
import ErrorBoundary from '../components/common/ErrorBoundary';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function Dashboard() {
  const { user } = useSelector(state => state.auth);
  const dispatch = useDispatch();

  // Replace mock entity calls with custom hooks
  const { 
    transactions, 
    loading: transactionsLoading 
  } = useTransactions({ limit: 10 });

  const { 
    goals, 
    loading: goalsLoading 
  } = useGoals({ isActive: true, limit: 5 });

  const { 
    bills, 
    loading: billsLoading 
  } = useBills({ status: 'upcoming', limit: 5 });

  const { 
    forecast, 
    loading: forecastLoading 
  } = useCashFlow({ period: 'monthly' });

  const isLoading = transactionsLoading || goalsLoading || billsLoading || forecastLoading;

  if (isLoading) {
    return <LoadingSpinner message="Loading your financial dashboard..." />;
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen p-4 space-y-4 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-4">
          <HeroSection user={user} forecast={forecast} />
          
          <div className="space-y-4">
            <div className="grid lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2">
                <AIInsights forecast={forecast} transactions={transactions} />
              </div>
              <div className="lg:col-span-1">
                <SmartNudges goals={goals} bills={bills} />
              </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <CashFlowPreview forecast={forecast} />
              </div>
              <div className="lg:col-span-1">
                <SmartAutomations />
              </div>
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
```

### 2. Transactions Page Migration

```javascript
// src/Pages/Transactions.js - Updated version
import React, { useState } from 'react';
import { useTransactions } from '../hooks/useTransactions';
import { TransactionService } from '../services/api/transactionService';

// Import existing UI components
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import TransactionForm from '../components/forms/TransactionForm';
import DataTable from '../components/common/DataTable';

export default function TransactionsPage() {
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const {
    transactions,
    pagination,
    loading,
    error,
    updateFilters,
    loadMore,
    createTransaction,
    refetch,
  } = useTransactions();

  // Handle search with debounce
  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      updateFilters({ search: searchTerm });
    }, 500);

    return () => clearTimeout(delayedSearch);
  }, [searchTerm, updateFilters]);

  const handleCategoryFilter = (category) => {
    setSelectedCategory(category);
    updateFilters({ category });
  };

  const handleTransactionCreate = async (transactionData) => {
    try {
      await createTransaction(transactionData);
      setShowForm(false);
      toast.success('Transaction created successfully!');
    } catch (error) {
      toast.error('Failed to create transaction');
    }
  };

  const handleBulkCategorize = async (transactionIds, category) => {
    try {
      await TransactionService.bulkCategorize(transactionIds, category);
      refetch();
      toast.success(`${transactionIds.length} transactions categorized`);
    } catch (error) {
      toast.error('Failed to categorize transactions');
    }
  };

  const columns = [
    {
      key: 'date',
      header: 'Date',
      render: (transaction) => format(new Date(transaction.date), 'MMM d, yyyy'),
    },
    {
      key: 'description',
      header: 'Description',
      render: (transaction) => (
        <div className="flex items-center gap-3">
          {transaction.merchant?.logo && (
            <img 
              src={transaction.merchant.logo} 
              alt={transaction.merchant.name}
              className="w-6 h-6 rounded"
            />
          )}
          <span className="font-medium">{transaction.description}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (transaction) => (
        <Badge variant="secondary" className="capitalize">
          {transaction.category}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (transaction) => (
        <span className={`font-semibold ${
          transaction.type === 'income' ? 'text-green-600' : 'text-gray-800'
        }`}>
          {transaction.type === 'income' ? '+' : '-'}
          ${Math.abs(transaction.amount).toFixed(2)}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
            <p className="text-gray-600 mt-1">
              Track your financial activity across all accounts.
            </p>
          </div>
          <Button onClick={() => setShowForm(true)}>
            Add Transaction
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-4 items-center">
              <Input
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
              <CategoryFilter 
                selected={selectedCategory}
                onSelect={handleCategoryFilter}
              />
            </div>
          </CardContent>
        </Card>

        {/* Transactions Table */}
        <DataTable
          data={transactions}
          columns={columns}
          loading={loading}
          error={error}
          pagination={pagination}
          onLoadMore={loadMore}
          selectable
          onBulkAction={handleBulkCategorize}
        />

        {/* Transaction Form Modal */}
        {showForm && (
          <TransactionForm
            onSubmit={handleTransactionCreate}
            onCancel={() => setShowForm(false)}
          />
        )}
      </div>
    </div>
  );
}
```

---

## Error Handling

### 1. Global Error Handler

```javascript
// src/utils/api/errorHandler.js
import { toast } from 'react-hot-toast';

export class ApiError extends Error {
  constructor(message, status, code, details = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const handleApiError = (error, context = '') => {
  console.error(`API Error ${context}:`, error);

  if (error.response) {
    const { status, data } = error.response;
    const message = data?.message || getDefaultErrorMessage(status);
    
    // Don't show toast for authentication errors (handled by interceptor)
    if (status !== 401) {
      toast.error(message);
    }

    return new ApiError(message, status, data?.code, data?.details);
  }

  if (error.request) {
    const message = 'Network error. Please check your connection.';
    toast.error(message);
    return new ApiError(message, 0, 'NETWORK_ERROR');
  }

  const message = error.message || 'An unexpected error occurred';
  toast.error(message);
  return new ApiError(message, 0, 'UNKNOWN_ERROR');
};

const getDefaultErrorMessage = (status) => {
  switch (status) {
    case 400: return 'Invalid request. Please check your input.';
    case 403: return 'You do not have permission to perform this action.';
    case 404: return 'The requested resource was not found.';
    case 429: return 'Too many requests. Please try again later.';
    case 500: return 'Server error. Please try again later.';
    default: return 'An error occurred. Please try again.';
  }
};
```

### 2. Error Boundary Component

```javascript
// src/components/common/ErrorBoundary.js
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      error: error,
      errorInfo: errorInfo,
    });

    // Log error to monitoring service
    if (process.env.NODE_ENV === 'production') {
      // Send to error monitoring service (Sentry, etc.)
      console.error('Error caught by boundary:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="w-5 h-5" />
                Something went wrong
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-600">
                We're sorry, but something unexpected happened. Our team has been notified.
              </p>
              
              {process.env.NODE_ENV === 'development' && (
                <details className="bg-gray-50 p-3 rounded text-sm">
                  <summary className="cursor-pointer font-medium">
                    Error Details
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap text-xs">
                    {this.state.error && this.state.error.toString()}
                    <br />
                    {this.state.errorInfo.componentStack}
                  </pre>
                </details>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={() => window.location.reload()}
                  className="flex-1"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reload Page
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.history.back()}
                  className="flex-1"
                >
                  Go Back
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
```

---

## Performance Optimizations

### 1. API Response Caching

```javascript
// src/services/storage/cacheStorage.js
const CACHE_DURATION = {
  SHORT: 5 * 60 * 1000,     // 5 minutes
  MEDIUM: 30 * 60 * 1000,   // 30 minutes
  LONG: 2 * 60 * 60 * 1000, // 2 hours
};

class CacheStorage {
  constructor() {
    this.cache = new Map();
  }

  set(key, data, duration = CACHE_DURATION.MEDIUM) {
    const expiryTime = Date.now() + duration;
    this.cache.set(key, {
      data,
      expiry: expiryTime,
    });
  }

  get(key) {
    const cached = this.cache.get(key);
    
    if (!cached) {
      return null;
    }

    if (Date.now() > cached.expiry) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  clear(keyPrefix = '') {
    if (keyPrefix) {
      for (const key of this.cache.keys()) {
        if (key.startsWith(keyPrefix)) {
          this.cache.delete(key);
        }
      }
    } else {
      this.cache.clear();
    }
  }

  // Cache API responses
  cacheApiResponse(endpoint, params, data, duration) {
    const cacheKey = `${endpoint}_${JSON.stringify(params)}`;
    this.set(cacheKey, data, duration);
  }

  getCachedApiResponse(endpoint, params) {
    const cacheKey = `${endpoint}_${JSON.stringify(params)}`;
    return this.get(cacheKey);
  }
}

export const cacheStorage = new CacheStorage();
```

### 2. Optimized API Hook with Caching

```javascript
// src/hooks/useApiWithCache.js
import { useState, useEffect, useCallback } from 'react';
import { cacheStorage, CACHE_DURATION } from '../services/storage/cacheStorage';

export function useApiWithCache(
  serviceMethod,
  dependencies = [],
  options = {}
) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const {
    cacheKey,
    cacheDuration = CACHE_DURATION.MEDIUM,
    immediate = true,
    onSuccess = () => {},
    onError = () => {},
  } = options;

  const execute = useCallback(async (...args) => {
    // Check cache first
    if (cacheKey) {
      const cached = cacheStorage.get(cacheKey);
      if (cached) {
        setData(cached);
        setLoading(false);
        return cached;
      }
    }

    try {
      setLoading(true);
      setError(null);
      const result = await serviceMethod(...args);
      
      // Cache the result
      if (cacheKey && result.data) {
        cacheStorage.set(cacheKey, result.data, cacheDuration);
      }
      
      setData(result.data);
      onSuccess(result);
      return result;
    } catch (err) {
      setError(err);
      onError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [serviceMethod, cacheKey, cacheDuration, onSuccess, onError]);

  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, dependencies);

  return {
    data,
    loading,
    error,
    execute,
    refetch: execute,
  };
}
```

---

## Migration Plan

### Phase 1: Foundation Setup (Week 1)
1. **Install Dependencies**
   ```bash
   npm install axios react-hot-toast @reduxjs/toolkit react-redux
   npm install -D @types/node # if using TypeScript
   ```

2. **Create New Directory Structure**
   - Set up the new folder structure
   - Move existing components to appropriate locations
   - Create placeholder service files

3. **Setup API Client**
   - Configure axios with interceptors
   - Implement token storage utilities
   - Create base service classes

### Phase 2: Authentication (Week 2)
1. **Implement Auth System**
   - Create AuthContext and AuthProvider
   - Build login/register forms
   - Implement protected routes
   - Add logout functionality

2. **Update App.js**
   - Wrap app with AuthProvider
   - Add global error handling
   - Setup toast notifications

### Phase 3: Core Features (Week 3-4)
1. **Migrate Dashboard**
   - Replace mock data with API calls
   - Update dashboard components to handle real data
   - Implement error states and loading states

2. **Migrate Transactions**
   - Implement transaction service and hooks
   - Update Transactions page
   - Add filtering and search functionality

3. **Migrate Goals and Bills**
   - Implement respective services
   - Update Goals and Bills pages
   - Add create/update/delete functionality

### Phase 4: Advanced Features (Week 5-6)
1. **Implement Chat System**
   - Setup WebSocket connection
   - Migrate Chat page
   - Implement real-time messaging

2. **Migrate Receipt Processing**
   - Implement file upload
   - Connect to OCR API
   - Update Receipts page

3. **Setup Cash Flow**
   - Implement forecasting API calls
   - Update CashFlow page
   - Add scenario analysis

### Phase 5: Testing & Optimization (Week 7)
1. **Add Error Handling**
   - Implement comprehensive error boundaries
   - Add retry logic for failed requests
   - Setup error monitoring

2. **Performance Optimization**
   - Add response caching
   - Implement lazy loading
   - Optimize re-renders

3. **Testing**
   - Write unit tests for services
   - Add integration tests for key flows
   - Test error scenarios

### Testing Checklist
- [ ] Authentication flow works correctly
- [ ] All pages load data from APIs
- [ ] Error handling works for network failures
- [ ] Loading states are shown appropriately
- [ ] Forms submit data correctly
- [ ] Real-time features work (if applicable)
- [ ] App works offline (cached data)
- [ ] Performance is acceptable
- [ ] Mobile responsiveness maintained

---

## Environment Configuration

```bash
# .env.development
REACT_APP_API_URL=http://localhost:3000/api
REACT_APP_PLAID_ENV=sandbox
REACT_APP_PLAID_PUBLIC_KEY=your_sandbox_public_key
REACT_APP_SENTRY_DSN=your_sentry_dsn

# .env.production
REACT_APP_API_URL=https://api.ankfin.com/api
REACT_APP_PLAID_ENV=production
REACT_APP_PLAID_PUBLIC_KEY=your_production_public_key
REACT_APP_SENTRY_DSN=your_production_sentry_dsn
```

This comprehensive guide provides everything needed to transform your mock-based frontend into a production-ready application that seamlessly integrates with the Ankfin backend API.
