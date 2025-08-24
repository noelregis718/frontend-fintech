import { http, HttpResponse } from 'msw';

export const handlers = [
  // User Profile
  http.get('/api/users/profile', () => {
    return HttpResponse.json({
      id: 'user_1',
      email: 'user@example.com',
      full_name: 'John Doe',
      subscription_tier: 'premium',
      preferences: { 
        currency: 'USD', 
        timezone: 'America/New_York',
        notifications: {
          email: true,
          push: true,
          sms: false
        }
      },
      created_at: '2024-01-15T10:30:00Z',
      last_login: new Date().toISOString()
    });
  }),

  // Authentication
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      success: true,
      tokens: {
        access_token: 'mock_access_token_' + Date.now(),
        refresh_token: 'mock_refresh_token_' + Date.now(),
        expires_in: 3600,
        token_type: 'Bearer'
      },
      data: {
        user: {
          id: 'user_1',
          email: body?.email || 'user@example.com',
          full_name: 'John Doe',
          subscription_tier: 'premium'
        }
      }
    });
  }),

  http.post('/api/auth/register', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      success: true,
      data: {
        user: {
          id: 'new_user_' + Date.now(),
          email: body?.email,
          full_name: body?.full_name,
          subscription_tier: 'free'
        }
      }
    }, { status: 201 });
  }),

  http.post('/api/auth/refresh', async ({ request }) => {
    return HttpResponse.json({
      success: true,
      tokens: {
        access_token: 'mock_access_token_refreshed_' + Date.now(),
        refresh_token: 'mock_refresh_token_refreshed_' + Date.now(),
        expires_in: 3600,
        token_type: 'Bearer'
      }
    });
  }),

  // Transactions
  http.get('/api/transactions', ({ request }) => {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page')) || 1;
    const limit = parseInt(url.searchParams.get('limit')) || 10;
    const category = url.searchParams.get('category');
    const type = url.searchParams.get('type');

    const mockTransactions = [
      { 
        id: 'tx1', 
        date: '2024-02-01', 
        description: 'Starbucks Coffee', 
        category: 'food', 
        type: 'expense', 
        amount: 4.50, 
        tax_deductible: false,
        merchant: 'Starbucks',
        location: 'New York, NY',
        tags: ['coffee', 'daily']
      },
      { 
        id: 'tx2', 
        date: '2024-02-02', 
        description: 'Salary Deposit', 
        category: 'income', 
        type: 'income', 
        amount: 5000.00, 
        tax_deductible: false,
        merchant: 'Tech Corp',
        tags: ['salary', 'monthly']
      },
      { 
        id: 'tx3', 
        date: '2024-02-03', 
        description: 'Uber Ride', 
        category: 'transport', 
        type: 'expense', 
        amount: 25.00, 
        tax_deductible: false,
        merchant: 'Uber',
        location: 'New York, NY',
        tags: ['transport', 'ride-share']
      },
      { 
        id: 'tx4', 
        date: '2024-02-04', 
        description: 'Grocery Shopping', 
        category: 'food', 
        type: 'expense', 
        amount: 85.75, 
        tax_deductible: false,
        merchant: 'Whole Foods',
        location: 'New York, NY',
        tags: ['groceries', 'weekly']
      },
      { 
        id: 'tx5', 
        date: '2024-02-05', 
        description: 'Netflix Subscription', 
        category: 'entertainment', 
        type: 'expense', 
        amount: 15.99, 
        tax_deductible: false,
        merchant: 'Netflix',
        tags: ['subscription', 'entertainment']
      }
    ];

    // Filter transactions based on query parameters
    let filteredTransactions = mockTransactions;
    if (category) {
      filteredTransactions = filteredTransactions.filter(tx => tx.category === category);
    }
    if (type) {
      filteredTransactions = filteredTransactions.filter(tx => tx.type === type);
    }

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedTransactions = filteredTransactions.slice(startIndex, endIndex);

    return HttpResponse.json({
      success: true,
      data: paginatedTransactions,
      pagination: { 
        current_page: page, 
        total_pages: Math.ceil(filteredTransactions.length / limit),
        total_items: filteredTransactions.length,
        items_per_page: limit
      }
    });
  }),

  // Savings Goals
  http.get('/api/savings-goals', () => {
    return HttpResponse.json({ 
      success: true, 
      data: [
        {
          id: 'goal1',
          name: 'Emergency Fund',
          target_amount: 10000,
          current_amount: 6500,
          target_date: '2024-12-31',
          category: 'emergency',
          status: 'active',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-02-01T00:00:00Z'
        },
        {
          id: 'goal2',
          name: 'Vacation Fund',
          target_amount: 5000,
          current_amount: 1200,
          target_date: '2024-06-30',
          category: 'travel',
          status: 'active',
          created_at: '2024-01-15T00:00:00Z',
          updated_at: '2024-02-01T00:00:00Z'
        },
        {
          id: 'goal3',
          name: 'New Car',
          target_amount: 25000,
          current_amount: 8000,
          target_date: '2025-03-31',
          category: 'vehicle',
          status: 'active',
          created_at: '2024-01-20T00:00:00Z',
          updated_at: '2024-02-01T00:00:00Z'
        }
      ]
    });
  }),

  // Bills
  http.get('/api/bills', () => {
    return HttpResponse.json({ 
      success: true, 
      data: [
        {
          id: 'bill1',
          name: 'Rent',
          amount: 2500,
          due_date: '2024-02-15',
          category: 'housing',
          status: 'pending',
          auto_pay: true,
          merchant: 'Landlord LLC',
          recurring: true,
          frequency: 'monthly'
        },
        {
          id: 'bill2',
          name: 'Electricity',
          amount: 120.50,
          due_date: '2024-02-20',
          category: 'utilities',
          status: 'pending',
          auto_pay: false,
          merchant: 'ConEdison',
          recurring: true,
          frequency: 'monthly'
        },
        {
          id: 'bill3',
          name: 'Internet',
          amount: 89.99,
          due_date: '2024-02-25',
          category: 'utilities',
          status: 'pending',
          auto_pay: true,
          merchant: 'Verizon',
          recurring: true,
          frequency: 'monthly'
        }
      ]
    });
  }),

  http.post('/api/bills', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ 
      success: true, 
      data: { 
        id: 'bill_' + Date.now(), 
        ...body,
        status: 'pending',
        created_at: new Date().toISOString()
      } 
    }, { status: 201 });
  }),

  http.put('/api/bills/:id', async ({ params, request }) => {
    const updates = await request.json();
    return HttpResponse.json({ 
      success: true, 
      data: { 
        id: params.id, 
        ...updates,
        updated_at: new Date().toISOString()
      } 
    });
  }),

  // Cash Flow Forecast
  http.get('/api/cash-flow/forecast', ({ request }) => {
    const url = new URL(request.url);
    const months = parseInt(url.searchParams.get('months')) || 6;

    const forecast = [];
    const currentDate = new Date();
    
    for (let i = 0; i < months; i++) {
      const date = new Date(currentDate);
      date.setMonth(date.getMonth() + i);
      
      forecast.push({
        month: date.toISOString().slice(0, 7), // YYYY-MM format
        income: 5000 + Math.random() * 1000,
        expenses: 3500 + Math.random() * 500,
        savings: 1500 + Math.random() * 300,
        net_cash_flow: 1000 + Math.random() * 200
      });
    }

    return HttpResponse.json({
      success: true,
      data: {
        forecast,
        summary: {
          total_income: forecast.reduce((sum, month) => sum + month.income, 0),
          total_expenses: forecast.reduce((sum, month) => sum + month.expenses, 0),
          total_savings: forecast.reduce((sum, month) => sum + month.savings, 0),
          average_net_cash_flow: forecast.reduce((sum, month) => sum + month.net_cash_flow, 0) / forecast.length
        }
      }
    });
  }),

  // Analytics
  http.get('/api/analytics/spending', ({ request }) => {
    const url = new URL(request.url);
    const period = url.searchParams.get('period') || 'month';

    return HttpResponse.json({
      success: true,
      data: {
        spending_by_category: [
          { category: 'food', amount: 450.25, percentage: 25 },
          { category: 'transport', amount: 320.50, percentage: 18 },
          { category: 'entertainment', amount: 280.00, percentage: 16 },
          { category: 'utilities', amount: 250.00, percentage: 14 },
          { category: 'shopping', amount: 200.00, percentage: 11 },
          { category: 'healthcare', amount: 150.00, percentage: 8 },
          { category: 'other', amount: 100.00, percentage: 6 }
        ],
        spending_trends: {
          current_period: 1750.75,
          previous_period: 1650.50,
          change_percentage: 6.08
        },
        top_merchants: [
          { merchant: 'Starbucks', amount: 120.50, transactions: 15 },
          { merchant: 'Uber', amount: 95.00, transactions: 8 },
          { merchant: 'Whole Foods', amount: 85.75, transactions: 3 },
          { merchant: 'Netflix', amount: 15.99, transactions: 1 }
        ]
      }
    });
  }),

  // Receipts
  http.get('/api/receipts', () => {
    return HttpResponse.json({ 
      success: true, 
      data: [
        {
          id: 'receipt1',
          image_url: '/receipts/receipt1.jpg',
          extracted_data: {
            vendor: 'Target',
            total_amount: 47.85,
            date: '2024-02-01',
            category: 'shopping',
            items: [
              { name: 'Paper Towels', price: 12.99 },
              { name: 'Laundry Detergent', price: 15.99 },
              { name: 'Snacks', price: 18.87 }
            ]
          },
          confidence_score: 0.95,
          status: 'processed',
          created_at: '2024-02-01T15:30:00Z'
        }
      ]
    });
  }),

  http.post('/api/receipts/upload', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      success: true,
      data: {
        id: 'receipt_' + Date.now(),
        image_url: body.image_url || '/placeholder.png',
        extracted_data: {
          vendor: 'Target',
          total_amount: 47.85,
          date: new Date().toISOString().slice(0,10),
          category: 'shopping',
          items: [
            { name: 'Paper Towels', price: 12.99 },
            { name: 'Laundry Detergent', price: 15.99 },
            { name: 'Snacks', price: 18.87 }
          ]
        },
        confidence_score: 0.9,
        status: 'processing'
      }
    }, { status: 201 });
  }),

  http.post('/api/receipts/:id/create-transaction', async ({ params, request }) => {
    return HttpResponse.json({ 
      success: true, 
      data: { 
        transaction_id: 'txn_from_receipt_' + Date.now(), 
        receipt_id: params.id 
      } 
    });
  }),

  // Goals (alias for savings-goals)
  http.get('/api/goals', () => {
    return HttpResponse.json({ 
      success: true, 
      data: [
        {
          id: 'goal1',
          name: 'Emergency Fund',
          target_amount: 10000,
          current_amount: 6500,
          target_date: '2024-12-31',
          category: 'emergency',
          status: 'active'
        }
      ]
    });
  }),
];


