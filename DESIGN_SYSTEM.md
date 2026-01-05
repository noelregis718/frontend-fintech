# Ankfin Design System & Application Architecture

## Table of Contents

1. [Introduction](#introduction)
2. [Design Philosophy](#design-philosophy)
3. [Design System](#design-system)
   - [Color Palette](#color-palette)
   - [Typography](#typography)
   - [Spacing & Layout](#spacing--layout)
   - [Components Library](#components-library)
   - [Icons & Illustrations](#icons--illustrations)
   - [Motion & Animation](#motion--animation)
4. [Page Architecture & Features](#page-architecture--features)
5. [Data Visualization Standards](#data-visualization-standards)
6. [Accessibility Guidelines](#accessibility-guidelines)
7. [Implementation Roadmap](#implementation-roadmap)

---

## Introduction

Ankfin is a Personal CFO platform that empowers users to take control of their finances through intelligent insights, automated tracking, and AI-powered recommendations. This design system ensures consistency, scalability, and exceptional user experience across the entire application.

### Vision

To create a financial management platform that is:

- **Intuitive**: Zero learning curve, natural workflows
- **Insightful**: Actionable intelligence at every interaction
- **Trustworthy**: Professional, secure, and transparent
- **Delightful**: Engaging without being overwhelming

---

## Design Philosophy

### Core Principles

1. **Clarity First**
   - Financial data should be immediately understandable
   - Avoid jargon; use plain language
   - Visual hierarchy guides users to important information

2. **Progressive Disclosure**
   - Show essential information upfront
   - Detailed data available on demand
   - Context-aware revelations based on user actions

3. **Consistent Patterns**
   - Reusable components across all pages
   - Predictable interactions and navigation
   - Unified visual language

4. **Data Honesty**
   - Display real data, not placeholders
   - Clear indicators for estimates vs. actuals
   - Transparent about data sources and calculations

5. **Emotional Intelligence**
   - Celebrate wins (savings, goal achievements)
   - Supportive tone for overspending
   - Encouraging nudges without being pushy

---

## Design System

### Color Palette

#### Primary Colors

```css
/* Purple (Brand Identity - Primary) */
--primary-500: #A855F7;    /* Light purple accents */
--primary-600: #9333EA;    /* Primary actions, CTAs, main brand color */
--primary-700: #7E22CE;    /* Hover states, pressed states */
--primary-800: #6B21A8;    /* Dark purple for contrast */

/* Purple Shades */
--purple-50: #FAF5FF;      /* Lightest tint for backgrounds */
--purple-100: #F3E8FF;     /* Very light purple */
--purple-200: #E9D5FF;     /* Light purple */
--purple-300: #D8B4FE;     /* Medium light */
--purple-400: #C084FC;     /* Medium */
--purple-500: #A855F7;     /* Base purple */
--purple-600: #9333EA;     /* Primary brand purple */
--purple-700: #7E22CE;     /* Dark purple */
--purple-800: #6B21A8;     /* Darker */
--purple-900: #581C87;     /* Darkest */

/* Accent Colors (Indigo as secondary) */
--accent-indigo-500: #6366F1;
--accent-indigo-600: #4F46E5;
--accent-indigo-700: #4338CA;
```

#### Semantic Colors

```css
/* Success (Income, Positive Growth) */
--success-50: #ECFDF5;
--success-500: #10B981;
--success-600: #059669;
--success-700: #047857;

/* Warning (Alerts, Cautions) */
--warning-50: #FFFBEB;
--warning-500: #F59E0B;
--warning-600: #D97706;

/* Danger (Overspending, Errors) */
--danger-50: #FEF2F2;
--danger-500: #EF4444;
--danger-600: #DC2626;

/* Info (Insights, Tips) */
--info-50: #EFF6FF;
--info-500: #3B82F6;
--info-600: #2563EB;
```

#### Neutral Palette

```css
/* Grayscale for text and backgrounds */
--gray-50: #F9FAFB;      /* Subtle backgrounds */
--gray-100: #F3F4F6;     /* Card backgrounds */
--gray-200: #E5E7EB;     /* Borders */
--gray-300: #D1D5DB;     /* Disabled elements */
--gray-400: #9CA3AF;     /* Placeholders */
--gray-500: #6B7280;     /* Secondary text */
--gray-600: #4B5563;     /* Body text */
--gray-700: #374151;     /* Headings */
--gray-900: #111827;     /* Primary text */

/* Background Tint */
--background: rgba(191, 196, 216, 0.1);  /* Subtle blue-gray tint */
```

#### Financial Data Colors

```css
/* Income/Credits */
--income: #10B981;       /* Green */
--credit: #3B82F6;       /* Blue */

/* Expenses/Debits */
--expense: #EF4444;      /* Red */
--debit: #F97316;        /* Orange */

/* Transfers */
--transfer: #8B5CF6;     /* Purple */

/* Savings */
--savings: #06B6D4;      /* Cyan */

/* Investments */
--investment: #14B8A6;   /* Teal */
```

### Typography

#### Font Family

```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```

#### Type Scale

```css
/* Headings */
--h1: 2.25rem (36px);    font-weight: 700; line-height: 2.5rem;
--h2: 1.875rem (30px);   font-weight: 700; line-height: 2.25rem;
--h3: 1.5rem (24px);     font-weight: 600; line-height: 2rem;
--h4: 1.25rem (20px);    font-weight: 600; line-height: 1.75rem;
--h5: 1.125rem (18px);   font-weight: 600; line-height: 1.75rem;
--h6: 1rem (16px);       font-weight: 600; line-height: 1.5rem;

/* Body Text */
--text-lg: 1.125rem (18px);   font-weight: 400; line-height: 1.75rem;
--text-base: 1rem (16px);     font-weight: 400; line-height: 1.5rem;
--text-sm: 0.875rem (14px);   font-weight: 400; line-height: 1.25rem;
--text-xs: 0.75rem (12px);    font-weight: 400; line-height: 1rem;

/* Special */
--text-display: 3rem (48px);     font-weight: 800; /* Hero text */
--text-subtitle: 1rem (16px);    font-weight: 500; /* Subtitles */
--text-caption: 0.75rem (12px);  font-weight: 500; /* Labels */
```

#### Usage Guidelines

- **Headings**: Page titles (H1), Section titles (H2), Subsections (H3)
- **Body**: Main content (text-base), Secondary info (text-sm)
- **Labels**: Form labels (text-sm), Badges (text-xs)
- **Numbers**: Financial amounts should be bold (font-weight: 600/700)

### Spacing & Layout

#### Spacing Scale (Tailwind Standard)

```css
0:    0px
0.5:  2px
1:    4px
2:    8px
3:    12px
4:    16px
5:    20px
6:    24px
8:    32px
10:   40px
12:   48px
16:   64px
20:   80px
24:   96px
```

#### Grid System

```css
/* Page Container */
max-width: 1400px (2xl)
padding: 2rem (32px)

/* Responsive Grid */
- Mobile: 1 column
- Tablet (768px): 2 columns
- Desktop (1024px): 3-4 columns
- Large (1400px): Up to 4-6 columns
```

#### Component Spacing

- Card padding: `p-6` (24px)
- Card gap: `gap-6` (24px)
- Section spacing: `mb-8` (32px)
- Element spacing: `gap-4` (16px)

### Components Library

#### Cards

**Purpose**: Primary container for information groupings

```jsx
// Standard Card
<Card className="border-0 shadow-lg hover:shadow-xl transition-all">
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    {/* Content */}
  </CardContent>
</Card>

// Gradient Card (for highlights)
<Card className="bg-gradient-to-br from-purple-600 to-indigo-600 text-white">
  {/* Content */}
</Card>
```

**States**:

- Default: `shadow-lg`
- Hover: `hover:shadow-xl`
- Active: `ring-2 ring-primary`
- Disabled: `opacity-50 cursor-not-allowed`

#### Buttons

```jsx
// Primary Action
<Button className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700">
  Action
</Button>

// Secondary
<Button variant="outline">
  Secondary
</Button>

// Ghost (icon buttons)
<Button variant="ghost" size="icon">
  <Icon />
</Button>

// Destructive
<Button variant="destructive">
  Delete
</Button>
```

**Sizes**:

- Small: `h-8 px-3 text-sm`
- Default: `h-10 px-4`
- Large: `h-12 px-6 text-lg`

#### Badges

```jsx
// Status Badges
<Badge variant="success">Active</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="destructive">Overdue</Badge>
<Badge variant="default">Default</Badge>

// Category Badges
<Badge className="bg-purple-100 text-purple-700">Shopping</Badge>
<Badge className="bg-green-100 text-green-700">Income</Badge>
```

#### Input Fields

```jsx
<div className="space-y-2">
  <Label htmlFor="input">Label</Label>
  <Input 
    id="input"
    type="text" 
    placeholder="Placeholder"
    className="border-gray-300 focus:ring-2 focus:ring-purple-600"
  />
  <p className="text-xs text-gray-500">Helper text</p>
</div>
```

**States**:

- Default: `border-gray-300`
- Focus: `ring-2 ring-purple-600 border-transparent`
- Error: `border-red-500 focus:ring-red-600`
- Disabled: `bg-gray-100 cursor-not-allowed`

#### Charts & Visualizations

```jsx
// Standard Chart Container
<Card>
  <CardHeader>
    <CardTitle>Chart Title</CardTitle>
  </CardHeader>
  <CardContent>
    <ResponsiveContainer width="100%" height={300}>
      {/* Chart Component */}
    </ResponsiveContainer>
  </CardContent>
</Card>
```

**Chart Types**:

- Line Chart: Trends over time
- Bar Chart: Category comparisons
- Donut/Pie Chart: Percentage breakdowns
- Radial Chart: Goal progress
- Area Chart: Cash flow projections

### Icons & Illustrations

#### Icon System (Lucide Icons)

**Categories**:

```jsx
// Financial
<DollarSign />     // Money, transactions
<Wallet />         // Accounts, balance
<CreditCard />     // Cards, payments
<Receipt />        // Receipts, invoices
<Target />         // Goals, targets
<TrendingUp />     // Growth, analytics
<TrendingDown />   // Decline, expenses

// Actions
<Plus />           // Add
<Edit />           // Edit
<Trash />          // Delete
<RefreshCw />      // Refresh
<Download />       // Export
<Upload />         // Import

// Navigation
<LayoutDashboard /> // Dashboard
<BarChart3 />      // Analytics
<MessageSquare />  // Chat
<User />           // Profile
<Settings />       // Settings

// Status
<CheckCircle />    // Success
<AlertCircle />    // Warning
<XCircle />        // Error
<Info />           // Information
<Loader2 />        // Loading
```

**Usage Guidelines**:

- Icon size: `w-4 h-4` (16px) for inline, `w-5 h-5` (20px) for buttons
- Always pair with text labels for clarity
- Use consistent icons for same actions across app

### Motion & Animation

#### Animation Principles

1. **Purpose**: Every animation should serve a purpose (feedback, guidance, delight)
2. **Performance**: Use `transform` and `opacity` for smooth 60fps animations
3. **Duration**: Quick interactions (150-250ms), Transitions (300-400ms), Complex (500ms)
4. **Easing**: Natural motion with easing functions

#### Framer Motion Patterns

```jsx
// Fade In
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  transition={{ duration: 0.3 }}
>

// Slide Up
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.4 }}
>

// Stagger Children
<motion.div
  initial="hidden"
  animate="visible"
  variants={{
    visible: { transition: { staggerChildren: 0.1 } }
  }}
>

// Scale (for emphasis)
<motion.div
  whileHover={{ scale: 1.02 }}
  whileTap={{ scale: 0.98 }}
>
```

#### Loading States

```jsx
<div className="flex items-center justify-center">
  <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
</div>
```

---

## Page Architecture & Features

### 🏠 Dashboard (Home)

**Route**: `/app`  
**Purpose**: Central command center providing a comprehensive overview of the user's financial health at a glance.

#### Key Features

1. **Dynamic Greeting & Quick Stats**
   - Personalized welcome with time-based greeting
   - Key metrics: Total Balance, Monthly Income, Monthly Expenses, Net Savings
   - Visual indicators for positive/negative trends
   - Show/hide balance toggle for privacy

2. **Financial Health Score**
   - 0-100 score based on multiple factors (debt ratio, savings rate, bill payment history)
   - Visual gauge with color coding (red/yellow/green)
   - Breakdown of score components
   - Actionable tips to improve score

3. **Cash Flow Snapshot**
   - 30-day income vs. expenses visualization
   - Week-over-week comparison
   - Projected balance for next 7/14/30 days
   - Alert for potential overdrafts

4. **Smart Insights & Nudges**
   - AI-powered spending anomalies ("You spent 40% more on dining this week")
   - Bill payment reminders (upcoming due dates)
   - Goal progress updates ("You're 80% to your vacation fund!")
   - Savings opportunities ("Cancel unused subscriptions")

5. **Recent Transactions Feed**
   - Last 10 transactions with categorization
   - Quick filters (Income, Expenses, Pending)
   - Inline editing (category, notes)
   - Jump to full transaction history

6. **Budget Progress Rings**
   - Top 3-5 spending categories with circular progress
   - Percentage spent vs. budget
   - Color-coded warnings (< 75% green, 75-90% yellow, > 90% red)
   - Click to view category details

7. **Goals Overview**
   - Top 3 active goals with progress bars
   - Estimated completion dates
   - Quick contribution action
   - Motivational milestones

8. **Your Card (Virtual Card)**
   - Display linked account card
   - Quick balance view
   - Top-up and withdraw actions
   - Recent card transactions

9. **Quick Actions**
   - Add Transaction
   - Create Goal
   - Message AI Assistant
   - View Analytics
   - Manage Budget

#### Layout Structure

```
[Greeting Banner]
[4-Column Financial Metrics Cards]
[2-Column: Transactions Graph (66%) | Budget Summary (33%)]
[3-Column: Recent Transactions (40%) | Goals (30%) | Insights (30%)]
[Quick Actions Bar]
```

---

### 💬 AI Assistant

**Route**: `/chat` (Legacy), `/copilot-chat` (New CopilotKit)  
**Purpose**: Conversational AI that helps users understand finances, get insights, and take actions through natural language.

#### Key Features

1. **Natural Language Queries**
   - "How much did I spend on groceries last month?"
   - "Am I on track to meet my vacation savings goal?"
   - "Show me all transactions over $100 this week"
   - "What are my recurring subscriptions?"

2. **Contextual Financial Advice**
   - Personalized recommendations based on spending patterns
   - Debt payoff strategies
   - Investment suggestions
   - Tax optimization tips

3. **Action Execution**
   - Create transactions from chat
   - Set up savings goals
   - Categorize transactions in bulk
   - Create/modify budgets

4. **Insight Generation**
   - Spending trend analysis
   - Category breakdowns
   - Merchant analysis
   - Forecast explanations

5. **Receipt Analysis**
   - Upload receipt images via chat
   - AI extracts transaction details
   - Auto-categorize and save

6. **Multi-turn Conversations**
   - Maintain context across messages
   - Follow-up questions
   - Clarification requests
   - Conversation history

7. **Proactive Nudges**
   - Weekly spending summary
   - Bill payment reminders
   - Goal check-ins
   - Unusual activity alerts

#### Chat Interface Components

```
[Fixed Chat Header: "Financial Assistant"]
[Scrollable Message Area]
  - User messages (right, purple bubble)
  - AI messages (left, gray bubble)
  - Data visualizations inline
  - Action buttons (Create Goal, View Transaction)
[Input Bar: Text + Voice + Attachments]
[Suggested Prompts (empty state)]
```

---

### 📊 Cash Flow

**Route**: `/cash-flow`  
**Purpose**: Visualize money movement over time with predictive insights to help users plan ahead.

#### Key Features

1. **Interactive Timeline**
   - 3/6/12 month view toggle
   - Daily/Weekly/Monthly granularity
   - Zoom and pan controls
   - Highlight specific date ranges

2. **Income vs. Expenses Chart**
   - Dual-axis area chart
   - Color-coded (green for income, red for expenses)
   - Net cash flow line
   - Cumulative balance overlay

3. **Forecast Projection**
   - AI-powered 30/60/90 day forecast
   - Confidence intervals (best/worst/likely scenarios)
   - Incorporate upcoming bills and income
   - Goal contribution impact simulation

4. **Recurring Cash Flows**
   - Detected recurring income (salary, freelance)
   - Recurring expenses (rent, subscriptions)
   - Frequency and amount tracking
   - Edit or confirm recurring patterns

5. **Bill Calendar Integration**
   - Upcoming bill due dates plotted on timeline
   - Payment status indicators
   - Auto-pay settings
   - Bill impact on cash flow

6. **Goal Impact Simulator**
   - "What if" scenarios: "What if I save $500/month?"
   - Goal contribution slider
   - Real-time forecast adjustment
   - Trade-off analysis

7. **Category Breakdown**
   - Pie chart of spending by category
   - Trend arrows (up/down vs. previous period)
   - Top merchants per category
   - Drill-down to transactions

8. **Alerts & Recommendations**
   - Low balance warnings
   - Optimal savings opportunities
   - Bill payment reminders
   - Spending anomaly detection

#### Layout Structure

```
[Time Period Selector + Refresh]
[Hero Cash Flow Chart (full width, 400px height)]
[3-Column: Forecast Card | Recurring Items | Bill Calendar]
[Category Breakdown (half width) | Top Merchants (half width)]
[Alerts & Recommendations Cards]
```

---

### 💰 Budget

**Route**: `/budget` or `/budget-dashboard`  
**Purpose**: Help users set spending limits, track progress, and stay within financial boundaries.

#### Key Features

1. **Budget Overview Dashboard**
   - Total monthly budget vs. actual spending
   - Overall progress gauge (speedometer visualization)
   - Days remaining in month
   - Projected end-of-month status

2. **Category-wise Budget Cards**
   - Each category as a card (Groceries, Dining, Entertainment, etc.)
   - Circular progress indicator
   - Amount spent / Amount budgeted
   - Percentage used with color coding
   - Quick edit budget amount

3. **Smart Budget Suggestions**
   - AI-recommended budgets based on historical spending
   - Seasonal adjustments (higher heating in winter)
   - Peer comparisons (optional, anonymized)
   - Zero-based budgeting templates

4. **Budget vs. Actual Trend**
   - Line chart showing planned vs. actual over time
   - Identify consistent over/under spending
   - Monthly comparison
   - Year-over-year trends

5. **Flexible Budget Types**
   - Fixed budgets (set amount)
   - Percentage-based (% of income)
   - Rollover budgets (unused amount carries over)
   - Needs vs. Wants allocation

6. **Alerts & Notifications**
   - 75% spent notification
   - 90% spent warning
   - Budget exceeded alert
   - Mid-month check-in

7. **Budget Templates**
   - 50/30/20 rule (Needs/Wants/Savings)
   - 80/20 rule
   - Custom templates
   - Import from preset categories

8. **Category Insights**
   - Historical spending patterns
   - Average monthly spend
   - Highest/lowest months
   - Recommendations to optimize

9. **Collaborative Budgets (Future)**
   - Shared household budgets
   - Multi-user access
   - Approval workflows

#### Layout Structure

```
[Budget Health Speedometer (center, large)]
[Time Period + Total Budget Card]
[Grid of Category Budget Cards (4 columns, responsive)]
[Trend Chart: Budget vs. Actual]
[Smart Recommendations Sidebar]
```

---

### 💵 Bills Manager

**Route**: `/bills`  
**Purpose**: Never miss a payment with automated bill tracking, reminders, and auto-pay management.

#### Key Features

1. **Bill Dashboard**
   - Total bills due this month
   - Upcoming bills (next 7 days)
   - Overdue bills (urgent)
   - Average monthly bill amount

2. **Bill List View**
   - Sortable table: Name, Amount, Due Date, Status, Auto-Pay
   - Filter by: Status (Paid/Pending/Overdue), Category, Frequency
   - Bulk actions (mark as paid, delete)
   - Quick edit inline

3. **Bill Calendar**
   - Monthly calendar view
   - Bills plotted on due dates
   - Color-coded by status
   - Click to view/edit details

4. **Add/Edit Bill Form**
   - Bill name and merchant
   - Amount (fixed or variable)
   - Due date and frequency (one-time, weekly, monthly, yearly)
   - Category and tags
   - Auto-pay toggle
   - Notification preferences

5. **Auto-Pay Integration**
   - Link to bank accounts
   - Schedule automatic payments
   - Payment confirmation notifications
   - Failed payment alerts

6. **Bill Reminders**
   - Customizable reminder timing (3/7/14 days before)
   - Email and push notifications
   - SMS reminders (premium feature)
   - In-app notification center

7. **Bill History**
   - Payment history per bill
   - Amount fluctuations over time
   - Total paid year-to-date
   - Export to CSV/PDF

8. **Smart Bill Detection**
   - Auto-detect recurring transactions as bills
   - Suggest adding as bill with pre-filled data
   - Confirmation workflow

9. **Bill Splitting (Roommates/Family)**
   - Split bill among multiple users
   - Track who owes what
   - Payment requests
   - Settlement tracking

10. **Bill Analytics**
    - Total monthly bills trend
    - Category breakdown
    - Compare to budget
    - Savings opportunities (lower plans, cancel unused)

#### Layout Structure

```
[4-Column Metric Cards: Total Due | Upcoming | Overdue | Avg Monthly]
[Tab Navigation: List View | Calendar View | Analytics]
[Filter Bar + Search + Add Bill Button]
[Main Content Area: Table or Calendar]
[Bill Details Sidebar/Modal (on click)]
```

---

### 🎯 Goal Buckets

**Route**: `/goals`  
**Purpose**: Set, track, and achieve financial goals with intelligent contribution suggestions and progress tracking.

#### Key Features

1. **Goals Overview**
   - Total goals
   - Total saved across all goals
   - Total target amount
   - Overall completion percentage

2. **Goal Cards Grid**
   - Each goal as a visual card
   - Goal icon/emoji
   - Progress bar or circular indicator
   - Amount saved / Target amount
   - Estimated completion date
   - Priority badge

3. **Goal Types**
   - Savings goals (Emergency fund, Vacation, Down payment)
   - Debt payoff goals (Credit card, Student loan)
   - Investment goals (Retirement, Portfolio growth)
   - Spending goals (Limit dining out)

4. **Goal Creation Wizard**
   - Goal name and description
   - Target amount
   - Target date
   - Priority (High/Medium/Low)
   - Goal image/icon selection
   - Link to dedicated account (optional)

5. **Smart Contribution Engine**
   - AI-suggested contribution amount
   - Based on cash flow analysis
   - Adjust for bill payments and expenses
   - Optimize across multiple goals

6. **Manual Contributions**
   - Quick contribute button
   - One-time or recurring contributions
   - Link to transaction (mark transaction as goal contribution)
   - Contribution history

7. **Goal Milestones**
   - Celebrate 25%, 50%, 75%, 100% completion
   - Visual confetti or animation
   - Share achievements (optional social)
   - Rewards/badges for consistency

8. **Goal Analytics**
   - Progress over time chart
   - Contribution frequency
   - Average monthly contribution
   - Projected vs. actual progress

9. **Goal Prioritization**
   - Reorder goals by priority
   - Visual ranking system
   - Contribution allocation based on priority
   - "Snowball" vs. "Avalanche" method for debt goals

10. **Goal Sharing (Future)**
    - Shared goals with partner/family
    - Group contributions
    - Progress tracking for all participants

11. **Goal Templates**
    - Emergency fund (3-6 months expenses)
    - Retirement (age-based targets)
    - Home down payment (20% of target price)
    - Vacation (destination-based budgets)

#### Layout Structure

```
[Goals Summary Cards (4 columns)]
[Filter + Sort + Add Goal Button]
[Grid of Goal Cards (3 columns, responsive)]
[Goal Details Modal: Progress Chart, Milestones, Contribution Form]
[Smart Suggestion Sidebar: "Contribute $150 to reach emergency fund by Dec"]
```

---

### 📝 Receipt Capture

**Route**: `/receipts`  
**Purpose**: Digitize and organize physical receipts with OCR technology for expense tracking and tax purposes.

#### Key Features

1. **Receipt Upload**
   - Camera capture (mobile)
   - File upload (desktop)
   - Drag & drop interface
   - Bulk upload support

2. **OCR Processing**
   - Auto-extract: Merchant, Date, Total, Line items
   - Category prediction
   - Tax amount detection
   - Payment method identification

3. **Receipt Gallery**
   - Grid view of receipt thumbnails
   - List view with details
   - Filter by: Date, Merchant, Category, Amount range
   - Search by merchant or item

4. **Receipt Details View**
   - Full receipt image with zoom
   - Extracted data fields (editable)
   - Link to transaction
   - Tag as tax-deductible
   - Add notes

5. **Manual Entry Option**
   - For poor quality images or manual records
   - All fields editable
   - No image required

6. **Receipt Organization**
   - Folders/categories
   - Tags and labels
   - Star/favorite important receipts
   - Archive old receipts

7. **Tax Deduction Tracking**
   - Mark receipts as tax-deductible
   - Category-wise deduction summary
   - Export tax report (by category, date range)
   - IRS-compliant documentation

8. **Receipt Analytics**
   - Total expenses by merchant
   - Spending trends from receipts
   - Compare receipt vs. bank transactions
   - Identify missing receipts

9. **Receipt Sharing**
   - Email receipt to accountant
   - Share with expense report
   - Generate PDF summaries

10. **Cloud Storage Integration**
    - Auto-backup to cloud
    - Cross-device sync
    - Long-term archival

#### Layout Structure

```
[Upload Area: Camera + File Upload]
[Filter Bar + Search]
[Grid View: Receipt Thumbnails (4 columns)]
[Receipt Detail Modal: Image + Extracted Data Form]
[Tax Summary Sidebar: Total Deductible, By Category]
```

---

### 📈 Analytics

**Route**: `/analytics` or `/new-analytics`  
**Purpose**: Deep dive into spending patterns, trends, and financial behavior with comprehensive visualizations.

#### Key Features

1. **Spending Overview**
   - Total spending by time period
   - Income vs. expenses comparison
   - Net savings/loss
   - Average daily/weekly/monthly spend

2. **Category Analysis**
   - Pie/Donut chart of spending by category
   - Category trends over time
   - Top 3 growing categories
   - Comparison to previous period

3. **Merchant Analysis**
   - Top merchants by spend
   - Visit frequency
   - Average transaction amount per merchant
   - Merchant trend over time

4. **Time-based Trends**
   - Spending by day of week
   - Spending by time of day
   - Monthly trends (year-over-year)
   - Seasonal patterns

5. **Income Analysis**
   - Income sources breakdown
   - Income stability score
   - Month-to-month income variance
   - Predicted next income date

6. **Savings Rate**
   - Monthly savings rate (%)
   - Savings trend over time
   - Goal: Reach X% savings rate
   - Comparison to recommended rates

7. **Debt Analysis**
   - Total debt overview
   - Debt-to-income ratio
   - Interest paid tracking
   - Debt payoff projections

8. **Net Worth Tracker**
   - Assets (accounts, investments)
   - Liabilities (loans, credit cards)
   - Net worth calculation
   - Net worth trend over time

9. **Custom Reports**
   - Build custom date ranges
   - Select specific categories
   - Compare multiple periods
   - Export to Excel/PDF

10. **Spending Heatmap**
    - Calendar heatmap of daily spending
    - Identify high-spend days
    - Pattern recognition

11. **Budget Performance**
    - Actual vs. budget by category
    - Budget adherence score
    - Best/worst performing categories

12. **Financial Health Score Breakdown**
    - Score components explanation
    - Improvement recommendations
    - Track score over time

#### Layout Structure

```
[Time Period Selector + Export Button]
[KPI Cards: Total Spend | Income | Savings | Net Worth]
[2-Column: Category Pie Chart | Time Trend Line Chart]
[Merchant Table + Top Merchants Bar Chart]
[Spending Heatmap Calendar]
[Custom Report Builder Section]
```

---

### 💳 Transactions

**Route**: `/transactions`  
**Purpose**: Comprehensive transaction management with advanced filtering, search, and categorization.

#### Key Features

1. **Transaction List**
   - Paginated table view
   - Columns: Date, Description, Category, Amount, Account, Status
   - Sortable columns
   - Bulk selection for actions

2. **Advanced Search & Filters**
   - Date range picker
   - Amount range slider
   - Category multi-select
   - Merchant search
   - Account filter
   - Transaction type (debit/credit/transfer)
   - Status filter (pending/posted)

3. **Transaction Details**
   - Expandable rows or modal
   - Full transaction metadata
   - Edit category, tags, notes
   - Split transaction (multiple categories)
   - Link to receipt
   - Mark as tax-deductible

4. **Manual Transaction Entry**
   - Quick add button
   - Form: Date, Amount, Description, Category, Account
   - Recurring transaction option

5. **Transaction Categorization**
   - Auto-categorization with AI
   - Manual override
   - Bulk re-categorize
   - Category rules (all Starbucks → Dining)

6. **Transaction Splitting**
   - Split single transaction into multiple categories
   - Percentage or fixed amount splits
   - Use case: Grocery bill (food + household items)

7. **Duplicate Detection**
   - Auto-detect potential duplicates
   - Manual vs. bank sync duplicates
   - Merge or keep separate

8. **Transaction Tags**
   - Custom tags (Business, Personal, Reimbursable)
   - Multi-tag support
   - Filter by tags

9. **Transaction Notes**
   - Add personal notes to transactions
   - Searchable
   - Useful for expense reports

10. **Export Transactions**
    - Export filtered results to CSV/Excel
    - PDF statements
    - Custom date ranges

11. **Transaction Trends**
    - Mini charts within transaction list
    - Spending trend for selected category
    - Compare to previous period

12. **Recurring Transaction Management**
    - Detect recurring patterns
    - Mark as recurring
    - Edit future occurrences

#### Layout Structure

```
[Search Bar + Advanced Filter Button]
[Filter Chips (Applied Filters) + Clear All]
[Action Bar: Add Transaction, Export, Bulk Actions]
[Transaction Table (Responsive, Mobile = Cards)]
[Pagination Controls]
[Transaction Detail Sidebar/Modal]
```

---

### 🏦 Plaid Accounts

**Route**: `/plaid-accounts`  
**Purpose**: Manage connected bank accounts, credit cards, and investment accounts through Plaid integration.

#### Key Features

1. **Connected Accounts List**
   - All linked accounts displayed
   - Institution name and logo
   - Account type (checking, savings, credit, investment)
   - Current balance
   - Last synced timestamp
   - Account status (active, needs re-auth, error)

2. **Add New Account**
   - Plaid Link integration
   - Search for institution
   - Secure authentication
   - Multi-factor auth support
   - Select accounts to link

3. **Account Details**
   - Account number (masked)
   - Routing number
   - Account holder name
   - Available balance vs. current balance
   - Transaction history (from Plaid)

4. **Sync Management**
   - Manual sync button
   - Auto-sync settings (daily, weekly)
   - Last sync status
   - Sync errors and resolution

5. **Re-authentication**
   - Handle expired credentials
   - Update login info through Plaid
   - Notification for re-auth needed

6. **Disconnect Account**
   - Remove account from app
   - Keep historical data option
   - Confirmation dialog

7. **Account Grouping**
   - Group by institution
   - Group by account type
   - Custom groups (Checking Accounts, Savings Accounts)

8. **Balance Tracking**
   - Historical balance chart
   - Balance alerts (low balance, overdraft)
   - Compare across accounts

9. **Institution Status**
   - Plaid institution status
   - Outage notifications
   - Known issues display

10. **Multi-Account Insights**
    - Total balance across all accounts
    - Total credit available
    - Net worth calculation
    - Account diversification

#### Layout Structure

```
[Add Account Button (Prominent)]
[Total Balance Cards (All Accounts)]
[Account Cards Grid (Institution logo, Account name, Balance, Status)]
[Account Details Modal: Balance chart, Transactions, Settings]
[Sync Status Indicator (Global)]
```

---

### 🧾 Taxes (Premium Feature)

**Route**: `/taxes`  
**Purpose**: Simplify tax preparation with automated deduction tracking and categorization.

#### Key Features

1. **Tax Year Overview**
   - Select tax year
   - Total deductible expenses
   - Estimated tax savings
   - Deduction categories breakdown

2. **Deductible Transactions**
   - Auto-tagged deductible transactions
   - Manual tagging option
   - Filter by IRS category (Home Office, Mileage, Meals, etc.)
   - Supporting receipts linked

3. **Mileage Tracking**
   - Log business miles
   - Auto-calculate deduction (IRS rate)
   - Trip start/end location
   - Purpose notes

4. **Category Mapping**
   - Map app categories to IRS categories
   - Pre-configured mappings
   - Custom rules

5. **Tax Document Upload**
   - Upload W-2, 1099, receipts
   - OCR extraction
   - Organize by tax year

6. **Export for Tax Software**
   - Export deductions to CSV
   - TurboTax/H&R Block format support
   - PDF summary report

7. **Tax Planning**
   - Estimated quarterly taxes (self-employed)
   - Tax liability projection
   - Deduction maximization tips

8. **Audit Trail**
   - Comprehensive transaction records
   - Receipt backups
   - Notes and justifications

#### Layout Structure

```
[Tax Year Selector]
[Summary Cards: Total Deductions | Estimated Savings | Documents]
[Category Breakdown Table]
[Deductible Transactions List (with receipts)]
[Export Button + Tax Checklist]
```

---

### 👤 User Profile

**Route**: `/user`  
**Purpose**: Manage personal information, app settings, subscription, and security.

#### Key Features

1. **Profile Information**
   - Profile picture upload
   - Name, email, phone
   - Date of birth
   - Financial profile (income, dependents, goals)

2. **Account Settings**
   - Email notifications (bills, insights, goals)
   - Push notifications
   - SMS alerts (premium)
   - Marketing preferences

3. **Security Settings**
   - Change password
   - Two-factor authentication (2FA)
   - Biometric login (fingerprint, Face ID)
   - Active sessions management
   - Login history

4. **Subscription Management**
   - Current plan (Free, Premium, Pro)
   - Plan features comparison
   - Upgrade/downgrade options
   - Billing history
   - Payment method

5. **Privacy Settings**
   - Data sharing preferences
   - Export personal data
   - Delete account

6. **App Preferences**
   - Currency format
   - Date format
   - Theme (Light/Dark mode - future)
   - Language selection

7. **Connected Apps & Services**
   - Plaid accounts
   - Stripe integration
   - Third-party integrations

8. **Support & Help**
   - FAQ and knowledge base
   - Contact support
   - Feature requests
   - Report a bug

9. **Referral Program**
   - Referral link
   - Invite friends
   - Earn credits/rewards

#### Layout Structure

```
[Profile Header: Avatar + Name + Plan Badge]
[Tab Navigation: Profile | Settings | Security | Billing | Privacy]
[Form Sections within each tab]
[Save Changes Button (Sticky bottom)]
```

---

### 🚀 Upgrade (Pricing)

**Route**: `/upgrade`  
**Purpose**: Showcase premium features and subscription plans to encourage upgrades.

#### Key Features

1. **Plan Comparison Table**
   - Free, Premium, Pro plans
   - Feature-by-feature comparison
   - Highlight unique features
   - Most popular badge

2. **Pricing Cards**
   - Monthly and annual pricing
   - Annual discount display
   - "Start Free Trial" CTA
   - Money-back guarantee

3. **Feature Highlights**
   - Premium features with icons
   - Use cases and benefits
   - Testimonials/reviews

4. **FAQ Section**
   - Common upgrade questions
   - Billing and cancellation info
   - Refund policy

5. **Upgrade Flow**
   - Select plan
   - Payment method (Stripe)
   - Confirmation and activation
   - Onboarding for new premium features

#### Layout Structure

```
[Hero: "Unlock Premium Features"]
[Pricing Cards (3 plans side-by-side)]
[Feature Comparison Table]
[Testimonials Carousel]
[FAQ Accordion]
[Footer CTA: Start Premium Trial]
```

---

### 📄 Legal Pages

**Routes**: `/about`, `/privacy`, `/terms`, `/security`  
**Purpose**: Provide transparency and legal compliance.

#### Key Features

1. **About Page**
   - Company mission and vision
   - Team introduction
   - Product roadmap
   - Contact information

2. **Privacy Policy**
   - Data collection practices
   - Data usage and sharing
   - User rights (GDPR, CCPA)
   - Cookie policy

3. **Terms of Service**
   - User agreement
   - Service limitations
   - Liability disclaimers
   - Termination conditions

4. **Security Page**
   - Data encryption practices
   - Security certifications
   - Plaid security info
   - Incident response

#### Layout Structure

```
[Page Title + Last Updated Date]
[Table of Contents (Sticky sidebar)]
[Content Sections]
[Contact Support CTA]
```

---

## Data Visualization Standards

### Chart Color Palette

```css
/* Income & Positive */
--chart-income: #10B981;
--chart-savings: #06B6D4;
--chart-investment: #14B8A6;

/* Expenses & Negative */
--chart-expense: #EF4444;
--chart-bills: #F97316;
--chart-debt: #DC2626;

/* Neutral/Transfer */
--chart-transfer: #8B5CF6;
--chart-other: #6B7280;

/* Categories (use in sequence) */
--chart-1: #3B82F6;   /* Blue */
--chart-2: #8B5CF6;   /* Purple */
--chart-3: #EC4899;   /* Pink */
--chart-4: #10B981;   /* Green */
--chart-5: #F59E0B;   /* Amber */
--chart-6: #06B6D4;   /* Cyan */
--chart-7: #EF4444;   /* Red */
--chart-8: #14B8A6;   /* Teal */
```

### Chart Types & Usage

1. **Line Chart**: Time-series data (cash flow, balance over time)
2. **Bar Chart**: Comparisons (category spending, month-to-month)
3. **Donut/Pie Chart**: Percentage breakdowns (category allocation)
4. **Area Chart**: Cumulative data (net worth growth)
5. **Radial/Circular Progress**: Goal progress, budget utilization
6. **Heatmap**: Calendar spending patterns
7. **Gauge/Speedometer**: Overall scores (financial health, budget status)

### Chart Best Practices

- **Tooltips**: Always show detailed data on hover
- **Legends**: Clearly labeled, interactive (click to toggle)
- **Axes**: Labeled with units ($, %, etc.)
- **Responsive**: Charts adapt to screen size
- **Accessibility**: Use patterns in addition to colors for colorblind users
- **Empty States**: Friendly message when no data ("Start tracking to see insights")

---

## Accessibility Guidelines

### WCAG 2.1 Level AA Compliance

1. **Color Contrast**
   - Text: 4.5:1 minimum (normal text), 3:1 (large text)
   - UI Components: 3:1 minimum
   - Test with contrast checkers

2. **Keyboard Navigation**
   - All interactive elements keyboard accessible
   - Visible focus indicators
   - Logical tab order
   - Skip navigation links

3. **Screen Reader Support**
   - Semantic HTML (headings, landmarks)
   - ARIA labels for icons
   - Descriptive link text (not "Click here")
   - Alt text for images

4. **Responsive & Zoom**
   - Support 200% zoom without horizontal scroll
   - Touch targets: Minimum 44x44px
   - Responsive layouts for all screen sizes

5. **Forms**
   - Clear labels associated with inputs
   - Error messages linked to fields
   - Required field indicators
   - Autocomplete attributes

6. **Content**
   - Plain language, avoid jargon
   - Consistent terminology
   - Expandable sections for complexity

---

**Document Version**: 1.0  
**Last Updated**: December 31, 2025  
**Maintained By**: Shryesth Pandey
