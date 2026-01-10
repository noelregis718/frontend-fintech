# Frontend Changes Guide - Transaction Classification & Budget AI

## Summary of Backend Changes

### ✅ What Was Fixed

1. **User Preferences Now Persisted**
   - `payFrequency`, `savingsStrategy`, `budgetPreference`, `defaultAllocations` saved to database
   - Previously lost in localStorage on device change

2. **Refunds Excluded from Income**
   - Analytics now show accurate income (excludes refunds)
   - Cash flow projections more accurate

3. **Transaction Classification**
   - Transactions now have `isRefund`, `incomeType`, `refundForTransactionId` fields
   - Income types: `paycheck`, `freelance`, `investment`, `refund`, `other`

4. **AI Budget Generation**
   - New endpoint: `POST /api/budgets/:userId/ai-generate`
   - Analyzes spending, suggests category amounts

---

## Frontend Changes Required

### 1. Onboarding Step 2 - ✅ IMPLEMENTED

**File:** `src/Pages/Onboarding/Step2.jsx`

**Change:** Save payFrequency to backend
```javascript
await userService.updateProfile({
  monthlyIncome: incomeValue,
  payFrequency: 'bi-weekly', // NEW - now persisted
  riskTolerance: 'medium'
});
```

**User Impact:** Pay frequency accessible from any device

---

### 2. Onboarding Step 5 - ✅ IMPLEMENTED

**File:** `src/Pages/Onboarding/Step5.jsx`

**Change:** Save allocations to backend
```javascript
await userService.updateProfile({
  savingsStrategy: '50/30/20',
  budgetPreference: 'ai-powered',
  budgetingMethod: 'percentage',
  defaultAllocations: {
    bills: { percent: '50', amount: '2500' },
    savings: { percent: '30', amount: '1500' },
    discretionary: { percent: '20', amount: '1000' }
  }
});
```

**User Impact:** Budget preferences used for AI recommendations

---

### 3. Budget Page - NEW AI Generation

**File:** `src/Pages/Budget.jsx`

**Add Button:** "Generate Smart Budget" 

```javascript
// Add this function
const handleGenerateAIBudget = async () => {
  try {
    setGenerating(true);
    
    const response = await budgetService.generateAIBudget(user.id, {
      method: 'ai-powered', // or '50/30/20', 'zero-based'
      transactionDays: 90,
      useOnboardingAllocations: true,
      autoCreate: false // Set true to auto-create
    });
    
    // Show recommendations modal
    setRecommendations(response.recommendations);
    setShowRecommendationsModal(true);
    
  } catch (error) {
    toast.error('Failed to generate budget');
  } finally {
    setGenerating(false);
  }
};
```

**UI Addition:**
```jsx
{!budget && (
  <button 
    onClick={handleGenerateAIBudget}
    className="bg-purple-600 text-white px-6 py-3 rounded-lg"
  >
    ✨ Generate Smart Budget with AI
  </button>
)}
```

**Expected Behavior:**
1. User clicks "Generate Smart Budget"
2. Shows loading spinner
3. Modal appears with AI recommendations:
   - Total budget: $4500
   - Categories: Groceries $600, Transportation $300, etc.
   - AI insights: "Your grocery spending is 15% above average..."
4. User clicks "Create Budget" or "Customize First"

---

### 4. Budget Service - NEW

**File:** `src/services/api/budgetService.js`

**Add Method:**
```javascript
class BudgetService {
  // ... existing methods
  
  async generateAIBudget(userId, options = {}) {
    const {
      method = 'ai-powered',
      transactionDays = 90,
      useOnboardingAllocations = true,
      autoCreate = false
    } = options;
    
    const response = await apiClient.post(
      `/budgets/${userId}/ai-generate`,
      {
        method,
        transactionDays,
        useOnboardingAllocations,
        autoCreate
      }
    );
    
    return response.data;
  }
}
```

---

### 5. Transaction Display - Show Income Type & Refunds

**File:** `src/Pages/Transactions.jsx` (or wherever transactions are displayed)

**Add Badges:**
```jsx
const getIncomeTypeBadge = (transaction) => {
  if (transaction.type !== 'credit') return null;
  
  const badges = {
    paycheck: { color: 'green', icon: '💰', label: 'Paycheck' },
    freelance: { color: 'blue', icon: '💼', label: 'Freelance' },
    investment: { color: 'purple', icon: '📈', label: 'Investment' },
    refund: { color: 'orange', icon: '↩️', label: 'Refund' },
    other: { color: 'gray', icon: '💵', label: 'Income' }
  };
  
  const badge = badges[transaction.incomeType] || badges.other;
  
  return (
    <span className={`text-xs px-2 py-1 rounded-full bg-${badge.color}-100 text-${badge.color}-700`}>
      {badge.icon} {badge.label}
    </span>
  );
};

// In transaction row:
<div className="flex items-center gap-2">
  <span>{transaction.description}</span>
  {getIncomeTypeBadge(transaction)}
  {transaction.isRefund && (
    <span className="text-xs text-orange-600">
      ↩️ Refund
    </span>
  )}
</div>
```

**Expected UI:**
```
Transaction List:
├─ Starbucks           -$5.50      [Food & Dining]
├─ Amazon              +$25.00     ↩️ Refund
├─ Direct Deposit      +$2500.00   💰 Paycheck
├─ Freelance Client    +$800.00    💼 Freelance
└─ Dividend Payment    +$12.50     📈 Investment
```

---

### 6. Analytics Page - Exclude Refunds

**File:** `src/Pages/Analytics.jsx`

