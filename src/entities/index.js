// Mock entity classes with static methods
// Simple in-memory stores for demo persistence within the running session
const __IN_MEMORY_DB__ = {
  receipts: [],
};

function readReceiptsFromStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem('ankfin_receipts');
      return raw ? JSON.parse(raw) : [];
    }
  } catch (_) {}
  return [...__IN_MEMORY_DB__.receipts];
}

function writeReceiptsToStorage(items) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('ankfin_receipts', JSON.stringify(items));
    }
  } catch (_) {}
  __IN_MEMORY_DB__.receipts = [...items];
}

class MockEntity {
  static async list(sortBy = '-created_date', limit = 50) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return [];
  }

  static async filter(filters = {}, sortBy = '-created_date', limit = 50) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return [];
  }

  static async create(data) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return { id: 'mock_' + Date.now(), ...data };
  }

  static async update(id, data) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return { id, ...data };
  }

  static async delete(id) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return true;
  }
}

// User entity with mock data
export class User extends MockEntity {
  static async me() {
    await new Promise(resolve => setTimeout(resolve, 300));
    return {
      id: 'user_1',
      full_name: 'John Doe',
      email: 'john@example.com',
      avatar_url: 'https://via.placeholder.com/150',
      preferences: {
        currency: 'USD',
        timezone: 'America/New_York'
      },
      created_at: '2024-01-01T00:00:00Z',
      last_login: new Date().toISOString()
    };
  }
}

// Transaction entity with mock data
export class Transaction extends MockEntity {
  static async list(sortBy = '-date', limit = 50) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return [
      {
        id: 'txn_1',
        description: 'Grocery Shopping',
        amount: 85.50,
        category: 'food',
        type: 'expense',
        date: '2024-01-15',
        merchant: 'Whole Foods',
        is_recurring: false,
        tax_deductible: false
      },
      {
        id: 'txn_2',
        description: 'Salary Deposit',
        amount: 5000.00,
        category: 'income',
        type: 'income',
        date: '2024-01-15',
        merchant: 'Employer Inc',
        is_recurring: true,
        tax_deductible: false
      },
      {
        id: 'txn_3',
        description: 'Netflix Subscription',
        amount: 15.99,
        category: 'entertainment',
        type: 'expense',
        date: '2024-01-14',
        merchant: 'Netflix',
        is_recurring: true,
        tax_deductible: false
      }
    ];
  }
}

// SavingsGoal entity with mock data
export class SavingsGoal extends MockEntity {
  static async list(sortBy = '-created_date', limit = 50) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return [
      {
        id: 'goal_1',
        title: 'Emergency Fund',
        description: 'Save for unexpected expenses',
        target_amount: 10000,
        current_amount: 3500,
        target_date: '2024-12-31',
        monthly_contribution: 500,
        priority: 'high',
        category: 'emergency',
        is_active: true,
        is_locked: false
      },
      {
        id: 'goal_2',
        title: 'Vacation Fund',
        description: 'Save for summer vacation',
        target_amount: 3000,
        current_amount: 1200,
        target_date: '2024-06-30',
        monthly_contribution: 300,
        priority: 'medium',
        category: 'vacation',
        is_active: true,
        is_locked: false
      }
    ];
  }
}

// Bill entity with mock data
export class Bill extends MockEntity {
  static async list(sortBy = '-due_date', limit = 50) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return [
      {
        id: 'bill_1',
        name: 'Electric Bill',
        vendor: 'ConEd',
        amount: 89.99,
        due_date: '2024-01-20',
        category: 'utilities',
        frequency: 'monthly',
        autopay_enabled: true,
        is_recurring: true,
        status: 'pending',
        ai_detected: false
      },
      {
        id: 'bill_2',
        name: 'Netflix Subscription',
        vendor: 'Netflix',
        amount: 15.99,
        due_date: '2024-01-25',
        category: 'subscription',
        frequency: 'monthly',
        autopay_enabled: true,
        is_recurring: true,
        status: 'pending',
        ai_detected: true
      }
    ];
  }
}

// ChatMessage entity with mock data
export class ChatMessage extends MockEntity {
  static async list(sortBy = '-timestamp', limit = 50) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return [
      {
        id: 'msg_1',
        message: 'Hi there! 👋 I\'m your AI financial advisor. How can I help you today?',
        sender: 'ai',
        timestamp: new Date().toISOString(),
        message_type: 'text'
      }
    ];
  }
}

// CashFlowForecast entity with mock data
export class CashFlowForecast extends MockEntity {
  static async list(sortBy = '-forecast_date', limit = 50) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return [
      {
        id: 'forecast_1',
        forecast_date: '2024-01-15',
        predicted_balance: 4847.50,
        confidence_level: 0.95,
        income_prediction: 5000,
        expense_prediction: 2200,
        forecast_period: 'monthly',
        risk_factors: ['Upcoming large bill payment'],
        recommendations: ['Consider delaying non-essential purchases'],
        runway_days: 47
      }
    ];
  }
}

// FinancialProduct entity with mock data
export class FinancialProduct extends MockEntity {
  static async list(sortBy = '-created_date', limit = 50) {
    await new Promise(resolve => setTimeout(resolve, 500));
    // Return empty to avoid showing demo products in the marketplace UI
    return [];
  }
}

// Receipt entity with mock data
export class Receipt extends MockEntity {
  static async list(sortBy = '-date', limit = 50) {
    await new Promise(resolve => setTimeout(resolve, 500));
    // Load from localStorage (fallback to in-memory) and sort by date desc
    const items = readReceiptsFromStorage();
    items.sort((a, b) => {
      const ad = new Date(a.date || 0).getTime();
      const bd = new Date(b.date || 0).getTime();
      return bd - ad;
    });
    return items.slice(0, limit);
  }

  static async create(data) {
    await new Promise(resolve => setTimeout(resolve, 300));
    const created = { id: 'receipt_' + Date.now(), ...data };
    const items = readReceiptsFromStorage();
    items.unshift(created);
    writeReceiptsToStorage(items);
    return created;
  }
}
