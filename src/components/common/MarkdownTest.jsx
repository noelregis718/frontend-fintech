import React from 'react';
import MarkdownRenderer from './MarkdownRenderer';

const MarkdownTest = () => {
  const testMarkdown = `# Financial Tips

Here are **four practical tips** to help you save money effectively:

## 1. **Create a Budget**
- Track your income and expenses monthly
- Allocate specific amounts for different categories
- Consider using a budgeting app for automation

## 2. **Prioritize Your Savings Goals**
- Focus on building your emergency fund first
- Set up automatic transfers to savings accounts
- Aim to cover at least 3-6 months of expenses

## 3. **Cut Unnecessary Expenses**
- Review your spending categories regularly
- Identify areas where you can reduce costs
- Make conscious spending choices

## 4. **Invest Wisely**
- Start with low-cost index funds
- Consider your risk tolerance
- Think long-term for retirement planning

### Code Example
\`\`\`javascript
const calculateSavings = (income, expenses) => {
  return income - expenses;
};
\`\`\`

> **Pro Tip**: Start small and gradually increase your savings rate as you get comfortable with your budget.

For more information, visit [our financial resources](https://example.com).`;

  const numberedListTest = `# Numbered List Test

Here are five general financial principles:

1. **Invest in Yourself:**
   • Continuously educate yourself and improve your skills. This can lead to better job opportunities and potentially higher income.

2. **Leverage Debt Wisely:**
   • Using debt to finance investments can be beneficial if done carefully. Make sure to understand the terms and ensure that the returns exceed the costs of borrowing.

3. **Diversify Your Investments:**
   • Don't put all your eggs in one basket. Consider spreading your investments across different asset classes to reduce risk.

4. **Think Long-Term:**
   • Focus on long-term wealth building rather than short-term gains. Patience and consistency are key to financial success.

5. **Build Multiple Income Streams:**
   • Don't rely on a single source of income. Consider side businesses, investments, or other revenue-generating activities.`;

  const financialBreakdownTest = `# Simple, structured approach:

1. **Income Overview**
   • Monthly Income: $6,000

2. **Fixed Expenses**
   Identify your regular monthly expenses:
   • **Upcoming Bills:**
     • Electric Bill: $120.50
   You may have other fixed costs (rent/mortgage, insurance, etc.). Make sure to account for all of them.

3. **Variable Expenses**
   Estimate your variable expenses (groceries, entertainment, etc.):
   Let's assume a rough estimate for your variable expenses. A common breakdown might be:
   • **Groceries:** $400
   • **Dining Out:** $300`;

  const textWrappingTest = `# Financial Planning Guide

1. **Establish a Budget**
   • **Track Your Income and Expenses:** With a monthly income of $6,000, start by categorizing your spending. This helps you see where your money goes and identify areas for improvement.
   • **Use the 50/30/20 Rule:** Aim to allocate 50% of your income to needs (bills, groceries), 30% to wants (entertainment, dining), and 20% to savings and debt repayment.

2. **Build Your Emergency Fund**
   • **Set a Target:** Start with $1,000, then build to 3-6 months of expenses. This provides financial security and peace of mind during unexpected situations.
   • **Automate Savings:** Set up automatic transfers from your checking to savings account each month to make saving easier and more consistent.`;

  const bulletPointTest = `# Current Financial Overview

It looks like you have provided some foundational information, but your recent activity shows no total spending or income yet. Let's break down what we can analyze based on your current financial context:

**Current Financial Overview:**
• Monthly Income: $6,000
• Savings Target: $10,000
• Risk Tolerance: Medium

**Financial Goals:**
• Emergency Fund
• Vacation Fund

**Savings Goals Progress:**
• Emergency Fund: $2,500 / $10,000 (25%)
• Vacation Fund: $800 / $3,000 (27%)`;

  const nestedListTest = `# Budget Allocation

• **Essentials:** $3,000
  Allocate your utilities and essential expenses here.

• **Savings:** $1,800
  Emergency Fund: $1,200 (to reach your goal faster)
  Vacation Fund: $600

• **Discretionary:** $1,200
  This amount allows you to enjoy some leisure while maintaining savings.`;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <h2 className="text-2xl font-bold mb-4">Markdown Rendering Test</h2>
      
      <div className="bg-white p-6 rounded-lg shadow-lg border">
        <h3 className="text-lg font-semibold mb-4">Original Test</h3>
        <MarkdownRenderer content={testMarkdown} />
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-lg border">
        <h3 className="text-lg font-semibold mb-4">Numbered List Alignment Test</h3>
        <MarkdownRenderer content={numberedListTest} />
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-lg border">
        <h3 className="text-lg font-semibold mb-4">Financial Breakdown Test (Box Containment)</h3>
        <MarkdownRenderer content={financialBreakdownTest} />
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-lg border">
        <h3 className="text-lg font-semibold mb-4">Text Wrapping Alignment Test</h3>
        <MarkdownRenderer content={textWrappingTest} />
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-lg border">
        <h3 className="text-lg font-semibold mb-4">Bullet Point Visibility Test</h3>
        <MarkdownRenderer content={bulletPointTest} />
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-lg border">
        <h3 className="text-lg font-semibold mb-4">Nested List Formatting Test</h3>
        <MarkdownRenderer content={nestedListTest} />
      </div>
    </div>
  );
};

export default MarkdownTest;
