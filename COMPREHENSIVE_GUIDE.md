# AnkFin Comprehensive Development Guide

This guide combines all technical documentation for the AnkFin personal finance management application, including backend design, frontend restructuring, integrations, diagnostics, and fixes.

---

## Table of Contents

1. [Backend Architecture Design](#backend-architecture-design)
2. [Frontend Restructuring Guide](#frontend-restructuring-guide)
3. [Plaid Integration Setup](#plaid-integration-setup)
4. [Stripe Integration](#stripe-integration)
5. [Budget Integration](#budget-integration)
6. [Onboarding System](#onboarding-system)
7. [Token Refresh System](#token-refresh-system)
8. [Diagnostics and Fixes](#diagnostics-and-fixes)

---

## Backend Architecture Design

### Overview

A production-ready Node.js backend for the AnkFin personal finance management application with PostgreSQL, JWT authentication, Plaid integration, and comprehensive financial features.

### Technology Stack

- **Runtime**: Node.js 18+ (LTS)
- **Framework**: Express.js 4.x
- **Database**: PostgreSQL 14+
- **ORM**: Prisma 5.x
- **Authentication**: JWT + bcrypt
- **External Integrations**: Plaid API, OpenAI API, SendGrid, AWS S3/Cloudinary

### Core Features

#### User Management & Authentication
- Multi-tier subscription system (free, premium, pro) with feature gating
- Progressive onboarding with financial profile collection
- Privacy-compliant data handling

#### Transaction Management
- Automatic categorization using AI/ML models
- Duplicate detection for manual vs. bank-synced transactions
- Tax-deductible expense tracking
- Smart recurring transaction detection

#### Savings Goals System
- Priority-based goal management
- Smart contribution suggestions based on cash flow analysis
- Auto-contribution from linked bank accounts via Plaid

#### Bill Management & Automation
- AI detection of recurring bills from transaction history
- Payment timing optimization
- Late fee prediction and prevention
- Autopay setup with risk assessment

#### Cash Flow Forecasting
- Multi-scenario forecasting (optimistic, realistic, pessimistic)
- Seasonal pattern recognition
- Risk factor identification
- Financial runway calculation

### Database Schema

Key tables include:
- `users` - User accounts and profiles
- `plaid_items` - Bank account connections
- `transactions` - Financial transactions
- `savings_goals` - Savings goals tracking
- `bills` - Recurring bills management
- `cash_flow_forecasts` - Predictive financial data
- `receipts` - Receipt storage and OCR
- `chat_messages` - AI chat conversations
- `financial_products` - Marketplace products

### API Endpoints

#### Authentication & User Management
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User authentication
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile

#### Transaction Management
- `GET /api/transactions` - List transactions with filtering
- `POST /api/transactions` - Create manual transaction
- `PUT /api/transactions/:id` - Update transaction
- `POST /api/transactions/bulk-categorize` - Bulk operations

#### Savings Goals
- `GET /api/savings-goals` - List goals
- `POST /api/savings-goals` - Create goal
- `POST /api/savings-goals/:id/contribute` - Make contribution

#### Bills Management
- `GET /api/bills` - List bills
- `POST /api/bills` - Create bill
- `POST /api/bills/ai-detect` - AI bill detection
- `POST /api/bills/:id/pay` - Pay bill

#### Cash Flow
- `GET /api/cash-flow/forecast` - Generate forecast
- `POST /api/cash-flow/scenarios` - Create scenario

#### Plaid Integration
- `POST /api/plaid/create-link-token` - Create Link token
- `POST /api/plaid/exchange-public-token` - Exchange token
- `GET /api/plaid/accounts` - Get linked accounts
- `POST /api/plaid/sync-transactions` - Sync transactions

### Security & Authentication

- **Password Hashing**: bcrypt with salt rounds 12
- **Rate Limiting**: Express rate limiter
- **Input Validation**: Joi/Zod schemas
- **SQL Injection Protection**: Prisma ORM parameterized queries
- **XSS Protection**: Helmet.js security headers
- **JWT Tokens**: Access tokens (15min) + Refresh tokens (7 days)

### Deployment

- **Containerization**: Docker
- **Process Manager**: PM2
- **Environment**: dotenv for configuration
- **Monitoring**: Winston + Sentry

---

## Frontend Restructuring Guide

### Current State Analysis

The frontend currently uses mock entities and needs to be converted to real API integrations.

### New Directory Structure

```
src/
├── services/
│   ├── api/              # API service layer
│   │   ├── apiClient.js
│   │   ├── authService.js
│   │   ├── transactionService.js
│   │   └── ...
│   ├── auth/             # Authentication logic
│   │   ├── AuthContext.js
│   │   └── ProtectedRoute.js
│   └── storage/          # Local storage utilities
├── hooks/                # Custom React hooks
│   ├── useApi.js
│   ├── useTransactions.js
│   └── ...
├── components/           # React components
├── pages/               # Page components
└── utils/               # Utility functions
```

### API Integration Layer

#### API Client Setup

```javascript
// src/services/api/apiClient.js
import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3000/api',
  timeout: 10000,
});

// Request interceptor for auth tokens
apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Handle 401, 403, 429, 500 errors
    return Promise.reject(error);
  }
);
```

#### Service Layer Implementation

Replace mock entities with real API services:

```javascript
// src/services/api/transactionService.js
export class TransactionService {
  static async getTransactions(params = {}) {
    return apiClient.get('/transactions', { params });
  }
  
  static async createTransaction(transactionData) {
    return apiClient.post('/transactions', transactionData);
  }
}
```

### Custom API Hooks

```javascript
// src/hooks/useApi.js
export function useApi(serviceMethod, dependencies = [], options = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Implementation with execute function
  return { data, loading, error, execute, refetch: execute };
}
```

### Authentication System

#### Auth Context

```javascript
// src/services/auth/AuthContext.jsx
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    token: getToken(),
    isAuthenticated: false,
    loading: true,
  });
  
  // Initialize auth on mount
  useEffect(() => {
    initializeAuth();
  }, []);
  
  return (
    <AuthContext.Provider value={{ ...state, dispatch }}>
      {children}
    </AuthContext.Provider>
  );
}
```

#### Protected Routes

```javascript
// src/services/auth/ProtectedRoute.js
export function ProtectedRoute({ children, requiredSubscription = null }) {
  const { isAuthenticated, user, loading } = useAuth();
  
  if (loading) return <LoadingSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" />;
  if (requiredSubscription && user?.subscriptionTier !== requiredSubscription) {
    return <Navigate to="/upgrade" />;
  }
  
  return children;
}
```

### Migration Plan

**Phase 1: Foundation Setup (Week 1)**
- Install dependencies (axios, react-hot-toast, Redux Toolkit)
- Create new directory structure
- Setup API client with interceptors

**Phase 2: Authentication (Week 2)**
- Implement AuthContext and AuthProvider
- Build login/register forms
- Implement protected routes

**Phase 3: Core Features (Week 3-4)**
- Migrate Dashboard
- Migrate Transactions page
- Migrate Goals and Bills pages

**Phase 4: Advanced Features (Week 5-6)**
- Implement Chat System with WebSocket
- Migrate Receipt Processing
- Setup Cash Flow forecasting

**Phase 5: Testing & Optimization (Week 7)**
- Add error handling
- Performance optimization
- Testing

---

## Plaid Integration Setup

### Prerequisites

1. **Plaid Account**: Sign up at https://dashboard.plaid.com/
2. **API Keys**: Get Client ID and Secret from Plaid Dashboard
3. **Environment**: Choose between Sandbox, Development, or Production

### Configuration

#### Environment Variables

```bash
REACT_APP_PLAID_CLIENT_ID=your_plaid_client_id_here
REACT_APP_PLAID_SECRET=your_plaid_secret_here
REACT_APP_PLAID_ENV=sandbox
REACT_APP_API_BASE_URL=https://ankfin.com/api
```

### Implementation

#### API Endpoints Used

1. **Link Token Creation**: `/link/token/create`
2. **Public Token Exchange**: `/item/public_token/exchange`

#### Request Headers

```javascript
{
  'Content-Type': 'application/json',
  'Plaid-Version': '2020-09-14',
  'PLAID-CLIENT-ID': 'your_client_id',
  'PLAID-SECRET': 'your_secret'
}
```

#### Link Token Creation

```javascript
{
  client_id: "your_client_id",
  secret: "your_secret",
  client_name: "AnkFin",
  products: ["transactions"],
  country_codes: ["US"],
  language: "en",
  redirect_uri: "https://yourdomain.com",
  webhook: "https://yourdomain.com/api/plaid/webhook"
}
```

### Testing

#### Sandbox Testing

Use these test credentials:
- **Username**: `user_good`
- **Password**: `pass_good`
- **Institution**: Any available institution

### Plaid Dashboard Integration

#### usePlaidData Hook

```javascript
const { 
  accountBalances, 
  totalBalance, 
  derivedData, 
  loading, 
  error,
  refetch 
} = usePlaidData({ isAuthenticated: true });
```

**Features:**
- Fetches connected Plaid items
- Retrieves account balances
- Calculates total and available balance
- Auto-refresh every 5 minutes

### Troubleshooting

- **Invalid Client ID/Secret**: Verify credentials in Plaid Dashboard
- **Wrong Environment**: Ensure `REACT_APP_PLAID_ENV` matches intended environment
- **CORS Issues**: Ensure domain is whitelisted in Plaid Dashboard

---

## Stripe Integration

### Setup

#### Environment Variables

```bash
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_51SK727Sukunm5XWOcjSkVpm57QoaHOf40VVM0nJynxOgk3RmzsWp9SdKSEwQMqQF00D0wEQOrkuWXrAkIi5RD5CA00oIwVuBPn
```

### Features

- **Inline Payment Form**: Payment form appears directly within bill card
- **Multiple Payment Methods**: Cards, digital wallets, bank transfers
- **Real-time Validation**: Stripe handles all validation
- **Seamless UX**: No modals, no redirects

### Implementation

#### StripeInlinePayment Component

- Uses Stripe Payment Element
- Handles payment intent creation and confirmation
- Provides loading states and error handling

#### Payment Flow

1. User clicks "Pay with Stripe" on a bill
2. Inline payment form appears
3. User selects payment method and enters details
4. Payment processes through Stripe SDK
5. Success/error feedback appears inline

### Testing

Use Stripe's test card numbers:
- **Success**: `4242424242424242`
- **Decline**: `4000000000000002`
- **Requires authentication**: `4000002500003155`

### Live Mode Setup

**CRITICAL**: For live mode, ensure:
- Backend has Stripe secret key configured
- `/stripe/payments/create-intent` endpoint working
- Returns valid `clientSecret` in response
- Real payments will be processed!

**Changes for Live Mode:**
- Removed `apiVersion` causing VersionError
- Removed mock client secret fallbacks
- Updated for real payment processing

---

## Budget Integration

### Overview

The budget system is fully integrated with the backend. Use the `useBudget` hook to interact with budget endpoints.

### Usage Examples

#### Basic Budget Fetching

```jsx
import { useBudget } from '../hooks/useBudget';

function BudgetPage() {
  const { budget, categories, loading, error } = useBudget();
  
  if (loading) return <div>Loading budget...</div>;
  
  return (
    <div>
      <h1>Your Budget</h1>
      <p>Total: ${budget?.amount}</p>
      <p>Remaining: ${budget?.remaining}</p>
    </div>
  );
}
```

#### Create/Update Budget

```jsx
const { saveBudget, loading } = useBudget();

const handleSaveBudget = async () => {
  const result = await saveBudget({
    amount: 5000,
    period: 'monthly',
    startDate: '2025-11-01',
    endDate: '2025-11-30'
  });
};
```

#### Add Category

```jsx
const { addCategory } = useBudget();

await addCategory({
  name: 'Coffee',
  budget: 150,
  categoryType: 'discretionary',
  icon: 'Coffee',
  color: '#8B4513',
  transactionCategory: 'Food & Dining'
});
```

### Hook API Reference

**State:**
- `budget` - Current budget object
- `categories` - Array of budget categories
- `summary` - Budget summary with analytics
- `spending` - Spending breakdown by category
- `loading` - Loading state
- `error` - Error message

**Methods:**
- `fetchBudget()` - Fetch user's budget
- `saveBudget(budgetData)` - Create or update budget
- `addCategory(categoryData)` - Add new category
- `updateCategory(categoryId, updates)` - Update category
- `deleteCategory(categoryId)` - Delete category
- `fetchSummary()` - Fetch budget summary with analytics
- `fetchSpending(options)` - Fetch spending breakdown

### API Endpoints

- `GET /api/budgets/:userId` - Get budget
- `POST /api/budgets` - Create/update budget
- `GET /api/budgets/:userId/categories` - Get categories
- `POST /api/budgets/:userId/categories` - Add category
- `PUT /api/budgets/categories/:categoryId` - Update category
- `DELETE /api/budgets/categories/:categoryId` - Delete category
- `GET /api/budgets/:userId/summary` - Get summary
- `GET /api/budgets/:userId/spending-by-category` - Get spending

---

## Onboarding System

### Overview

This system differentiates between new user signups and returning user logins:
- **New users (signup)** → Always go through welcome pages → then to dashboard
- **Returning users (login)** → Skip welcome pages → go directly to dashboard

### Key Components

#### Onboarding Storage

**Purpose**: Manages onboarding completion status with local storage fallback.

**Key Functions:**
- `hasCompletedOnboarding(user)`: Checks if user has completed onboarding
- `markOnboardingCompleted(userId)`: Marks onboarding as completed locally
- `clearOnboardingStatus(userId)`: Clears onboarding status

#### User Service Enhancement

**New Method**: `completeOnboarding(userId)`
- Attempts to mark onboarding as completed on backend
- Gracefully falls back to local storage if backend endpoint doesn't exist

### User Flows

#### New User Journey (Signup)
```
1. User clicks "Sign Up" → /signup?tab=signup
2. User fills form and submits
3. Account created successfully
4. System automatically navigates to /onboarding/step-1
5. User goes through steps 1-7
6. Step 7 completion marks onboarding as done
7. User navigates to /app (dashboard)
```

#### Returning User Journey (Login)
```
1. User clicks "Sign In" → /signup?tab=signin
2. User enters credentials and submits
3. Login successful
4. System checks hasCompletedOnboarding(user)
5. If completed → Navigate to /app (dashboard)
6. If not completed → Navigate to /onboarding/step-1
```

### Storage Strategy

**Dual Storage Approach:**
1. **Primary**: Backend database (when available)
2. **Fallback**: Local storage with user-specific keys
3. **Combined**: `hasCompletedOnboarding()` checks both sources

### Testing

#### Test Scenarios

1. **New User Signup**: Should redirect to onboarding
2. **Returning User Login**: Should skip onboarding
3. **Incomplete Onboarding**: Should redirect to onboarding
4. **Backend Fallback**: Should work with local storage

---

## Token Refresh System

### Overview

Automatic token refresh system that proactively refreshes tokens 3 minutes before they expire, ensuring seamless user experience.

### Key Components

#### TokenRefreshService

**Purpose**: Core service that manages automatic token refresh with timers and subscribers.

**Key Features:**
- Automatic token refresh 3 minutes before expiration
- JWT token parsing to determine exact expiration times
- Subscriber pattern to notify components of token updates
- Proper error handling and logout on refresh failure

**Key Methods:**
- `startAutomaticRefresh()`: Starts the refresh timer
- `performTokenRefresh()`: Executes the actual token refresh
- `subscribe(callback)`: Allows components to listen for token updates
- `resetTimer()`: Restarts the refresh timer (call after login)
- `refreshNow()`: Manually trigger token refresh

### How It Works

#### Login Process
```
User logs in → Tokens stored → TokenRefreshService.resetTimer() called → 
Automatic refresh scheduled based on token expiration
```

#### Automatic Refresh Process
```
Timer expires (3 min before token expiration) → 
TokenRefreshService.performTokenRefresh() → 
Call /auth/refresh endpoint → 
Update stored tokens → 
Notify AuthContext via subscription → 
Schedule next refresh
```

#### Refresh Failure Handling
```
Refresh API call fails → 
Clear all tokens → 
Notify AuthContext of logout → 
Redirect to login page
```

### Configuration

**Timing Constants:**
- `REFRESH_BUFFER_MS`: 3 minutes (180,000ms) - Time before expiration to refresh
- `TOKEN_LIFETIME_MS`: 15 minutes (900,000ms) - Default token lifetime for fallback

### Integration

```javascript
import { useAuth } from '../services/auth/AuthContext';

function MyComponent() {
  const { user, token, isAuthenticated } = useAuth();
  
  // The token will be automatically refreshed
  // No additional code needed for token management
}
```

---

## Diagnostics and Fixes

### Summary

High-impact design/implementation issues found during debugging and recommended fixes.

### Critical Issues (P0)

#### 1. Unstable fetch identity → effect loops

**Problem**: `execute`/effect depended on inline `serviceMethod` identity which changed every render, causing infinite/repeated API calls.

**Files**: `src/hooks/useApi.js`, `src/hooks/useBills.js`, `src/hooks/useTransactions.js`, `src/hooks/useGoals.js`

**Fix**: Make `execute` stable by depending only on the caller-provided dependency array. The effect should depend on `immediate` and the stable `execute`.

**Risk**: Low

#### 2. Refresh-token queue bug in axios interceptor

**Problem**: Queued requests waiting during refresh are pushed to `pendingRequests`, but when refresh finishes the queue is resolved without returning the retried response to each original call.

**File**: `src/services/api/apiClient.js`

**Fix**: Implement the standard queue pattern:
- When a 401 occurs and `isRefreshing` is true, return a new Promise that stores `resolve`/`reject` and the original `config`
- When refresh succeeds, for each queued item call the retry
- On refresh failure, reject all queued promises

**Risk**: Medium (affects auth flows)

### Important Issues (P1)

#### 3. AuthContext startup retry / no cancellation

**Problem**: `init()` runs a short fixed retry loop (3 attempts with 400ms delay) and has no unmount/cancellation guard.

**File**: `src/services/auth/AuthContext.jsx`

**Fix**:
- Use an AbortController or `let mounted = true` guard to cancel retries on unmount
- Use exponential backoff with jitter for retries
- Stop retrying on non-transient errors (4xx except 429)

**Risk**: Low

#### 4. Token storage + global redirect side effects

**Problem**: Storing refresh tokens in localStorage and doing `window.location.href = '/login'` inside interceptor causes navigation loops.

**Files**: `src/services/storage/*`, `src/services/api/apiClient.js`

**Fix**:
- Replace immediate redirect with an auth-context dispatch (e.g., `dispatch({type: 'LOGOUT'})`)
- Let the app route to login in one controlled place
- Consider switching to httpOnly cookies for refresh tokens

**Risk**: Medium

### Recommended Fixes (P2)

#### 5. No request cancellation / AbortController support

**Problem**: `useApi` does not create or pass AbortController to axios; components don't cancel in-flight requests on unmount.

**Files**: `src/hooks/useApi.js`, `src/services/api/apiClient.js`

**Fix**: Add AbortController in `useApi` and pass `signal` to axios. Cancel on cleanup.

**Risk**: Low

#### 6. Retry/backoff logic is simplistic

**Problem**: Fixed retry count and fixed delays (no jitter or exponential backoff).

**Files**: `src/utils/retryLogic.js`, `AuthContext.jsx`

**Fix**: Implement exponential backoff + jitter, and respect `Retry-After`/429 headers when present.

**Risk**: Low

#### 7. Memoization and param objects

**Problem**: Callers sometimes pass objects to dependency arrays or create inline objects, causing unwanted re-fetches.

**Files**: Various hook callers (e.g., `useCashFlow.js`, `useBills.js`)

**Fix**: Prefer `useState` for params; if computing params inline, wrap with `useMemo`.

**Risk**: Low

### Recommended Immediate Plan

1. Patch axios refresh queue (P0)
2. Keep `useApi` change (P0) - already applied
3. Convert interceptor redirect to auth dispatch and harden `AuthContext` retries (P1)
4. Add AbortController support to `useApi` (P2)

---

## Environment Configuration

### Development

```bash
# .env.development
REACT_APP_API_URL=http://localhost:3000/api
REACT_APP_PLAID_ENV=sandbox
REACT_APP_PLAID_PUBLIC_KEY=your_sandbox_public_key
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Production

```bash
# .env.production
REACT_APP_API_URL=https://api.ankfin.com/api
REACT_APP_PLAID_ENV=production
REACT_APP_PLAID_PUBLIC_KEY=your_production_public_key
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_...
```

---

## Testing Checklist

- [ ] Authentication flow works correctly
- [ ] All pages load data from APIs
- [ ] Error handling works for network failures
- [ ] Loading states are shown appropriately
- [ ] Forms submit data correctly
- [ ] Real-time features work (if applicable)
- [ ] App works offline (cached data)
- [ ] Performance is acceptable
- [ ] Mobile responsiveness maintained
- [ ] Token refresh works automatically
- [ ] Plaid integration connects bank accounts
- [ ] Stripe payments process correctly
- [ ] Budget system tracks spending
- [ ] Onboarding flow works for new users

---

## Support Resources

- **Plaid Documentation**: https://plaid.com/docs/
- **Plaid Dashboard**: https://dashboard.plaid.com/
- **Stripe Documentation**: https://stripe.com/docs
- **Stripe Dashboard**: https://dashboard.stripe.com/

---

*Last Updated: 2024*

