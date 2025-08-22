import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('/api/users/profile', () => {
    return HttpResponse.json({
      id: 'user_1',
      email: 'user@example.com',
      full_name: 'Mock User',
      subscription_tier: 'free',
      preferences: { currency: 'USD', timezone: 'America/New_York' }
    });
  }),
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      success: true,
      tokens: {
        access_token: 'mock_access_token',
        refresh_token: 'mock_refresh_token',
        expires_in: 900,
        token_type: 'Bearer'
      },
      data: {
        user: {
          id: 'user_1',
          email: body?.email || 'user@example.com',
          full_name: 'Mock User'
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
          id: 'new_user',
          email: body?.email,
          full_name: body?.full_name
        }
      }
    }, { status: 201 });
  }),
  http.post('/api/auth/refresh', async ({ request }) => {
    return HttpResponse.json({
      success: true,
      tokens: {
        access_token: 'mock_access_token_refreshed',
        refresh_token: 'mock_refresh_token_refreshed',
        expires_in: 900,
        token_type: 'Bearer'
      }
    });
  }),
  http.get('/api/transactions', ({ request }) => {
    return HttpResponse.json({
      success: true,
      data: [
        { id: 'tx1', date: '2024-02-01', description: 'Coffee', category: 'food', type: 'expense', amount: 4.5, tax_deductible: false },
        { id: 'tx2', date: '2024-02-02', description: 'Salary', category: 'income', type: 'income', amount: 2000, tax_deductible: false },
      ],
      pagination: { current_page: 1, total_pages: 1 }
    });
  }),
  http.get('/api/savings-goals', () => {
    return HttpResponse.json({ success: true, data: [] });
  }),
  http.get('/api/cash-flow/forecast', ({ request }) => {
    const url = new URL(request.url);
    const period = url.searchParams.get('period') || 'monthly';
    const monthsAhead = parseInt(url.searchParams.get('months_ahead')) || 3;
    
    // Generate projected balances based on period and months ahead
    const projectedBalances = [];
    const startDate = new Date();
    
    for (let i = 0; i < (period === 'weekly' ? 14 : monthsAhead * 30); i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      
      projectedBalances.push({
        date: date.toISOString().slice(0, 10),
        balance: 5240.30 + (i * 150) + (Math.random() * 200 - 100),
        income: i % 14 === 0 ? 3500 : 0, // Income every 2 weeks
        expenses: 2850.85 + (Math.random() * 100 - 50),
        savings_contributions: 500,
        confidence: 0.85 + (Math.random() * 0.1)
      });
    }
    
    return HttpResponse.json({
      success: true,
      data: {
        current_balance: 5240.30,
        forecast_period: period,
        scenarios: {
          base: {
            projected_balances: projectedBalances,
            summary: {
              total_income: 21000,
              total_expenses: 17105,
              net_change: 3895,
              runway_months: 15
            }
          },
          optimistic: {
            projected_balances: projectedBalances.map(b => ({
              ...b,
              balance: b.balance * 1.1,
              income: b.income * 1.05
            })),
            summary: {
              total_income: 22050,
              total_expenses: 16250,
              net_change: 5800,
              runway_months: 18
            }
          },
          pessimistic: {
            projected_balances: projectedBalances.map(b => ({
              ...b,
              balance: b.balance * 0.9,
              expenses: b.expenses * 1.1
            })),
            summary: {
              total_income: 19950,
              total_expenses: 18816,
              net_change: 1134,
              runway_months: 8
            }
          }
        },
        insights: [
          "Your cash flow looks healthy for the next 6 months",
          "Consider increasing emergency fund contributions",
          "You have a good buffer for unexpected expenses"
        ],
        risk_factors: [
          {
            type: "large_expense",
            description: "Car insurance due in March",
            amount: 800,
            impact: "medium"
          },
          {
            type: "income_variability",
            description: "Freelance income may fluctuate",
            amount: 500,
            impact: "low"
          }
        ]
      }
    });
  }),
  http.get('/api/goals', () => HttpResponse.json({ success: true, data: [] })),
  http.get('/api/bills', () => HttpResponse.json({ success: true, data: [] })),
  http.put('/api/bills/:id', async ({ params, request }) => {
    const updates = await request.json();
    return HttpResponse.json({ success: true, data: { id: params.id, ...updates } });
  }),
  http.post('/api/bills', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ success: true, data: { id: 'bill1', ...body } }, { status: 201 });
  }),
  http.get('/api/analytics/spending', ({ request }) => {
    return HttpResponse.json({
      success: true,
      data: {
        spending_by_category: [
          { category: 'food', amount: 120 },
          { category: 'transport', amount: 80 }
        ]
      }
    });
  }),
  http.get('/api/receipts', () => {
    return HttpResponse.json({ success: true, data: [] });
  }),
  http.post('/api/receipts/upload', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      success: true,
      data: {
        id: 'receipt_1',
        image_url: '/placeholder.png',
        extracted_data: {
          vendor: 'Target',
          total_amount: 47.85,
          date: new Date().toISOString().slice(0,10),
          category: 'shopping'
        },
        confidence_score: 0.9
      }
    }, { status: 201 });
  }),
  http.post('/api/receipts/:id/create-transaction', async ({ params, request }) => {
    return HttpResponse.json({ success: true, data: { transaction_id: 'txn_from_receipt', receipt_id: params.id } });
  }),
  http.post('/api/cash-flow/scenarios', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      success: true,
      data: {
        id: 'scenario_1',
        name: body.name || 'Custom Scenario',
        description: body.description || 'AI-generated scenario analysis',
        timeline_months: body.timeline_months || 1,
        impact_analysis: {
          can_afford: body.one_time_expenses?.[0]?.amount < 2000,
          impact: `This scenario would reduce your cash runway by ${Math.ceil(body.one_time_expenses?.[0]?.amount / 100)} days`,
          recommendation: body.one_time_expenses?.[0]?.amount < 2000 
            ? 'This expense is manageable within your current cash flow.' 
            : 'Consider spreading this expense over multiple months.',
          alternative: body.one_time_expenses?.[0]?.amount > 2000 
            ? 'Consider a payment plan or financing option.' 
            : null
        },
        created_at: new Date().toISOString()
      }
    }, { status: 201 });
  }),
  http.get('/api/cash-flow/scenarios', () => {
    return HttpResponse.json({
      success: true,
      data: [
        {
          id: 'scenario_1',
          name: 'Home Purchase',
          description: 'Impact of buying a house',
          timeline_months: 12,
          created_at: '2024-01-15T10:00:00Z'
        }
      ]
    });
  }),
];


