# AnkFin – Personal CFO 

A lightweight React app that showcases a Personal CFO experience: AI assistant, cash‑flow insights, smart automations, bills & auto‑pay, goals, marketplace, and receipt OCR.

## 🚀 **Postman Mock Server Integration**

This application now supports **Postman Mock Server** for live API testing and development. The app automatically switches between Postman Mock Server and MSW (Mock Service Worker) based on your configuration.

### **Quick Setup for Postman Mock Server**

1. **Create Environment File**
   ```bash
   # Create .env.local file in the root directory
   REACT_APP_POSTMAN_MOCK_URL=https://your-postman-mock-server-url
   REACT_APP_POSTMAN_API_KEY=your-postman-api-key
   REACT_APP_MSW=false
   ```

2. **Available Mock Endpoints**
   - `GET /api/users/profile` - User profile data
   - `GET /api/transactions` - Transaction list with pagination
   - `GET /api/savings-goals` - Savings goals
   - `GET /api/bills` - Bills and recurring payments
   - `GET /api/cash-flow/forecast` - Cash flow forecasting
   - `GET /api/analytics/spending` - Spending analytics
   - `GET /api/receipts` - Receipt management
   - `POST /api/auth/login` - Authentication
   - `POST /api/auth/register` - User registration

3. **Test Integration**
   - The dashboard includes a **PostmanTest** component that tests all endpoints
   - Check the browser console for detailed API request/response logs
   - Monitor the test results in real-time on the dashboard

### **Configuration Options**

| Environment Variable | Description | Default |
|---------------------|-------------|---------|
| `REACT_APP_POSTMAN_MOCK_URL` | Postman Mock Server URL | None (uses MSW) |
| `REACT_APP_POSTMAN_API_KEY` | Postman API Key (optional) | None |
| `REACT_APP_MSW` | Enable MSW fallback | `true` |
| `REACT_APP_API_URL` | Fallback API URL | `http://localhost:3000/api` |

## Tech Stack
- React 18 (Create React App)
- Tailwind CSS (utility classes already wired)
- Framer Motion (micro‑interactions)
- Lucide Icons
- date‑fns
- Tesseract.js (client‑side OCR for the Receipt Capture page)
- **MSW (Mock Service Worker)** - For local API mocking
- **Postman Mock Server** - For live API testing

## Getting Started

### **Option 1: Using Postman Mock Server (Recommended)**
1. Set up your Postman Mock Server
2. Create `.env.local` with your mock server URL
3. Run the application

### **Option 2: Using MSW (Local Mocking)**
1. Copy `.env.example` to `.env.local` and set:
   ```
   REACT_APP_API_URL=http://localhost:3000/api
   REACT_APP_MSW=true
   ```

2. Install dependencies
   ```bash
   npm install
   ```

3. Start the dev server
   ```bash
   npm start
   ```

4. Build for production
   ```bash
   npm run build
   ```

## Run Tests (Jest + MSW)
```bash
npm test -- --watchAll=false
```

## Plaid Setup
- Ensure backend provides `/api/plaid/create-link-token`, `/api/plaid/exchange-public-token`, `/api/plaid/accounts`, `/api/plaid/sync-transactions`.
- Set `REACT_APP_API_URL` in `.env.local`.

## Auth Flows
- Login and Register available under `/login` and `/register`.
- Refresh tokens handled automatically; `/upgrade` gates premium routes.

## Error Handling
- All API errors are routed through `utils/api/errorHandler` and surfaced with toasts.
- Postman Mock Server integration includes comprehensive error handling and retry logic.

## Deployment/CI
- GitHub Actions workflow in `.github/workflows/ci.yml` runs build and tests on push/PR to `main`.

If you change or add dependencies (like Tesseract), restart the dev server after `npm install`.

## App Structure
```
src/
  components/
    dashboard/
      BalanceOverview.jsx      # Real-time balance display
      PostmanTest.jsx          # Mock server integration testing
      AIInsights.jsx           # AI-powered insights
      CashFlowPreview.jsx      # Cash flow visualization
      SmartAutomations.jsx     # Automation features
      SmartNudges.jsx          # Smart notifications
      HeroSection.jsx          # Welcome section
    forms/                     # Form components
    ui/                        # Reusable UI components
  services/
    api/
      apiClient.js             # Enhanced with Postman integration
      transactionService.js    # Transaction management
      billService.js           # Bill management
      savingsGoalService.js    # Goals management
    auth/                      # Authentication services
  hooks/
    useTransactions.js         # Transaction data hooks
    useBills.js               # Bill data hooks
    useGoals.js               # Goal data hooks
    useCashFlow.js            # Cash flow hooks
  mocks/
    handlers.js                # MSW handlers (fallback)
    browser.js                 # MSW browser setup
  Pages/                       # Main application pages
```

## **Mock Server Features**

### **Real-time Data**
- Live transaction data with pagination
- Dynamic savings goals with progress tracking
- Bill management with due dates
- Cash flow forecasting with scenarios
- Spending analytics with category breakdown

### **Enhanced User Experience**
- Real-time balance updates
- Interactive charts and visualizations
- Smart notifications and nudges
- AI-powered insights
- Automated bill reminders

### **Development Benefits**
- No backend setup required
- Consistent API responses
- Easy testing and debugging
- Production-like environment
- Rapid prototyping

## **Troubleshooting**

### **Postman Mock Server Issues**
1. Check your mock server URL in `.env.local`
2. Verify API key if required
3. Test endpoints in Postman first
4. Check browser console for detailed logs

### **MSW Fallback**
- If Postman Mock Server is not configured, MSW will be used automatically
- MSW provides local API mocking for development
- Check `src/mocks/handlers.js` for endpoint configurations

### **Common Issues**
- **CORS errors**: Ensure your mock server allows cross-origin requests
- **Authentication errors**: Check token handling in `apiClient.js`
- **Data not loading**: Verify endpoint paths and response formats
