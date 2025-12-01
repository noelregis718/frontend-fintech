/**
 * Category Utilities for Transaction Display
 * 
 * Handles mapping between different category formats:
 * - Plaid personal_finance_category (new): "Food And Drink", "Transportation", etc.
 * - Legacy category names: "food", "transport", "dining", etc.
 * - Display-friendly names: "Food & Dining", "Transportation", etc.
 */

// Comprehensive category color mapping
// Supports both Plaid categories and legacy lowercase categories
export const CATEGORY_COLORS = {
  // Plaid personal_finance_category primary categories
  'Food And Drink': 'bg-orange-100 text-orange-800',
  'Transportation': 'bg-blue-100 text-blue-800',
  'Transfer Out': 'bg-red-100 text-red-800',
  'Transfer In': 'bg-green-100 text-green-800',
  'Income': 'bg-emerald-100 text-emerald-800',
  'Loan Payments': 'bg-amber-100 text-amber-800',
  'General Services': 'bg-purple-100 text-purple-800',
  'General Merchandise': 'bg-pink-100 text-pink-800',
  'Entertainment': 'bg-fuchsia-100 text-fuchsia-800',
  'Rent And Utilities': 'bg-yellow-100 text-yellow-800',
  'Medical': 'bg-rose-100 text-rose-800',
  'Bank Fees': 'bg-gray-100 text-gray-800',
  'Travel': 'bg-cyan-100 text-cyan-800',
  'Personal Care': 'bg-violet-100 text-violet-800',
  'Government And Non Profit': 'bg-indigo-100 text-indigo-800',
  
  // Legacy lowercase categories (for backward compatibility)
  'food': 'bg-orange-100 text-orange-800',
  'food_and_drink': 'bg-orange-100 text-orange-800',
  'dining': 'bg-orange-100 text-orange-800',
  'transport': 'bg-blue-100 text-blue-800',
  'transportation': 'bg-blue-100 text-blue-800',
  'entertainment': 'bg-fuchsia-100 text-fuchsia-800',
  'bills': 'bg-yellow-100 text-yellow-800',
  'utilities': 'bg-yellow-100 text-yellow-800',
  'shopping': 'bg-pink-100 text-pink-800',
  'health': 'bg-rose-100 text-rose-800',
  'healthcare': 'bg-rose-100 text-rose-800',
  'medical': 'bg-rose-100 text-rose-800',
  'education': 'bg-green-100 text-green-800',
  'income': 'bg-emerald-100 text-emerald-800',
  'salary': 'bg-emerald-100 text-emerald-800',
  'transfer': 'bg-blue-100 text-blue-800',
  'loan': 'bg-amber-100 text-amber-800',
  'travel': 'bg-cyan-100 text-cyan-800',
  
  // Old UI category names
  'Food & Dining': 'bg-orange-100 text-orange-800',
  'Bills & Utilities': 'bg-yellow-100 text-yellow-800',
  'Healthcare': 'bg-rose-100 text-rose-800',
  'Household': 'bg-gray-100 text-gray-800',
  'Shopping': 'bg-pink-100 text-pink-800',
  'Education': 'bg-green-100 text-green-800',
  'Travel': 'bg-cyan-100 text-cyan-800',
  'Entertainment': 'bg-fuchsia-100 text-fuchsia-800',
  'Transportation': 'bg-blue-100 text-blue-800',
  
  // Default fallback
  'other': 'bg-gray-100 text-gray-800',
  'Other': 'bg-gray-100 text-gray-800',
  'uncategorized': 'bg-gray-100 text-gray-800',
};

/**
 * Get the color class for a category
 * @param {string} category - Category name in any format
 * @returns {string} Tailwind CSS classes for the category
 */
export function getCategoryColor(category) {
  if (!category) return CATEGORY_COLORS['other'];
  
  // Direct match
  if (CATEGORY_COLORS[category]) {
    return CATEGORY_COLORS[category];
  }
  
  // Try lowercase match
  const lowerCategory = category.toLowerCase();
  if (CATEGORY_COLORS[lowerCategory]) {
    return CATEGORY_COLORS[lowerCategory];
  }
  
  // Try to match partial (e.g., "Food And Drink Fast Food" -> "Food And Drink")
  for (const key of Object.keys(CATEGORY_COLORS)) {
    if (category.toLowerCase().includes(key.toLowerCase()) || 
        key.toLowerCase().includes(category.toLowerCase())) {
      return CATEGORY_COLORS[key];
    }
  }
  
  return CATEGORY_COLORS['other'];
}

/**
 * Format category name for display
 * @param {string} category - Category name (e.g., "Food And Drink" or "food_and_drink")
 * @returns {string} Display-friendly name (e.g., "Food & Drink")
 */
export function formatCategoryName(category) {
  if (!category) return 'Uncategorized';
  
  // Category display name mapping
  const displayNames = {
    'Food And Drink': 'Food & Dining',
    'Transportation': 'Transportation',
    'Transfer Out': 'Transfer Out',
    'Transfer In': 'Transfer In',
    'Income': 'Income',
    'Loan Payments': 'Loans',
    'General Services': 'Services',
    'General Merchandise': 'Shopping',
    'Entertainment': 'Entertainment',
    'Rent And Utilities': 'Bills & Utilities',
    'Medical': 'Healthcare',
    'Bank Fees': 'Fees',
    'Travel': 'Travel',
    'Personal Care': 'Personal Care',
    'Government And Non Profit': 'Government',
  };
  
  // Check if we have a display name mapping
  if (displayNames[category]) {
    return displayNames[category];
  }
  
  // For legacy lowercase categories, just capitalize
  if (category.includes('_')) {
    return category.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  }
  
  return category;
}

/**
 * Get all available categories for filters/dropdowns
 * @returns {Array} Array of category objects with name and color
 */
export function getCategories() {
  return [
    { name: 'Food & Dining', value: 'Food And Drink', color: CATEGORY_COLORS['Food And Drink'] },
    { name: 'Transportation', value: 'Transportation', color: CATEGORY_COLORS['Transportation'] },
    { name: 'Shopping', value: 'General Merchandise', color: CATEGORY_COLORS['General Merchandise'] },
    { name: 'Entertainment', value: 'Entertainment', color: CATEGORY_COLORS['Entertainment'] },
    { name: 'Bills & Utilities', value: 'Rent And Utilities', color: CATEGORY_COLORS['Rent And Utilities'] },
    { name: 'Healthcare', value: 'Medical', color: CATEGORY_COLORS['Medical'] },
    { name: 'Travel', value: 'Travel', color: CATEGORY_COLORS['Travel'] },
    { name: 'Services', value: 'General Services', color: CATEGORY_COLORS['General Services'] },
    { name: 'Income', value: 'Income', color: CATEGORY_COLORS['Income'] },
    { name: 'Transfers', value: 'Transfer Out', color: CATEGORY_COLORS['Transfer Out'] },
    { name: 'Loans', value: 'Loan Payments', color: CATEGORY_COLORS['Loan Payments'] },
    { name: 'Fees', value: 'Bank Fees', color: CATEGORY_COLORS['Bank Fees'] },
    { name: 'Other', value: 'Other', color: CATEGORY_COLORS['other'] },
  ];
}

export default {
  CATEGORY_COLORS,
  getCategoryColor,
  formatCategoryName,
  getCategories,
};
