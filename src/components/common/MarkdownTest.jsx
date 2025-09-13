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

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Markdown Rendering Test</h2>
      <div className="bg-white p-6 rounded-lg shadow-lg border">
        <MarkdownRenderer content={testMarkdown} />
      </div>
    </div>
  );
};

export default MarkdownTest;
