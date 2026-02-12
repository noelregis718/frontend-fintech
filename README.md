# AnkFin – Personal CFO

A high-performance AI-powered Personal CFO experience built with React and Vite. AnkFin provides real-time cash-flow insights, smart automations, bill management, goal tracking, and AI-driven financial advice.

## 🚀 **Getting Started**

### **1. Environment Configuration**
Create a `.env.local` file in the root:
```env
VITE_API_URL=http://your-production-api-url/api
```

### **2. Installation**
```bash
npm install
```

### **3. Development**
```bash
npm start
```

### **4. Production Build**
```bash
npm run build
```

## 🛠 Tech Stack

- **Core**: React 18, Vite
- **State Management**: Redux Toolkit, TanStack Query (React Query)
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **UI Components**: Radix UI, Ark UI, Lucide Icons
- **Data Visualization**: Recharts, Visx, D3.js
- **Date Utilities**: date-fns
- **AI/OCR**: Tesseract.js (Client-side OCR)
- **Networking**: Axios, Socket.io-client

## 📂 App Structure

```
src/
  components/
    ai/                # AI-powered chat and suggestions
    analytics/         # Financial analytics v1 & v2
    bills/             # Bill tracking and automation
    budget/            # Budgeting and expense management
    cashflow/          # Cash flow visualization and forecasting
    chat/              # Assistant messaging interface
    dashboard/         # Core metrics and widgets
      BalanceOverview.jsx
      BudgetOverviewWidget.jsx
      AISuggestionsWidget.jsx
      TransactionsOverviewGraph.jsx
      HeroSection.jsx
    goals/             # Savings goals and achieving roadmap
    plaid/             # Bank connection integration
    receipts/          # OCR-powered receipt management
    ui/                # Base design system components
  services/
    api/               # Modular API service layer
      authService.js
      transactionService.js
      budgetService.js
      cashFlowService.js
      billService.js
      savingsGoalService.js
      receiptService.js
    auth/              # Authentication logic
  hooks/               # Reusable business logic hooks
  store/               # Redux state configuration
```

## 🔐 Auth & Security

- JWT-based authentication with automatic token refreshing.
- Secure storage of session data.
- RBAC (Role-Based Access Control) for premium features.

## 📈 Key Features

- **AI Financial Assistant**: Interactive chat with personalized financial insights.
- **Smart Cash Flow**: Real-time forecasting and scenario analysis.
- **Bill Automation**: Smart reminders and auto-pay scheduling.
- **Goal Roadmap**: Visual tracking of savings goals with achievement predictions.
- **Receipt OCR**: Automatic data extraction from uploaded receipts.
- **Bank Integration**: Securely connect accounts via Plaid.

## 🛠 Development Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Launches Vite development server |
| `npm run build` | Builds the app for production |
| `npm run preview` | Previews the production build locally |
| `npm test` | Runs the test suite |
