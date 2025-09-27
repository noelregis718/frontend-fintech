# Ankfin Backend Architecture Design

## Table of Contents
1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Database Schema](#database-schema)
4. [API Endpoints](#api-endpoints)
5. [Services Architecture](#services-architecture)
6. [Directory Structure](#directory-structure)
7. [Security & Authentication](#security--authentication)
8. [Plaid Integration](#plaid-integration)
9. [Deployment & DevOps](#deployment--devops)
10. [Performance & Monitoring](#performance--monitoring)

---

## Overview

A production-ready Node.js backend for the Ankfin personal finance management application with PostgreSQL, JWT authentication, Plaid integration, and comprehensive financial features. This backend serves a React-based frontend that currently uses mock data and needs to be converted to real API integrations.

### Business Context
Ankfin is a comprehensive personal finance management platform that helps users:
- Track expenses and income from multiple bank accounts
- Set and monitor savings goals with automated contributions
- Manage recurring bills with AI-powered detection
- Get personalized financial insights through AI chat
- Discover relevant financial products through a marketplace
- Forecast cash flow to prevent financial stress

### Core Features & Business Logic

#### **User Management & Authentication**
- **Purpose**: Secure user registration, authentication, and profile management
- **Business Logic**: 
  - Multi-tier subscription system (free, premium, pro) with feature gating
  - Progressive onboarding with financial profile collection
  - Privacy-compliant data handling for financial information
- **Integration Points**: Plaid account linking, notification preferences, subscription billing

#### **Transaction Management**
- **Purpose**: Centralized transaction tracking from multiple sources (manual entry + bank sync)
- **Business Logic**:
  - Automatic categorization using AI/ML models
  - Duplicate detection for manual vs. bank-synced transactions
  - Tax-deductible expense tracking for year-end reporting
  - Smart recurring transaction detection
- **Data Sources**: Plaid API (bank transactions), manual user input, receipt OCR

#### **Savings Goals System**
- **Purpose**: Goal-oriented savings with automated contributions and progress tracking
- **Business Logic**:
  - Priority-based goal management (emergency fund first)
  - Smart contribution suggestions based on cash flow analysis
  - Milestone rewards and achievement tracking
  - Auto-contribution from linked bank accounts via Plaid
- **Integration Points**: Bank accounts for auto-transfers, transaction analysis for surplus detection

#### **Bill Management & Automation**
- **Purpose**: Prevent missed payments and optimize payment timing
- **Business Logic**:
  - AI detection of recurring bills from transaction history
  - Payment timing optimization for cash flow management
  - Late fee prediction and prevention
  - Autopay setup with risk assessment
- **Integration Points**: Bank accounts for autopay, notification system for reminders

#### **Cash Flow Forecasting**
- **Purpose**: Predictive financial planning to prevent cash shortfalls
- **Business Logic**:
  - Multi-scenario forecasting (optimistic, realistic, pessimistic)
  - Seasonal pattern recognition for irregular income/expenses
  - Risk factor identification (upcoming large expenses, income changes)
  - Financial runway calculation (time until money runs out)
- **Data Sources**: Transaction history, bill schedules, savings goals, bank balances

#### **Receipt Management & OCR**
- **Purpose**: Digital receipt storage with automatic expense matching
- **Business Logic**:
  - OCR text extraction with confidence scoring
  - Smart matching to existing transactions
  - Tax category assignment for business expenses
  - Bulk processing with manual review queue
- **Integration Points**: Cloud storage for images, transaction matching algorithms

#### **AI Financial Assistant**
- **Purpose**: Personalized financial advice and question answering
- **Business Logic**:
  - Context-aware responses using user's financial data
  - Conversation threading for complex financial planning
  - Sentiment analysis for financial stress detection
  - Privacy-safe data handling for AI processing
- **Integration Points**: OpenAI API, user financial data context, notification system

#### **Financial Products Marketplace**
- **Purpose**: Personalized financial product recommendations with affiliate revenue
- **Business Logic**:
  - AI-driven product matching based on user profile
  - Comparison tools with transparent fee structures
  - Affiliate link tracking for revenue generation
  - User review and rating system
- **Revenue Model**: Affiliate commissions, premium placement fees

---

## Technology Stack

### Core Backend
- **Runtime**: Node.js 18+ (LTS)
- **Framework**: Express.js 4.x
- **Database**: PostgreSQL 14+
- **ORM**: Prisma 5.x
- **Authentication**: JWT + bcrypt
- **Validation**: Joi/Zod
- **File Storage**: AWS S3 / Cloudinary
- **Cache**: Redis (optional)

### External Integrations
- **Banking**: Plaid API
- **OCR**: Tesseract.js / Google Vision API
- **AI/ML**: OpenAI API / Custom models
- **Email**: SendGrid
- **Monitoring**: Winston + Sentry

### DevOps
- **Containerization**: Docker
- **Process Manager**: PM2
- **Environment**: dotenv
- **Testing**: Jest + Supertest
- **Documentation**: Swagger/OpenAPI

---

## Database Schema

### Enhanced Schema Design

```sql
-- Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user',
    monthly_income DECIMAL(12,2) DEFAULT 0,
    savings_target DECIMAL(12,2) DEFAULT 0,
    risk_tolerance VARCHAR(20) DEFAULT 'medium', -- low, medium, high
    financial_goals TEXT[], -- Array of goal strings
    subscription_tier VARCHAR(20) DEFAULT 'free', -- free, premium, pro
    onboarding_completed BOOLEAN DEFAULT false,
    email_verified BOOLEAN DEFAULT false,
    phone VARCHAR(20),
    date_of_birth DATE,
    address JSONB, -- Flexible address storage
    preferences JSONB, -- UI preferences, notifications, etc.
    plaid_items TEXT[], -- Array of Plaid item_ids
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- Plaid Items Table (For bank account linking)
CREATE TABLE plaid_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id VARCHAR(255) NOT NULL UNIQUE, -- Plaid item_id
    access_token VARCHAR(255) NOT NULL, -- Encrypted in production
    institution_id VARCHAR(255) NOT NULL,
    institution_name VARCHAR(255) NOT NULL,
    accounts JSONB, -- Array of linked accounts
    webhook_url VARCHAR(500),
    status VARCHAR(50) DEFAULT 'active', -- active, error, requires_update
    error_info JSONB,
    last_sync TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced Transactions Table
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plaid_item_id UUID REFERENCES plaid_items(id),
    plaid_transaction_id VARCHAR(255), -- For Plaid synced transactions
    account_id VARCHAR(255), -- Plaid account_id
    description VARCHAR(500) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    category VARCHAR(100) NOT NULL,
    subcategory VARCHAR(100),
    type VARCHAR(20) NOT NULL, -- income, expense, transfer
    date DATE NOT NULL,
    merchant VARCHAR(255),
    merchant_logo_url VARCHAR(500),
    is_recurring BOOLEAN DEFAULT false,
    recurring_pattern VARCHAR(50), -- weekly, monthly, yearly
    tax_deductible BOOLEAN DEFAULT false,
    receipt_id UUID REFERENCES receipts(id),
    location JSONB, -- {lat, lng, address}
    tags TEXT[], -- User-defined tags
    notes TEXT,
    confidence_score DECIMAL(3,2), -- For AI categorization
    is_manual BOOLEAN DEFAULT true, -- false for Plaid synced
    status VARCHAR(20) DEFAULT 'posted', -- pending, posted, cancelled
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced Savings Goals Table
CREATE TABLE savings_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    target_amount DECIMAL(12,2) NOT NULL,
    current_amount DECIMAL(12,2) DEFAULT 0,
    target_date DATE,
    monthly_contribution DECIMAL(12,2) DEFAULT 0,
    priority VARCHAR(20) DEFAULT 'medium', -- low, medium, high
    category VARCHAR(100) DEFAULT 'general',
    is_active BOOLEAN DEFAULT true,
    is_locked BOOLEAN DEFAULT false,
    auto_contribute BOOLEAN DEFAULT false,
    contribution_source VARCHAR(100), -- checking, savings, etc.
    milestone_rewards JSONB, -- Achievement rewards
    progress_history JSONB, -- Monthly progress tracking
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    achieved_at TIMESTAMP
);

-- Enhanced Chat Messages Table
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    conversation_id UUID, -- For grouping related messages
    message TEXT NOT NULL,
    sender VARCHAR(20) NOT NULL, -- user, ai, system
    message_type VARCHAR(50) DEFAULT 'text', -- text, image, file, chart
    metadata JSONB, -- Context, attachments, etc.
    ai_model VARCHAR(100), -- Which AI model generated response
    processing_time INTEGER, -- Response time in ms
    feedback_rating INTEGER CHECK (feedback_rating BETWEEN 1 AND 5),
    is_sensitive BOOLEAN DEFAULT false, -- Contains financial data
    parent_message_id UUID REFERENCES chat_messages(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced Bills Table
CREATE TABLE bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    vendor VARCHAR(255) NOT NULL,
    vendor_logo_url VARCHAR(500),
    amount DECIMAL(12,2) NOT NULL,
    due_date DATE NOT NULL,
    category VARCHAR(100) NOT NULL,
    subcategory VARCHAR(100),
    frequency VARCHAR(20) NOT NULL, -- monthly, quarterly, yearly, one-time
    autopay_enabled BOOLEAN DEFAULT false,
    autopay_account VARCHAR(255), -- Bank account for autopay
    is_recurring BOOLEAN DEFAULT true,
    status VARCHAR(20) DEFAULT 'pending', -- pending, paid, overdue, cancelled
    ai_detected BOOLEAN DEFAULT false,
    last_paid_date DATE,
    last_paid_amount DECIMAL(12,2),
    payment_method VARCHAR(50), -- credit_card, bank_transfer, cash, etc.
    payment_account_id VARCHAR(255),
    confidence_score DECIMAL(3,2),
    notification_days_before INTEGER DEFAULT 3,
    late_fee_amount DECIMAL(12,2) DEFAULT 0,
    payment_history JSONB, -- Historical payment records
    notes TEXT,
    reminder_sent BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    next_due_date DATE -- Calculated field
);

-- Enhanced Cash Flow Forecast Table
CREATE TABLE cash_flow_forecasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    forecast_date DATE NOT NULL,
    forecast_period VARCHAR(20) NOT NULL, -- daily, weekly, monthly, yearly
    predicted_balance DECIMAL(12,2) NOT NULL,
    confidence_level DECIMAL(3,2) NOT NULL, -- 0.0 to 1.0
    income_prediction DECIMAL(12,2) DEFAULT 0,
    expense_prediction DECIMAL(12,2) DEFAULT 0,
    savings_prediction DECIMAL(12,2) DEFAULT 0,
    risk_factors TEXT[], -- Array of risk descriptions
    opportunities TEXT[], -- Potential savings/income opportunities
    recommendations TEXT[], -- AI recommendations
    runway_days INTEGER, -- Days until money runs out
    model_version VARCHAR(20), -- Forecasting model version
    input_data JSONB, -- Historical data used for prediction
    scenario_type VARCHAR(50) DEFAULT 'base', -- base, optimistic, pessimistic
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, forecast_date, forecast_period, scenario_type)
);

-- Enhanced Receipts Table
CREATE TABLE receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    transaction_id UUID REFERENCES transactions(id),
    bill_id UUID REFERENCES bills(id),
    image_url VARCHAR(500) NOT NULL,
    thumbnail_url VARCHAR(500),
    file_size INTEGER,
    mime_type VARCHAR(100),
    vendor_name VARCHAR(255),
    amount DECIMAL(12,2),
    tax_amount DECIMAL(12,2),
    tip_amount DECIMAL(12,2),
    date DATE,
    category VARCHAR(100),
    subcategory VARCHAR(100),
    payment_method VARCHAR(50),
    payment_last_four VARCHAR(4),
    raw_ocr_text TEXT,
    structured_data JSONB, -- Extracted line items, totals, etc.
    ocr_confidence DECIMAL(3,2),
    processing_status VARCHAR(50) DEFAULT 'pending', -- pending, processed, failed, manual_review
    matched_transaction_id UUID REFERENCES transactions(id),
    location JSONB, -- {lat, lng, address}
    merchant_category VARCHAR(100),
    receipt_type VARCHAR(50), -- purchase, refund, exchange
    currency VARCHAR(3) DEFAULT 'USD',
    exchange_rate DECIMAL(10,4),
    tags TEXT[],
    notes TEXT,
    processing_errors JSONB,
    manual_corrections JSONB, -- User-made corrections
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced Financial Products Table
CREATE TABLE financial_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    provider VARCHAR(255) NOT NULL,
    provider_logo_url VARCHAR(500),
    category VARCHAR(100) NOT NULL, -- savings, checking, credit_card, loan, investment
    subcategory VARCHAR(100), -- high_yield_savings, cashback_card, etc.
    description TEXT,
    long_description TEXT,
    apy DECIMAL(5,4), -- Annual Percentage Yield
    apr DECIMAL(5,4), -- Annual Percentage Rate
    term_length_months INTEGER,
    minimum_balance DECIMAL(12,2),
    minimum_deposit DECIMAL(12,2),
    fees JSONB, -- {monthly: 0, overdraft: 35, atm: 2.50}
    key_benefits TEXT[], -- Array of benefit descriptions
    requirements TEXT[], -- Eligibility requirements
    pros TEXT[], -- Advantages
    cons TEXT[], -- Disadvantages
    simplified_details TEXT,
    detailed_terms TEXT,
    external_url VARCHAR(500),
    affiliate_link VARCHAR(500),
    commission_rate DECIMAL(5,4),
    rating DECIMAL(2,1), -- 1.0 to 5.0
    review_count INTEGER DEFAULT 0,
    is_featured BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    target_audience VARCHAR(100), -- students, professionals, seniors, etc.
    risk_level VARCHAR(20), -- low, medium, high
    geographic_availability TEXT[], -- States/countries available
    promo_offers JSONB, -- Current promotional offers
    comparison_data JSONB, -- For side-by-side comparisons
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit Log Table (For security and compliance)
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL, -- login, create_transaction, delete_goal, etc.
    resource_type VARCHAR(50), -- user, transaction, bill, etc.
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    session_id VARCHAR(255),
    success BOOLEAN DEFAULT true,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for Performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_plaid_items_user_id ON plaid_items(user_id);
CREATE INDEX idx_plaid_items_item_id ON plaid_items(item_id);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_date ON transactions(date DESC);
CREATE INDEX idx_transactions_category ON transactions(category);
CREATE INDEX idx_transactions_plaid_id ON transactions(plaid_transaction_id);
CREATE INDEX idx_bills_user_id ON bills(user_id);
CREATE INDEX idx_bills_due_date ON bills(due_date);
CREATE INDEX idx_receipts_user_id ON receipts(user_id);
CREATE INDEX idx_receipts_date ON receipts(date DESC);
CREATE INDEX idx_chat_messages_user_id ON chat_messages(user_id);
CREATE INDEX idx_chat_messages_conversation ON chat_messages(conversation_id);
CREATE INDEX idx_savings_goals_user_id ON savings_goals(user_id);
CREATE INDEX idx_cash_flow_user_id ON cash_flow_forecasts(user_id);
CREATE INDEX idx_cash_flow_date ON cash_flow_forecasts(forecast_date DESC);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
```

---

## API Endpoints

### Design Principles
- **RESTful Architecture**: Standard HTTP methods and status codes
- **Consistent Response Format**: Unified JSON response structure across all endpoints
- **Progressive Enhancement**: Backward compatibility for frontend migration
- **Rate Limiting**: Per-user and per-endpoint limits to prevent abuse
- **Comprehensive Error Handling**: Detailed error messages with actionable guidance

### Standard Response Format
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully",
  "pagination": {
    "current_page": 1,
    "items_per_page": 20,
    "total_items": 150,
    "total_pages": 8,
    "has_next": true,
    "has_previous": false
  },
  "meta": {
    "request_id": "uuid",
    "timestamp": "ISO string",
    "version": "1.0"
  }
}
```

### Authentication & User Management

#### User Registration Flow
```http
POST /api/auth/register
```
**Purpose**: Create new user account with progressive onboarding
**Business Logic**: 
- Email uniqueness validation
- Password strength requirements (min 8 chars, mixed case, numbers)
- Initial subscription tier assignment (free)
- Welcome email with verification link
- Optional financial profile collection

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "full_name": "John Doe",
  "phone": "+1-555-0123",
  "monthly_income": 75000.00,
  "preferences": {
    "currency": "USD",
    "timezone": "America/New_York"
  },
  "acceptTerms": true,
  "marketingConsent": false
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_uuid_123",
      "email": "user@example.com", 
      "full_name": "John Doe",
      "phone": "+1-555-0123",
      "avatar_url": null,
      "monthly_income": 75000.00,
      "subscription_tier": "free",
      "is_email_verified": false,
      "preferences": {
        "currency": "USD",
        "timezone": "America/New_York"
      },
      "created_at": "2024-01-01T00:00:00Z",
      "last_login": null
    },
    "tokens": {
      "access_token": "jwt_access_token_string",
      "refresh_token": "jwt_refresh_token_string", 
      "expires_in": 900,
      "token_type": "Bearer"
    }
  }
}
```

**Frontend Integration**: Replace mock `User.create()` calls

#### Authentication Flow
```http
POST /api/auth/login
```
**Purpose**: Authenticate user and establish secure session
**Business Logic**:
- Account lockout after 5 failed attempts (15min)
- Device fingerprinting for fraud detection  
- Last login timestamp tracking
- Session management with refresh tokens

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "rememberMe": true,
  "deviceInfo": {
    "userAgent": "Mozilla/5.0...",
    "ipAddress": "192.168.1.1"
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_uuid_123",
      "email": "user@example.com",
      "full_name": "John Doe",
      "avatar_url": "https://via.placeholder.com/150",
      "monthly_income": 75000.00,
      "subscription_tier": "free",
      "preferences": {
        "currency": "USD",
        "timezone": "America/New_York"
      },
      "created_at": "2024-01-01T00:00:00Z",
      "last_login": "2024-01-15T10:30:00Z"
    },
    "tokens": {
      "access_token": "jwt_access_token_string",
      "refresh_token": "jwt_refresh_token_string",
      "expires_in": 900,
      "token_type": "Bearer"
    }
  }
}
```

#### User Profile Management
```http
GET /api/users/profile
PUT /api/users/profile
```
**Purpose**: Retrieve and update user profile information
**Business Logic**:
- Financial profile affects AI recommendations
- Subscription tier controls feature access
- Privacy settings control data usage
- Onboarding completion triggers advanced features

**Profile Response Model (GET)**:
```json
{
  "success": true,
  "data": {
    "id": "user_uuid_123",
    "email": "user@example.com",
    "full_name": "John Doe",
    "avatar_url": "https://via.placeholder.com/150",
    "monthly_income": 75000.00,
    "subscription_tier": "premium",
    "is_email_verified": true,
    "preferences": {
      "currency": "USD",
      "timezone": "America/New_York",
      "notifications": {
        "email": true,
        "sms": false,
        "push": true
      }
    },
    "created_at": "2024-01-01T00:00:00Z",
    "last_login": "2024-01-15T10:30:00Z"
  }
}
```

**Profile Update Request (PUT)**:
```json
{
  "full_name": "John Smith",
  "monthly_income": 80000.00,
  "avatar_url": "https://new-avatar-url.com/image.jpg",
  "preferences": {
    "currency": "USD",
    "timezone": "America/Los_Angeles",
    "notifications": {
      "email": true,
      "sms": true,
      "push": true
    }
  }
}
```
**Frontend Integration**: Replace `User.me()` mock calls

### Plaid Integration Endpoints

#### Link Token Creation
```http
POST /api/plaid/create-link-token
```
**Purpose**: Generate secure token for Plaid Link initialization
**Business Logic**:
- User-specific token with institution preferences
- Webhook URL configuration for real-time updates
- Product configuration (transactions, auth, identity)
- Country-specific bank support

**Request Body**:
```json
{
  "products": ["transactions", "auth"],
  "countryCodes": ["US"],
  "webhookUrl": "https://api.ankfin.com/api/plaid/webhook"
}
```

**Frontend Integration**: Initialize Plaid Link component

#### Public Token Exchange
```http
POST /api/plaid/exchange-public-token
```
**Purpose**: Convert Plaid public token to access token for account linking
**Business Logic**:
- Secure token storage with encryption
- Account metadata extraction and storage
- Initial transaction sync trigger
- Webhook subscription setup

**Critical Implementation**: Store access tokens securely, never expose to frontend

#### Transaction Synchronization
```http
POST /api/plaid/sync-transactions
GET /api/plaid/accounts
```
**Purpose**: Fetch latest transactions and account balances
**Business Logic**:
- Incremental sync to avoid duplicates
- Transaction categorization using Plaid categories + custom AI
- Balance updates for cash flow forecasting
- Error handling for reconnection requirements

### Transaction Management

#### Transaction Listing with Advanced Filtering
```http
GET /api/transactions?page=1&limit=20&category=food&startDate=2024-01-01&endDate=2024-01-31&type=expense
```
**Purpose**: Retrieve paginated transactions with flexible filtering
**Business Logic**:
- Merge manual and Plaid transactions seamlessly
- Real-time balance calculations
- Smart search across descriptions, merchants, and categories
- Export functionality for tax preparation

**Query Parameters**:
- `page`, `limit`: Pagination
- `category`, `subcategory`: Expense categorization
- `type`: income, expense, transfer
- `startDate`, `endDate`: Date range filtering
- `search`: Full-text search
- `isRecurring`: Filter recurring transactions
- `taxDeductible`: Filter tax-deductible expenses
- `merchant`: Filter by merchant name

**Response Model**:
```json
{
  "success": true,
  "data": [
    {
      "id": "txn_1",
      "description": "Grocery Shopping",
      "amount": 85.50,
      "category": "food",
      "type": "expense",
      "date": "2024-01-15",
      "merchant": "Whole Foods",
      "is_recurring": false,
      "tax_deductible": false,
      "tags": ["groceries", "weekly"],
      "account_id": "plaid_account_123",
      "account_name": "Chase Checking",
      "source": "plaid"
    },
    {
      "id": "txn_2", 
      "description": "Salary Deposit",
      "amount": 5000.00,
      "category": "income",
      "type": "income",
      "date": "2024-01-15",
      "merchant": "Employer Inc",
      "is_recurring": true,
      "tax_deductible": false,
      "account_id": "plaid_account_123",
      "account_name": "Chase Checking",
      "source": "plaid"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```
```

**Frontend Integration**: Replace `Transaction.list()` calls in Dashboard, Transactions page

#### Manual Transaction Creation
```http
POST /api/transactions
```
**Purpose**: Add transactions not captured by bank sync
**Business Logic**:
- Duplicate detection against existing Plaid transactions
- Auto-categorization using ML models
- Receipt attachment linking
- Balance impact calculation

**Request Body**:
```json
{
  "description": "Coffee Shop",
  "amount": 4.50,
  "category": "food", 
  "type": "expense",
  "date": "2024-01-15",
  "merchant": "Local Coffee",
  "is_recurring": false,
  "tax_deductible": false,
  "tags": ["coffee", "daily"],
  "notes": "Morning coffee before work"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "txn_456",
    "description": "Coffee Shop",
    "amount": 4.50,
    "category": "food",
    "type": "expense", 
    "date": "2024-01-15",
    "merchant": "Local Coffee",
    "is_recurring": false,
    "tax_deductible": false,
    "tags": ["coffee", "daily"],
    "notes": "Morning coffee before work",
    "source": "manual",
    "created_at": "2024-01-15T14:30:00Z"
  }
}
```

#### Bulk Transaction Operations
```http
POST /api/transactions/bulk-categorize
POST /api/transactions/bulk-update
```
**Purpose**: Efficiently update multiple transactions
**Business Logic**:
- Pattern-based categorization (all Starbucks → food)
- Transaction rule creation for future automation
- Batch tax-deductible marking for business expenses

### Savings Goals Management

#### Goals Listing and Analytics
```http
GET /api/savings-goals
GET /api/savings-goals/analytics
```
**Purpose**: Retrieve goals with progress tracking and insights
**Business Logic**:
- Priority-based ordering (emergency fund first)
- Progress calculations with projected completion dates
- Surplus fund allocation suggestions
- Goal interdependency analysis

**Goals Response Model**:
```json
{
  "success": true,
  "data": [
    {
      "id": "goal_1",
      "title": "Emergency Fund",
      "description": "Save for unexpected expenses",
      "target_amount": 10000,
      "current_amount": 3500,
      "target_date": "2024-12-31",
      "monthly_contribution": 500,
      "priority": "high",
      "category": "emergency",
      "is_active": true,
      "is_locked": false,
      "progress_percentage": 35.0,
      "created_at": "2024-01-01T00:00:00Z"
    },
    {
      "id": "goal_2",
      "title": "Vacation Fund", 
      "description": "Save for summer vacation",
      "target_amount": 3000,
      "current_amount": 1200,
      "target_date": "2024-06-30",
      "monthly_contribution": 300,
      "priority": "medium",
      "category": "vacation",
      "is_active": true,
      "is_locked": false,
      "progress_percentage": 40.0,
      "created_at": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 2,
    "totalPages": 1
  }
}
```

**Frontend Integration**: Replace `SavingsGoal.list()` calls in Goals page and Dashboard

#### Goal Contribution Tracking
```http
POST /api/savings-goals/:id/contribute
```
**Purpose**: Record manual or automatic contributions
**Business Logic**:
- Balance validation for linked accounts
- Progress milestone detection
- Achievement notification triggers
- Rebalancing suggestions for multiple goals

**Request Body**:
```json
{
  "amount": 250,
  "note": "Monthly salary contribution",
  "source": "checking_account"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Successfully contributed $250.00 to Emergency Fund",
  "data": {
    "goal": {
      "id": "goal_1",
      "title": "Emergency Fund",
      "current_amount": 6750,
      "target_amount": 10000,
      "progress_percentage": 67.5,
      "updated_at": "2024-01-15T14:30:00Z"
    },
    "contribution": {
      "id": "contrib_123",
      "amount": 250,
      "note": "Monthly salary contribution",
      "source": "checking_account",
      "created_at": "2024-01-15T14:30:00Z"
    }
  }
}
```

**Error Response**:
```json
{
  "success": false,
  "error": "Insufficient balance in checking account",
  "code": "INSUFFICIENT_BALANCE"
}
```

**POST /api/savings-goals** - Create New Goal:
```json
{
  "title": "Emergency Fund",
  "description": "Save for unexpected expenses",
  "target_amount": 10000,
  "target_date": "2024-12-31",
  "monthly_contribution": 500,
  "priority": "high",
  "category": "emergency"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "goal_3",
    "title": "Emergency Fund",
    "description": "Save for unexpected expenses",
    "target_amount": 10000,
    "current_amount": 0,
    "target_date": "2024-12-31",
    "monthly_contribution": 500,
    "priority": "high",
    "category": "emergency",
    "is_active": true,
    "is_locked": false,
    "progress_percentage": 0,
    "created_at": "2024-01-15T14:30:00Z"
  }
}
```

### Bills Management System

#### Bills with AI Detection
```http
GET /api/bills
POST /api/bills
POST /api/bills/ai-detect
```
**Purpose**: Manage recurring bills with intelligent detection
**Business Logic**:
- Pattern recognition from transaction history
- Due date prediction based on historical data
- Amount variation analysis for variable bills
- Vendor logo and information enrichment

**AI Detection Process**:
1. Analyze transaction patterns for recurring payments
2. Group similar merchants and amounts
3. Calculate frequency and predict next due date
4. Assign confidence scores for manual review
5. Auto-create bills above confidence threshold

**POST /api/bills** - Create Bill:
```json
{
  "name": "Internet Service",
  "description": "Monthly internet bill",
  "amount": 79.99,
  "due_date": "2024-02-15",
  "category": "utilities",
  "is_recurring": true,
  "is_variable": false,
  "autopay_enabled": true,
  "reminder_days": 3
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "bill_4",
    "name": "Internet Service",
    "description": "Monthly internet bill",
    "amount": 79.99,
    "due_date": "2024-02-15",
    "category": "utilities",
    "is_recurring": true,
    "is_variable": false,
    "autopay_enabled": true,
    "reminder_days": 3,
    "ai_detected": false,
    "confidence_score": null,
    "suggested_optimizations": [],
    "created_at": "2024-01-15T14:30:00Z"
  }
}
```

**Bills Response Model**:
```json
{
  "success": true,
  "data": [
    {
      "id": "bill_1",
      "name": "Electric Bill",
      "vendor": "ConEd",
      "amount": 89.99,
      "due_date": "2024-01-20",
      "category": "utilities",
      "frequency": "monthly",
      "autopay_enabled": true,
      "is_recurring": true,
      "status": "pending",
      "ai_detected": false
    },
    {
      "id": "bill_2",
      "name": "Netflix Subscription",
      "vendor": "Netflix", 
      "amount": 15.99,
      "due_date": "2024-01-25",
      "category": "subscription",
      "frequency": "monthly", 
      "autopay_enabled": true,
      "is_recurring": true,
      "status": "pending",
      "ai_detected": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 5,
    "totalPages": 1
  }
}
```

### Cash Flow Management

#### Predictive Cash Flow Modeling
```http
GET /api/cash-flow/forecast
POST /api/cash-flow/scenarios
```
**Purpose**: Generate financial forecasts and scenario planning
**Business Logic**:
- ML-based income/expense predictions
- Seasonal spending pattern analysis
- Goal impact on cash flow
- Risk assessment for large expenses

**POST /api/cash-flow/scenarios** - Create Scenario:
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

**Response**:
```json
{
  "success": true,
  "data": {
    "scenario_id": "scenario_1",
    "name": "Home Purchase Scenario",
    "impact_summary": {
      "total_cost": 76400,
      "monthly_impact": -1200,
      "emergency_fund_days": 145,
      "goal_delays": ["Emergency Fund: +3 months"]
    },
    "monthly_projections": [
      {
        "month": "2024-08-01",
        "projected_balance": 15240.30,
        "vs_baseline": -52200,
        "risk_level": "medium"
      }
    ]
  }
}
```

**Forecast Response Model**:
```json
{
  "success": true,
  "data": {
    "currentBalance": 5240.30,
    "projectedBalances": [
      {
        "date": "2024-02-01",
        "balance": 4890.45,
        "income": 3500.00,
        "expenses": 2850.85,
        "savingsContributions": 500.00,
        "confidence": 0.87
      }
    ],
    "insights": {
      "riskDays": ["2024-02-28"],
      "surplusDays": ["2024-02-15"],
      "recommendedActions": [
        "Consider reducing dining budget by $100 for February"
      ]
    },
    "scenarios": {
      "best": 6240.30,
      "worst": 3890.45,
      "mostLikely": 4890.45
    }
  }
}
```

### Receipt Management & OCR

#### Intelligent Receipt Processing
```http
POST /api/receipts/upload
GET /api/receipts
POST /api/receipts/:id/create-transaction
```
**Purpose**: Process receipt images with OCR and create transactions
**Business Logic**:
- OCR text extraction with Tesseract.js/AWS Textract
- Machine learning for merchant and amount detection
- Automatic tax calculation and categorization
- Duplicate transaction prevention

**POST /api/receipts/upload** - Upload Receipt:
```json
{
  "image": "base64_encoded_image_data",
  "metadata": {
    "filename": "receipt_2024_01_15.jpg",
    "upload_source": "mobile_app",
    "location": {
      "latitude": 40.7128,
      "longitude": -74.0060
    }
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "receipt_1",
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
          "tax_deductible": false
        }
      ]
    },
    "confidence_score": 0.92,
    "suggested_transaction": {
      "merchant": "Target",
      "amount": 47.85,
      "category": "shopping",
      "tax_deductible": false
    },
    "created_at": "2024-01-15T14:30:00Z"
  }
}
```

**Upload Response**:
```json
{
  "success": true,
  "data": {
    "receiptId": "receipt_uuid",
    "status": "processed",
    "extractedData": {
      "merchant": "Whole Foods Market",
      "date": "2024-01-15",
      "total": 87.43,
      "tax": 6.12,
      "items": [
        {
          "description": "Organic Bananas",
          "amount": 4.99,
          "category": "groceries"
        }
      ],
      "confidence": 0.94
    },
    "suggestedTransaction": {
      "description": "Whole Foods Purchase",
      "amount": 87.43,
      "category": "groceries",
      "subcategory": "organic"
    },
    "imageUrl": "https://storage.example.com/receipts/uuid.jpg"
  }
}
```

### AI Chat Assistant

#### Conversational Financial Assistant
```http
GET /api/chat/conversations
POST /api/chat/messages
GET /api/chat/insights
```
**Purpose**: AI-powered financial guidance and query responses  
**Business Logic**:
- Natural language processing for financial queries
- Contextual awareness of user's financial situation
- Proactive insights based on spending patterns
- Action recommendations with goal alignment

**POST /api/chat/messages** - Send Message:
```json
{
  "message": "How much did I spend on dining out last month?",
  "conversation_id": "conv_123",
  "context": {
    "current_page": "transactions",
    "selected_filters": ["dining"]
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "msg_456",
    "conversation_id": "conv_123",
    "user_message": "How much did I spend on dining out last month?",
    "ai_response": "You spent $385 on dining out in January, which is 23% above your typical $315 monthly average. Your largest dining expense was $67 at Olive Garden. Would you like me to help you set a dining budget for February?",
    "insights": [
      {
        "type": "spending_analysis",
        "category": "dining",
        "amount": 385.00,
        "variance_percentage": 23,
        "recommendation": "Consider setting a monthly dining budget of $350"
      }
    ],
    "suggested_actions": [
      {
        "type": "budget_setup",
        "label": "Set Dining Budget",
        "category": "dining",
        "suggested_amount": 350
      }
    ],
    "timestamp": "2024-01-15T14:30:00Z"
  }
}
```

**Chat Message Response**:
```json
{
  "success": true,
  "data": {
    "messageId": "msg_uuid",
    "response": "Based on your January spending, you spent $385 on dining out, which is 23% over your usual $315 average. Your highest expense was $67 at Olive Garden on the 15th. Would you like me to set up a dining budget alert for February?",
    "insights": [
      {
        "type": "budget_variance",
        "category": "dining",
        "variance": 70.00,
        "percentage": 23
      }
    ],
    "suggestedActions": [
      {
        "type": "set_budget",
        "category": "dining",
        "amount": 350.00,
        "reasoning": "Based on 3-month average with 10% buffer"
      }
    ],
    "relatedQueries": [
      "Show me my top 5 dining expenses",
      "Compare my dining spending to last year"
    ]
  }
}
```

### Financial Products Marketplace

#### Personalized Product Discovery
```http
GET /api/products
GET /api/products/:id
POST /api/products/:id/apply-interest
```
**Purpose**: Curated financial product recommendations
**Business Logic**:
- Credit score-based product matching
- Spending pattern analysis for optimal products
- Real-time rate comparison and updates
- Partner integration for application tracking

**Product Listing Response**:
```json
{
  "success": true,
  "data": {
    "featuredProducts": [
      {
        "id": "prod_uuid",
        "name": "Chase Freedom Unlimited",
        "type": "credit_card",
        "provider": {
          "name": "Chase Bank",
          "logo": "https://...",
          "rating": 4.5
        },
        "personalizedScore": 0.92,
        "keyBenefits": [
          "1.5% cash back on all purchases",
          "No annual fee",
          "$200 sign-up bonus"
        ],
        "estimatedValue": {
          "annualCashback": 245.00,
          "signupBonus": 200.00,
          "totalFirstYearValue": 445.00
        },
        "eligibility": {
          "creditScore": {
            "minimum": 670,
            "userScore": 720,
            "meets": true
          },
          "income": {
            "minimum": 25000,
            "meets": true
          }
        },
        "applicationUrl": "https://partner.chase.com/apply?ref=ankfin",
        "partnerCommission": true
      }
    ],
    "categories": [
      {
        "name": "Credit Cards",
        "count": 23,
        "userEligibleCount": 15
      }
    ]
  }
}
```

**GET /api/products/:id** - Product Detail:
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

**POST /api/products/:id/apply-interest** - Interest Projection:
```json
{
  "amount": 10000,
  "term_months": 12,
  "payment_frequency": "monthly"
}
```

**Response**:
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
    "total_payments": 10425.00,
    "assumptions": {
      "compounding": "monthly",
      "payment_frequency": "monthly"
    },
    "breakdown": [
      {
        "month": 1,
        "payment": 868.75,
        "principal": 833.33,
        "interest": 35.42,
        "balance": 9166.67
      }
    ]
  }
}
```

### Analytics & Insights API

#### Comprehensive Financial Analytics
```http
GET /api/analytics/spending
GET /api/analytics/trends
GET /api/analytics/net-worth
POST /api/analytics/custom-report
```
**Purpose**: Deep financial analytics and custom reporting
**Business Logic**:
- Multi-dimensional spending analysis
- Year-over-year trend comparisons  
- Net worth progression tracking
- Custom report generation with PDF export

**Analytics Response Model**:
```json
{
  "success": true,
  "data": {
    "period": {
      "start": "2024-01-01",
      "end": "2024-01-31",
      "totalSpending": 3245.67,
      "totalIncome": 4500.00,
      "netCashFlow": 1254.33
    },
    "categoryBreakdown": {
      "groceries": {
        "amount": 456.78,
        "percentage": 14.1,
        "trend": "+5%",
        "budgetVariance": -43.22,
        "transactions": 12
      },
      "dining": {
        "amount": 385.45,
        "percentage": 11.9,
        "trend": "+23%",
        "budgetVariance": +85.45,
        "transactions": 18
      }
    },
    "insights": [
      {
        "type": "spending_spike",
        "category": "dining",
        "message": "Dining spending is 23% higher than usual",
        "recommendation": "Consider meal planning to reduce dining expenses",
        "impact": "Could save $70/month with 20% reduction"
      }
    ],
    "monthlyComparison": {
      "previousMonth": {
        "spending": 2890.34,
        "variance": "+12.3%"
      },
      "yearAgo": {
        "spending": 3100.23,
        "variance": "+4.7%"
      }
    }
  }
}
```

### Plaid Integration APIs

#### Bank Connection Management
```http
POST /api/plaid/link-token
POST /api/plaid/exchange-token
GET /api/plaid/accounts
POST /api/plaid/accounts/refresh
DELETE /api/plaid/accounts/:id
```
**Purpose**: Secure bank account integration via Plaid
**Business Logic**:
- OAuth-style bank authentication
- Multi-bank account aggregation
- Real-time transaction synchronization
- Account health monitoring and re-authentication

**Account Connection Flow**:
1. Frontend requests link token
2. User completes Plaid Link flow
3. Frontend exchanges public token for access token
4. Backend stores encrypted access tokens
5. Automatic transaction synchronization begins

### Real-time Features

#### WebSocket Connections
```http
GET /ws/notifications
GET /ws/chat
GET /ws/transactions
```
**Purpose**: Real-time updates for enhanced user experience
**Business Logic**:
- Live transaction notifications from bank feeds
- Real-time chat responses from AI assistant  
- Goal progress updates and milestone celebrations
- Bill payment reminders and due date alerts

**WebSocket Event Types**:
```json
{
  "events": [
    {
      "type": "transaction.created",
      "data": { "transaction": {...} }
    },
    {
      "type": "goal.milestone_reached", 
      "data": { "goalId": "uuid", "milestone": 5000 }
    },
    {
      "type": "bill.due_soon",
      "data": { "billId": "uuid", "daysUntilDue": 3 }
    },
    {
      "type": "chat.message_received",
      "data": { "message": {...}, "response": {...} }
    }
  ]
}
```
      "frequency": "monthly",
      "autopayEnabled": true,
      "autopayAccount": "chase_checking",
      "status": "pending",
      "aiDetected": true,
      "confidenceScore": 0.95,
      "paymentHistory": [
        {
          "date": "2024-01-15",
          "amount": 15.99,
          "method": "auto_debit"
        }
      ],
      "nextDueDate": "2024-03-15",
      "estimatedAmount": 15.99,
      "variability": "fixed",
      "daysToDue": 5,
      "riskFactors": []
    }
  ]
}
```

#### Bill Payment Processing
```http
POST /api/bills/:id/pay
PUT /api/bills/:id/autopay
```
**Purpose**: Process payments and setup automation
**Business Logic**:
- Integration with Plaid for balance verification
- Optimal payment timing for cash flow management
- Payment confirmation tracking
- Late fee calculation and prevention

**POST /api/bills/:id/pay** - Pay Bill Request:
```json
{
  "amount": 79.99,
  "payment_method": "bank_transfer",
  "pay_date": "2024-02-14",
  "account_id": "plaid_account_123",
  "notes": "Monthly internet bill"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "payment_id": "pay_123",
    "bill_id": "bill_456",
    "amount": 79.99,
    "payment_method": "bank_transfer",
    "status": "paid",
    "paid_at": "2024-02-14T09:30:00Z",
    "confirmation_number": "CNF-567890",
    "account_balance": 2345.67
  }
}
```

**PUT /api/bills/:id/autopay** - Setup/Update Autopay:
```json
{
  "autopay_enabled": true,
  "payment_account_id": "plaid_account_123",
  "day_of_month": 15,
  "buffer_days": 3
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "bill_id": "bill_456",
    "autopay_enabled": true,
    "payment_account_id": "plaid_account_123",
    "day_of_month": 15,
    "buffer_days": 3,
    "next_autopay_date": "2024-03-15",
    "updated_at": "2024-01-20T10:00:00Z"
  }
}
```

### Cash Flow Forecasting Engine

#### Forecast Generation
```http
GET /api/cash-flow/forecast?period=monthly&scenarios=base,optimistic,pessimistic
```
**Purpose**: Generate predictive cash flow analysis
**Business Logic**:
- Machine learning models for income/expense prediction
- Seasonal adjustment factors
- Goal impact analysis
- Risk scenario modeling
- Financial runway calculations

**Forecasting Algorithm Components**:
1. **Income Prediction**: Salary patterns, irregular income, investment returns
2. **Expense Prediction**: Fixed bills, variable expenses, seasonal adjustments
3. **Goal Impact**: Savings contributions, milestone targets
4. **Risk Factors**: Large upcoming expenses, income uncertainty
5. **Optimization**: Payment timing, surplus allocation

**Forecast Response Model**:
```json
{
  "success": true,
  "data": {
    "baseScenario": {
      "forecastDate": "2024-03-01",
      "predictedBalance": 4847.50,
      "confidenceLevel": 0.85,
      "incomePrediction": 5000.00,
      "expensePrediction": 3152.50,
      "savingsPrediction": 500.00,
      "runwayDays": 47,
      "breakdownByCategory": {
        "housing": 1200.00,
        "food": 600.00,
        "transportation": 300.00
      }
    },
    "scenarios": {
      "optimistic": { ... },
      "pessimistic": { ... }
    },
    "riskFactors": [
      "Car insurance renewal due ($600)",
      "Variable income from freelancing"
    ],
    "opportunities": [
      "Switch to cheaper phone plan (-$30/month)",
      "Cashback from credit card (+$25)"
    ],
    "recommendations": [
      "Consider building larger emergency fund",
      "Automate savings before expenses"
    ]
  }
}
```

**Frontend Integration**: Replace `CashFlowForecast.list()` in Dashboard and CashFlow pages

---

## Services Architecture

### Service Layer Organization

```javascript
// Core Services
src/services/
├── AuthService.js           # Authentication & JWT handling
├── UserService.js           # User management
├── TransactionService.js    # Transaction operations
├── BillService.js           # Bill management
├── SavingsGoalService.js    # Savings goals
├── ReceiptService.js        # Receipt processing
├── ChatService.js           # AI chat functionality
├── CashFlowService.js       # Forecasting algorithms
├── ProductService.js        # Financial products
├── PlaidService.js          # Plaid API integration
├── NotificationService.js   # Email/SMS notifications
├── AnalyticsService.js      # Data analytics
├── FileService.js           # File upload/storage
├── OCRService.js           # Receipt OCR processing
├── AIService.js            # AI/ML integrations
└── AuditService.js         # Audit logging

// External Integrations
src/integrations/
├── PlaidClient.js          # Plaid API client
├── OpenAIClient.js         # OpenAI API client
├── EmailClient.js          # Email service (SendGrid)
├── StorageClient.js        # Cloud storage (S3/Cloudinary)
├── OCRClient.js            # OCR service integration
└── PaymentClient.js        # Payment processing (future)

// Utils & Helpers
src/utils/
├── validation.js           # Input validation schemas
├── encryption.js           # Data encryption utilities
├── formatting.js           # Data formatting helpers
├── calculations.js         # Financial calculations
├── dateHelpers.js          # Date manipulation
├── errorHelpers.js         # Error handling utilities
├── logger.js               # Winston logger setup
├── cache.js                # Redis cache wrapper
└── constants.js            # Application constants
```

### Key Service Implementations

#### AuthService.js
```javascript
class AuthService {
  async register(userData) { /* User registration logic */ }
  async login(credentials) { /* Authentication logic */ }
  async generateTokens(userId) { /* JWT generation */ }
  async refreshToken(refreshToken) { /* Token refresh */ }
  async forgotPassword(email) { /* Password reset */ }
  async verifyEmail(token) { /* Email verification */ }
  async hashPassword(password) { /* Password hashing */ }
  async validatePassword(password, hash) { /* Password validation */ }
}
```

#### PlaidService.js
```javascript
class PlaidService {
  async createLinkToken(userId) { /* Create Link token */ }
  async exchangePublicToken(publicToken, userId) { /* Exchange tokens */ }
  async getAccounts(itemId) { /* Fetch accounts */ }
  async syncTransactions(itemId) { /* Sync transactions */ }
  async handleWebhook(webhookData) { /* Process webhooks */ }
  async removeItem(itemId) { /* Unlink account */ }
}
```

#### CashFlowService.js
```javascript
class CashFlowService {
  async generateForecast(userId, period) { /* Generate forecast */ }
  async calculateRunway(userId) { /* Calculate financial runway */ }
  async analyzeTrends(userId) { /* Analyze spending trends */ }
  async generateRecommendations(userId) { /* AI recommendations */ }
  async createScenarioAnalysis(userId, scenarios) { /* Scenario planning */ }
}
```

---

## Directory Structure

### Production-Ready File Organization

```
ankfin-backend/
├── .env.example                 # Environment variables template
├── .env.development            # Development environment
├── .env.production             # Production environment
├── .gitignore                  # Git ignore rules
├── .dockerignore               # Docker ignore rules
├── Dockerfile                  # Docker configuration
├── docker-compose.yml          # Docker Compose setup
├── package.json                # Dependencies and scripts
├── package-lock.json           # Exact dependency versions
├── README.md                   # Project documentation
├── jest.config.js              # Jest testing configuration
├── ecosystem.config.js         # PM2 configuration
├── swagger.yml                 # API documentation
└── prisma/
    ├── schema.prisma           # Database schema
    ├── seed.js                 # Database seeding
    └── migrations/             # Database migrations

src/
├── app.js                      # Express app setup
├── server.js                   # Server entry point
├── config/
│   ├── database.js             # Database configuration
│   ├── jwt.js                  # JWT configuration
│   ├── plaid.js                # Plaid configuration
│   ├── cloudinary.js           # File storage config
│   ├── sendgrid.js             # Email configuration
│   └── swagger.js              # Swagger documentation
├── controllers/
│   ├── authController.js       # Authentication endpoints
│   ├── userController.js       # User management
│   ├── transactionController.js # Transaction management
│   ├── billController.js       # Bill management
│   ├── savingsGoalController.js # Savings goals
│   ├── receiptController.js    # Receipt management
│   ├── chatController.js       # Chat functionality
│   ├── cashFlowController.js   # Cash flow forecasting
│   ├── productController.js    # Financial products
│   ├── plaidController.js      # Plaid integration
│   └── analyticsController.js  # Analytics endpoints
├── middleware/
│   ├── auth.js                 # JWT authentication
│   ├── validation.js           # Request validation
│   ├── rateLimit.js           # Rate limiting
│   ├── cors.js                # CORS configuration
│   ├── errorHandler.js        # Global error handling
│   ├── logging.js             # Request logging
│   ├── upload.js              # File upload handling
│   └── security.js            # Security headers
├── models/                     # Prisma models (auto-generated)
├── routes/
│   ├── index.js               # Main router
│   ├── auth.js                # Authentication routes
│   ├── users.js               # User routes
│   ├── transactions.js        # Transaction routes
│   ├── bills.js               # Bill routes
│   ├── savingsGoals.js        # Savings goal routes
│   ├── receipts.js            # Receipt routes
│   ├── chat.js                # Chat routes
│   ├── cashFlow.js            # Cash flow routes
│   ├── products.js            # Product routes
│   ├── plaid.js               # Plaid routes
│   └── analytics.js           # Analytics routes
├── services/                   # Business logic layer (detailed above)
├── integrations/              # External service integrations
├── utils/                     # Utility functions
├── constants/
│   ├── categories.js          # Transaction categories
│   ├── errors.js              # Error codes and messages
│   ├── permissions.js         # User permissions
│   └── settings.js            # App settings
├── jobs/                      # Background jobs
│   ├── syncTransactions.js    # Periodic transaction sync
│   ├── processReceipts.js     # Batch receipt processing
│   ├── generateForecasts.js   # Periodic forecast generation
│   ├── sendReminders.js       # Bill payment reminders
│   └── cleanupData.js         # Data cleanup tasks
└── tests/
    ├── unit/                  # Unit tests
    ├── integration/           # Integration tests
    ├── e2e/                   # End-to-end tests
    ├── fixtures/              # Test data fixtures
    ├── helpers/               # Test helper functions
    └── setup.js               # Test environment setup

logs/                          # Application logs
├── access.log                 # Access logs
├── error.log                  # Error logs
└── application.log            # General application logs

docs/                          # Documentation
├── api/                       # API documentation
├── deployment/                # Deployment guides
├── database/                  # Database documentation
└── architecture/              # Architecture diagrams

scripts/                       # Utility scripts
├── deploy.sh                  # Deployment script
├── backup.sh                  # Database backup script
├── migrate.sh                 # Migration script
└── seed.sh                    # Database seeding script
```

---

## Security & Authentication

### JWT Implementation
```javascript
// JWT Configuration
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const JWT_EXPIRES_IN = '15m';
const JWT_REFRESH_EXPIRES_IN = '7d';

// Token Structure
{
  access_token: {
    userId: "uuid",
    email: "user@example.com",
    role: "user",
    subscription: "premium",
    iat: timestamp,
    exp: timestamp
  },
  refresh_token: {
    userId: "uuid",
    tokenId: "uuid", // For token blacklisting
    iat: timestamp,
    exp: timestamp
  }
}
```

### Security Measures
- **Password Hashing**: bcrypt with salt rounds 12
- **Rate Limiting**: Express rate limiter
- **Input Validation**: Joi/Zod schemas
- **SQL Injection**: Prisma ORM parameterized queries
- **XSS Protection**: Helmet.js security headers
- **CORS**: Configured for frontend domain
- **Data Encryption**: Sensitive data encrypted at rest
- **Audit Logging**: All operations logged
- **Session Management**: Secure JWT handling
- **File Upload**: Type validation, size limits
- **Environment Variables**: Secure secret management

---

## Plaid Integration

### Integration Architecture
```javascript
// Plaid Client Setup
const plaidClient = new PlaidApi({
  clientId: process.env.PLAID_CLIENT_ID,
  secret: process.env.PLAID_SECRET,
  env: PlaidEnvironments[process.env.PLAID_ENV], // sandbox, development, production
});

// Core Plaid Flows
1. Link Creation → Frontend displays Plaid Link
2. Token Exchange → Convert public token to access token
3. Account Fetching → Retrieve linked bank accounts
4. Transaction Sync → Periodic transaction updates
5. Webhook Processing → Real-time notifications
6. Error Handling → Graceful failure recovery
```

### Webhook Handling
```javascript
// Webhook Types to Handle
- TRANSACTIONS: New transactions available
- ITEM_ERROR: Connection issues
- WEBHOOK_UPDATE_ACKNOWLEDGED: Webhook configuration
- TRANSACTIONS_REMOVED: Deleted transactions
- DEFAULT_UPDATE: Account changes
- AUTH_UPDATE: Authentication updates
```

### Data Synchronization Strategy
- **Real-time**: Webhooks for immediate updates
- **Batch**: Scheduled sync every 4-6 hours
- **Manual**: User-triggered refresh
- **Incremental**: Only fetch new/changed data
- **Error Recovery**: Automatic retry with exponential backoff

---

## Deployment & DevOps

### Docker Configuration
```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npx prisma generate
EXPOSE 3000
CMD ["npm", "start"]
```

### Docker Compose
```yaml
# docker-compose.yml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    depends_on:
      - database
      - redis
  
  database:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: ankfin
      POSTGRES_USER: ankfin
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
```

### Environment Variables
```bash
# Production Environment
NODE_ENV=production
PORT=3000

# Database
DATABASE_URL=postgresql://user:pass@host:5432/ankfin

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-refresh-secret

# Plaid
PLAID_CLIENT_ID=your-plaid-client-id
PLAID_SECRET=your-plaid-secret
PLAID_ENV=production

# External Services
SENDGRID_API_KEY=your-sendgrid-key
CLOUDINARY_URL=your-cloudinary-url
OPENAI_API_KEY=your-openai-key

# Security
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100

# Monitoring
SENTRY_DSN=your-sentry-dsn
LOG_LEVEL=info
```

---

## Performance & Monitoring

### Performance Optimizations
- **Database Indexing**: Optimized queries
- **Connection Pooling**: Prisma connection management
- **Response Caching**: Redis for frequently accessed data
- **Pagination**: Limit large dataset responses
- **Background Jobs**: Queue system for heavy operations
- **CDN**: Static asset delivery
- **Compression**: Gzip response compression
- **Load Balancing**: Multiple instance support

### Monitoring Stack
- **Application Monitoring**: Sentry for error tracking
- **Performance Monitoring**: New Relic/DataDog
- **Log Aggregation**: Winston + ELK stack
- **Database Monitoring**: PostgreSQL performance insights
- **API Monitoring**: Response time tracking
- **Uptime Monitoring**: Ping services
- **Business Metrics**: Custom analytics dashboard

### Health Check Endpoints
```javascript
GET /health              # Basic health check
GET /health/detailed     # Detailed system status
GET /health/database     # Database connectivity
GET /health/plaid        # Plaid API status
GET /health/external     # External service status
```

---

## Getting Started

### Installation Commands
```bash
# Clone and setup
git clone <repository-url>
cd ankfin-backend
npm install

# Environment setup
cp .env.example .env
# Edit .env with your configurations

# Database setup
npx prisma generate
npx prisma migrate dev
npx prisma db seed

# Start development server
npm run dev

# Production deployment
npm run build
npm start
```

### Development Scripts
```json
{
  "scripts": {
    "dev": "nodemon src/server.js",
    "start": "node src/server.js",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev",
    "prisma:seed": "node prisma/seed.js",
    "prisma:studio": "prisma studio",
    "lint": "eslint src/",
    "lint:fix": "eslint src/ --fix",
    "docs": "swagger-jsdoc -d docs/swagger.js -o docs/api.json src/**/*.js"
  }
}
```

This comprehensive backend design provides a production-ready foundation for your Ankfin financial management application with all requested features, security best practices, and scalable architecture.
