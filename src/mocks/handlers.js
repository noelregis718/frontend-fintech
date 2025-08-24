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

  // DISABLED: Cash flow endpoints to test real API integration
  // http.get('/api/cash-flow/forecast', ({ request }) => {
  //   // Mock handler disabled - will cause API calls to fail
  // }),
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

  // DISABLED: Cash flow scenario endpoints to test real API integration
  // http.post('/api/cash-flow/scenarios', async ({ request }) => {
  //   // Mock handler disabled - will cause API calls to fail
  // }),
  // http.get('/api/cash-flow/scenarios', () => {
  //   // Mock handler disabled - will cause API calls to fail
  // }),

];


