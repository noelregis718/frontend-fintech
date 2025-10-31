# Budget Integration Guide

## Overview
The budget system is now fully integrated with the backend. Use the `useBudget` hook to interact with budget endpoints.

## Installation
No additional packages needed - all dependencies are already included.

## Usage Examples

### 1. Basic Budget Fetching

```jsx
import { useBudget } from '../hooks/useBudget';

function BudgetPage() {
  const { budget, categories, loading, error } = useBudget();

  if (loading) return <div>Loading budget...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h1>Your Budget</h1>
      <p>Total: ${budget?.amount}</p>
      <p>Remaining: ${budget?.remaining}</p>
      
      <h2>Categories</h2>
      {categories.map(category => (
        <div key={category.id}>
          <p>{category.name}: ${category.budgetAmount}</p>
          <p>Spent: ${category.spent}</p>
        </div>
      ))}
    </div>
  );
}
```

### 2. Create/Update Budget

```jsx
import { useBudget } from '../hooks/useBudget';

function BudgetSettings() {
  const { saveBudget, loading } = useBudget();

  const handleSaveBudget = async () => {
    const result = await saveBudget({
      amount: 5000,
      period: 'monthly',
      startDate: '2025-11-01',
      endDate: '2025-11-30'
    });

    if (result.success) {
      console.log('Budget saved!', result.data);
    } else {
      console.error('Failed to save:', result.error);
    }
  };

  return (
    <button onClick={handleSaveBudget} disabled={loading}>
      {loading ? 'Saving...' : 'Save Budget'}
    </button>
  );
}
```

### 3. Add Category

```jsx
import { useBudget } from '../hooks/useBudget';

function AddCategoryButton() {
  const { addCategory } = useBudget();

  const handleAddCategory = async () => {
    const result = await addCategory({
      name: 'Coffee',
      budget: 150,
      categoryType: 'discretionary',
      icon: 'Coffee',
      color: '#8B4513',
      transactionCategory: 'Food & Dining'
    });

    if (result.success) {
      console.log('Category added!', result.data);
    }
  };

  return <button onClick={handleAddCategory}>Add Coffee Category</button>;
}
```

### 4. Update Category

```jsx
import { useBudget } from '../hooks/useBudget';

function EditCategory({ categoryId }) {
  const { updateCategory } = useBudget();

  const handleUpdate = async () => {
    await updateCategory(categoryId, {
      budget: 200,
      name: 'Updated Coffee Budget'
    });
  };

  return <button onClick={handleUpdate}>Update</button>;
}
```

### 5. Delete Category

```jsx
import { useBudget } from '../hooks/useBudget';

function DeleteCategory({ categoryId }) {
  const { deleteCategory } = useBudget();

  const handleDelete = async () => {
    const result = await deleteCategory(categoryId);
    if (result.success) {
      console.log('Category deleted!');
    }
  };

  return <button onClick={handleDelete}>Delete</button>;
}
```

### 6. Budget Summary with Analytics

```jsx
import { useBudget } from '../hooks/useBudget';
import { useEffect } from 'react';

function BudgetDashboard() {
  const { summary, fetchSummary, loading } = useBudget({ autoFetch: false });

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2>Budget Summary</h2>
      <div>
        <p>Total Budget: ${summary?.budget.amount}</p>
        <p>Total Spent: ${summary?.budget.totalSpent}</p>
        <p>Remaining: ${summary?.budget.remaining}</p>
        <p>Usage: {summary?.budget.percentageUsed}%</p>
      </div>

      <h3>Analytics</h3>
      <div>
        <p>Daily Average: ${summary?.analytics.dailyAverage}</p>
        <p>Projected Spending: ${summary?.analytics.projectedSpending}</p>
        <p>Days Remaining: {summary?.analytics.daysRemaining}</p>
        <p>On Track: {summary?.analytics.onTrack ? '✅' : '❌'}</p>
      </div>

      <h3>Category Breakdown</h3>
      {summary?.categories.map(cat => (
        <div key={cat.id}>
          <p>{cat.name}</p>
          <p>Budget: ${cat.budgetAmount}</p>
          <p>Spent: ${cat.spent}</p>
          <p>Remaining: ${cat.remaining}</p>
          <p>Usage: {cat.percentageUsed.toFixed(1)}%</p>
        </div>
      ))}
    </div>
  );
}
```

### 7. Spending by Category

```jsx
import { useBudget } from '../hooks/useBudget';
import { useEffect } from 'react';

function SpendingAnalysis() {
  const { spending, fetchSpending, loading } = useBudget({ autoFetch: false });

  useEffect(() => {
    // Fetch current month spending
    fetchSpending({
      startDate: '2025-11-01',
      endDate: '2025-11-30'
    });
  }, [fetchSpending]);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2>Spending by Category</h2>
      {spending?.categories.map(cat => (
        <div key={cat.category}>
          <h3>{cat.category}</h3>
          <p>Total Spent: ${cat.totalSpent}</p>
          <p>Transactions: {cat.transactionCount}</p>
          
          {Object.entries(cat.subcategories).map(([sub, amount]) => (
            <p key={sub}>{sub}: ${amount}</p>
          ))}
        </div>
      ))}
    </div>
  );
}
```