**No Code Changes Needed!** Backend already filters refunds.

**Expected Behavior Change:**
- **Before:** Income chart shows spikes when refunds received
- **After:** Income chart smooth, only shows actual income
- **New:** Separate "Refunds Received" metric/chart

**Add to Dashboard:**
```jsx
<div className="bg-white p-6 rounded-lg shadow">
  <h3 className="text-lg font-semibold mb-2">Refunds Received</h3>
  <p className="text-3xl font-bold text-orange-600">
    ${refundsThisMonth.toFixed(2)}
  </p>
  <p className="text-sm text-gray-500">
    This month • {refundCount} transactions
  </p>
</div>
```

---

### 7. User Profile Page - Show New Preferences

**File:** `src/Pages/User.jsx`

**Add Display Fields:**
```jsx
<div className="grid grid-cols-2 gap-4">
  <div>
    <label className="text-sm font-medium text-gray-700">Pay Frequency</label>
    <p className="text-gray-900">{user.payFrequency || 'Not set'}</p>
  </div>
  
  <div>
    <label className="text-sm font-medium text-gray-700">Savings Strategy</label>
    <p className="text-gray-900">{user.savingsStrategy || '50/30/20'}</p>
  </div>
  
  <div>
    <label className="text-sm font-medium text-gray-700">Budget Preference</label>
    <p className="text-gray-900">{user.budgetPreference || 'ai-powered'}</p>
  </div>
</div>

{user.defaultAllocations && (
  <div className="mt-4">
    <label className="text-sm font-medium text-gray-700 mb-2">Money Allocation</label>
    <div className="flex gap-4">
      <div className="flex-1 bg-rose-50 p-3 rounded">
        <p className="text-sm text-gray-600">Bills</p>
        <p className="text-xl font-bold">{user.defaultAllocations.bills?.percent}%</p>
      </div>
      <div className="flex-1 bg-emerald-50 p-3 rounded">
        <p className="text-sm text-gray-600">Savings</p>
        <p className="text-xl font-bold">{user.defaultAllocations.savings?.percent}%</p>
      </div>
      <div className="flex-1 bg-indigo-50 p-3 rounded">
        <p className="text-sm text-gray-600">Discretionary</p>
        <p className="text-xl font-bold">{user.defaultAllocations.discretionary?.percent}%</p>
      </div>
    </div>
  </div>
)}
```

---

## Testing Checklist

### Onboarding Flow
- [ ] Complete Step 2, check database has `payFrequency`
- [ ] Complete Step 5, check database has `defaultAllocations`
- [ ] Login from different device, verify data persists

### Budget Generation
- [ ] Click "Generate Smart Budget" on empty budget page
- [ ] Verify AI recommendations modal shows
- [ ] Verify categories match spending patterns
- [ ] Create budget from recommendations
- [ ] Verify budget appears on budget page

### Transaction Classification
- [ ] New transactions from Plaid show income type
- [ ] Refunds show "↩️ Refund" badge
- [ ] Paycheck transactions show "💰 Paycheck"
- [ ] Freelance income shows "💼 Freelance"

### Analytics Accuracy
- [ ] Income chart excludes refunds
- [ ] Separate "Refunds Received" metric
- [ ] Cash flow forecast more accurate
- [ ] Budget recommendations based on actual income

---

## API Endpoints Reference

### User Profile
```
PATCH /api/users/profile
Body: {
  payFrequency: 'bi-weekly',
  savingsStrategy: '50/30/20',
  budgetPreference: 'ai-powered',
  defaultAllocations: { ... }
}
```

### Budget AI Generation
```
POST /api/budgets/:userId/ai-generate
Body: {
  method: 'ai-powered' | '50/30/20' | 'zero-based',
  transactionDays: 90,
  useOnboardingAllocations: true,
  autoCreate: false
}

Response: {
  success: true,
  recommendations: {
    totalBudget: 4500,
    categories: [
      {
        name: 'Groceries',
        budgetAmount: 600,
        categoryType: 'smart',
        reasoning: 'Based on 3 months average of $575/month'
      }
    ],
    insights: {
      insights: [
        'Your grocery spending is consistent at $575/month',
        'Consider reducing dining out by 20% to reach savings goals'
      ],
      reasoning: 'AI-powered budget based on your spending patterns',
      adjustments: []
    }
  }
}
```

### Transaction Fields (Updated)
```javascript
{
  id: 'tx_123',
  description: 'Amazon Refund',
  amount: 25.00,
  type: 'credit',
  
  // NEW FIELDS:
  isRefund: true,
  incomeType: 'refund',
  refundForTransactionId: 'tx_original_purchase'
}
```

---

## Migration Impact

### Users (3 affected)
- ✅ All users have default preferences set
- ✅ `payFrequency: 'bi-weekly'`
- ✅ `savingsStrategy: '50/30/20'`
- ✅ `budgetPreference: 'ai-powered'`

### Transactions (166 total, 34 income)
- ✅ 9 classified as `paycheck`
- ✅ 25 classified as `other` income
- ✅ 0 refunds detected (will catch future ones)

### Budgets (2 existing)
- ✅ Both marked as `generationMethod: 'manual'`
- ✅ No data lost, backward compatible

---

## Rollback Plan (if needed)

All changes are **backward compatible**:
- New fields are nullable
- Frontend works without new fields (shows "Not set")
- Old localStorage data still works
- No breaking changes to existing endpoints

To rollback:
1. Frontend: Remove new API calls, keep localStorage fallback
2. Backend: New fields ignored if not provided
3. Database: New columns nullable, no data loss
