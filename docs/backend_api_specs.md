# Backend API Specification: Analytics & Insights

This document outlines the requirements for two high-level endpoints needed to power the Analytics Dashboard's KPI tiles and Spending Habits features.

## 1. KPI Dashboard Metrics
**Endpoint**: `GET /api/analytics/summary`
**Description**: Provides aggregated financial health metrics and their historical trends for the last 30 days.

### Response Structure
```json
{
  "wealthVelocity": 24.5, // (Savings + 50% of Refunds) / Total Income * 100
  "savingsRate": 18.2,    // (Total Income - Total Expenses) / Total Income * 100
  "budgetUtilization": 85.0, // Total Expenses / Total Fixed Monthly Bills * 100
  "totalRefunds": 1250.00,  // Sum of all transactions classified as 'refund'
  "trends": {
    "wealthVelocity": [/* 30 daily data points */],
    "savingsRate": [/* 30 daily data points */],
    "budgetStatus": [/* 30 daily data points */],
    "refunds": [/* 30 cumulative daily data points */]
  }
}
```

### Calculation Logic
- **Historical Scope**: Last 30 days from current date.
- **Wealth Velocity**: Measures progress acceleration. Formula: `(Net Savings + (Total Refunds * 0.5)) / Gross Income`.
- **Trends**: Array of 30 values representing daily performance. For refunds, this should be cumulative.

---

## 2. Dynamic Spending Habits
**Endpoint**: `GET /api/analytics/habits`
**Description**: Analyzes transaction behavior to identify recurring patterns (habits).

### Response Structure (Top 5 Habits)
```json
{
  "habits": [
    {
      "id": "late_night_food",
      "title": "Late-Night Food Delivery",
      "icon": "🍔",
      "count": 9,
      "total": 342.50,
      "trend": 15, // % increase vs previous 30 days
      "peakTime": "9 PM - 11 PM",
      "impact": "Discretionary",
      "percentageOfCategory": 27,
      "dailyIntensity": [/* 24 values for hour-of-day heatmap */]
    }
    // ... up to 5 habits
  ]
}
```

### Pattern Recognition Logic
1. **Late-Night Discretionary**: High-frequency spending in Food/Dining categories between 9 PM and 4 AM.
2. **Morning Routine**: Consistent daily spending at specific merchants (Coffee Shops, Bakeries) between 6 AM and 9 AM.
3. **Weekend Lifestyle**: Increased spending in Entertainment or Rideshare categories occurring specifically on Fridays and Saturdays.
4. **Subscription Spikes**: Fixed monthly amounts at the same merchant occurring on the same date each month.
5. **High-Frequency Mini-Spending**: Merchants with >10 transactions per month regardless of total amount.

### Daily Intensity
An array of 24 integers (0-100) representing the relative frequency/volume of that habit's transactions for each hour of the day.
