# Plaid Dashboard Integration

## Overview

This document describes the integration of Plaid account data into the AnkFin dashboard to display live financial information from connected bank accounts.

## Components Updated

### 1. New Hook: `usePlaidData.js`

A custom React hook that manages Plaid account data fetching and state management.

**Features:**
- Fetches connected Plaid items (bank connections)
- Retrieves account balances for all connected accounts
- Calculates total balance and available balance
- Auto-refresh every 5 minutes
- Error handling and loading states

**Usage:**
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

### 2. Updated Hook: `useDashboardData.js`

Enhanced to integrate Plaid data with existing financial calculations.

**Key Changes:**
- Imports and uses `usePlaidData` hook
- Prioritizes Plaid account balances over other data sources
- Updates financial summary calculations to use real bank data
- Includes Plaid loading and error states

### 3. Updated Components

#### Dashboard.jsx
- Passes Plaid data to HeroSection component
- Added refresh button for manual data updates

#### HeroSection.jsx
- Receives Plaid account data as props
- Displays real bank account balances instead of $0.00
- Uses Plaid available balance for spending balance calculation
- Includes debug logging for data flow tracking

## Data Flow

1. **Authentication**: User must be authenticated to fetch Plaid data
2. **Plaid Items**: Fetch connected bank accounts using `PlaidService.getItems()`
3. **Account Balances**: For each connected item, fetch balances using `PlaidService.getItemBalances()`
4. **Data Processing**: Calculate total balance, available balance, and spending balance
5. **Dashboard Display**: Show real financial data in the hero section

## Financial Data Priority

The system now prioritizes data sources in this order:

1. **Plaid Total Balance** - Sum of all connected account balances
2. **Plaid Available Balance** - Sum of available balances (for spending)
3. **Financial Service Data** - Fallback to existing financial data
4. **Default Values** - $0.00 if no data available

## Key Features

### Real-time Balance Display
- Total Balance: Shows sum of all connected account balances
- Spending Balance: Shows available balance minus monthly expenses
- Cash Runway: Calculated based on real account balances

### Auto-refresh
- Plaid data refreshes every 5 minutes automatically
- Manual refresh button available on dashboard
- Data freshness indicators

### Error Handling
- Graceful fallback to existing financial data if Plaid fails
- Loading states during data fetching
- Error messages for debugging

## Debug Information

The integration includes comprehensive logging:

```javascript
console.log('🔍 HeroSection: Plaid data received:', {
  plaidAccounts: plaidAccounts?.length || 0,
  plaidTotalBalance,
  plaidDerivedData: {
    totalCurrentBalance: plaidDerivedData.totalCurrentBalance,
    totalAvailableBalance: plaidDerivedData.totalAvailableBalance,
    accountCount: plaidDerivedData.accountCount
  },
  currentBalance,
  spendingBalance,
  availableBalance
});
```

## Testing

To test the integration:

1. **Connect a Plaid Account**: Use the PlaidAccounts page to link a bank account
2. **Check Dashboard**: Navigate to dashboard to see real account balances
3. **Verify Data**: Check browser console for debug logs showing Plaid data
4. **Test Refresh**: Use the refresh button to manually update data

## Troubleshooting

### Common Issues

1. **No Plaid Data Showing**: 
   - Check if user has connected Plaid accounts
   - Verify authentication token is valid
   - Check browser console for error messages

2. **Still Showing $0.00**:
   - Ensure Plaid accounts are properly connected
   - Check if account balances are being fetched
   - Verify Plaid service endpoints are working

3. **Loading States**:
   - Plaid data fetching may take a few seconds
   - Check network requests in browser dev tools
   - Verify backend Plaid integration is working

### Debug Steps

1. Open browser developer tools
2. Navigate to dashboard
3. Check console for Plaid data logs
4. Verify network requests to Plaid endpoints
5. Check if account balances are being returned

## Future Enhancements

- Real-time transaction updates
- Account-specific balance breakdowns
- Historical balance tracking
- Spending category analysis from Plaid data
- Automated savings recommendations based on real account data