### 8. Refresh All Data

```jsx
import { useBudget } from '../hooks/useBudget';

function RefreshButton() {
  const { refresh, loading } = useBudget();

  return (
    <button onClick={refresh} disabled={loading}>
      {loading ? 'Refreshing...' : 'Refresh Budget Data'}
    </button>
  );
}
```

## Hook API Reference

### State

- `budget` - Current budget object
- `categories` - Array of budget categories
- `summary` - Budget summary with analytics
- `spending` - Spending breakdown by category
- `loading` - Loading state
- `error` - Error message if any

### Methods

- `fetchBudget()` - Fetch user's budget
- `saveBudget(budgetData)` - Create or update budget
- `updateBudget(budgetId, updates)` - Update existing budget
- `deleteBudget(budgetId)` - Delete budget
- `fetchCategories()` - Fetch categories
- `addCategory(categoryData)` - Add new category
- `updateCategory(categoryId, updates)` - Update category
- `deleteCategory(categoryId)` - Delete category
- `fetchSummary()` - Fetch budget summary with analytics
- `fetchSpending(options)` - Fetch spending breakdown
- `refresh()` - Refresh all budget data

## Service API Reference

### BudgetService Methods

All methods return a promise with `{ success, data, error, message }`:

```javascript
import { BudgetService } from '../services/api/budgetService';

// Get budget
await BudgetService.getBudget(userId);

// Create/update budget
await BudgetService.createOrUpdateBudget({ amount, period });

// Update budget
await BudgetService.updateBudget(budgetId, updates);

// Delete budget
await BudgetService.deleteBudget(budgetId);

// Get categories
await BudgetService.getCategories(userId);

// Add category
await BudgetService.addCategory(userId, categoryData);

// Update category
await BudgetService.updateCategory(categoryId, updates);

// Delete category
await BudgetService.deleteCategory(categoryId);

// Get summary
await BudgetService.getBudgetSummary(userId);

// Get spending
await BudgetService.getSpendingByCategory(userId, { startDate, endDate });
```

## Integration with Existing Budget.jsx

To integrate with your existing `Budget.jsx` component:

```jsx
// In Budget.jsx
import { useBudget } from '../hooks/useBudget';

export default function Budget() {
  const { user } = useAuth();
  
  // Add budget hook
  const {
    budget,
    categories,
    summary,
    loading: budgetLoading,
    saveBudget,
    addCategory,
    updateCategory,
    deleteCategory,
    fetchSummary
  } = useBudget();

  // Use budget data instead of local state
  useEffect(() => {
    if (budget) {
      setBudgetData({
        currentSpending: summary?.budget.totalSpent || 0,
        totalBudget: budget.amount,
        remainingBudget: summary?.budget.remaining || 0,
        percentage: summary?.budget.percentageUsed || 0
      });
    }
  }, [budget, summary]);

  // When saving budget
  const handleSaveBudget = async (budgetData) => {
    const result = await saveBudget(budgetData);
    if (result.success) {
      // Success - budget updated
      await fetchSummary(); // Refresh summary
    }
  };

  // When adding envelope/category
  const handleAddEnvelope = async (name, budgetAmount) => {
    const result = await addCategory({
      name,
      budget: budgetAmount,
      categoryType: 'discretionary',
      icon: getIconForCategory(name),
      color: getColorForCategory(name)
    });
    
    if (result.success) {
      // Category added successfully
    }
  };
}
```

## API Endpoints

All endpoints are available at `https://ankfin.com/api/budgets/*`:

- `GET /api/budgets/:userId` - Get budget
- `POST /api/budgets` - Create/update budget
- `PUT /api/budgets/:budgetId` - Update budget
- `DELETE /api/budgets/:budgetId` - Delete budget
- `GET /api/budgets/:userId/categories` - Get categories
- `POST /api/budgets/:userId/categories` - Add category
- `PUT /api/budgets/categories/:categoryId` - Update category
- `DELETE /api/budgets/categories/:categoryId` - Delete category
- `GET /api/budgets/:userId/summary` - Get summary
- `GET /api/budgets/:userId/spending-by-category` - Get spending

## Notes

- All requests require authentication (Bearer token)
- The hook automatically fetches budget on mount (can be disabled with `autoFetch: false`)
- Budget is automatically created with default values based on user's monthly income if not exists
- Category spending is automatically calculated from transactions
- All amounts are in the user's currency (USD by default)
