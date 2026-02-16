import { useCallback } from 'react';

export const usePlaidBills = () => {
  // Extract Plaid-derived bills from transactions - only show unpaid bills for this month
  const extractPlaidBillsFromTransactions = useCallback((txns = []) => {
    console.log('🔍 extractPlaidBillsFromTransactions called with', txns.length, 'transactions');
    if (!txns || txns.length === 0) {
      console.log('⚠️ No transactions to extract bills from');
      return [];
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    // Group transactions by merchant/vendor to identify recurring bills
    const merchantGroups = {};
    txns.forEach(tx => {
      const merchant = (tx.merchant || tx.name || tx.description || '').trim();
      if (!merchant) return;

      const amount = Math.abs(typeof tx.amount === 'string' ? parseFloat(tx.amount) : (tx.amount ?? 0));
      if (amount === 0) return;

      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      if (isNaN(txDate.getTime())) return;
      txDate.setHours(0, 0, 0, 0);

      const key = merchant.toLowerCase();
      if (!merchantGroups[key]) {
        merchantGroups[key] = [];
      }
      merchantGroups[key].push({
        ...tx,
        amount,
        txDate
      });
    });

    // Identify recurring bills (merchants with multiple transactions) - only unpaid ones
    const unpaidBills = [];

    Object.entries(merchantGroups).forEach(([merchant, transactions]) => {
      if (transactions.length < 2) return; // Need at least 2 transactions to be considered recurring

      // Sort by date (newest first)
      transactions.sort((a, b) => b.txDate - a.txDate);

      // Get the most recent transaction
      const latest = transactions[0];
      const amount = latest.amount;

      // Check if this bill was already paid this month
      const paidThisMonth = transactions.some(tx => {
        const txMonth = tx.txDate.getMonth();
        const txYear = tx.txDate.getFullYear();
        // Allow small amount variance (±$0.50) to account for price changes
        const amountDiff = Math.abs(tx.amount - amount);
        return txMonth === currentMonth && txYear === currentYear && amountDiff <= 0.50;
      });

      if (paidThisMonth) {
        console.log(`✅ ${merchant} already paid this month - excluding from upcoming bills`);
        return; // Skip this bill - already paid
      }

      // Calculate intervals for frequency and "too early" checks
      const intervals = [];
      const dayOfMonth = [];
      for (let i = 0; i < transactions.length - 1; i++) {
        const diff = transactions[i].txDate - transactions[i + 1].txDate;
        intervals.push(diff);
        dayOfMonth.push(transactions[i].txDate.getDate());
      }
      dayOfMonth.push(transactions[transactions.length - 1].txDate.getDate());

      const avgInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
      const avgDaysInterval = avgInterval / (1000 * 60 * 60 * 24);

      // Calculate day of month consistency
      const lastDay = transactions[0].txDate.getDate();
      
      // Strict check: Are all (or most) previous transactions on the same day?
      // We allow a 2-day margin for weekend/holiday shifts.
      const isConsistent = dayOfMonth.every(d => Math.abs(d - lastDay) <= 2 || Math.abs(d - lastDay) >= 28); // Handle month-end wraps
      
      if (!isConsistent) {
        console.log(`❌ ${merchant} - inconsistent day of month pattern (${dayOfMonth.join(', ')}), skipping projection`);
        return;
      }

      // Use the most recent transaction's day as the anchor for the "Same Day" logic
      const anchorDay = lastDay;

      // Calculate expected due date based on the consistent day
      let expectedDueDate = new Date(currentYear, currentMonth, anchorDay);
      expectedDueDate.setHours(0, 0, 0, 0);

      // If the expected day has already passed this month, move to next month
      if (expectedDueDate < today) {
        expectedDueDate = new Date(currentYear, currentMonth + 1, anchorDay);
        expectedDueDate.setHours(0, 0, 0, 0);
      }

      // Also check based on average interval from last transaction
      const lastTxDate = new Date(latest.txDate);
      lastTxDate.setHours(0, 0, 0, 0);
      const daysSinceLastTx = Math.floor((today - lastTxDate) / (1000 * 60 * 60 * 24));

      // Only show if we're approaching or past the expected interval
      if (daysSinceLastTx < avgDaysInterval * 0.5) {
        console.log(`⏳ ${merchant} - too early to show (last paid ${daysSinceLastTx} days ago, interval is ${avgDaysInterval.toFixed(1)} days)`);
        return;
      }

      // Determine category - handle both string and array formats
      const rawCat = latest.category || latest.categories || [];
      const catArray = Array.isArray(rawCat) ? rawCat : [rawCat];
      const cat = catArray.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c || ''))).join(' ');
      let category = 'others';
      if (/utilities|electric|water|gas/.test(cat)) category = 'utilities';
      else if (/telecom|phone|internet|mobile/.test(cat)) category = 'telecom';
      else if (/rent|housing|mortgage/.test(cat)) category = 'housing';
      else if (/insurance/.test(cat)) category = 'insurance';
      else if (/subscription|streaming|entertainment/.test(cat)) category = 'subscriptions';
      else if (/loan|credit/.test(cat)) category = 'loans';

      // Determine frequency
      let frequency = 'monthly';
      if (avgDaysInterval <= 7) frequency = 'weekly';
      else if (avgDaysInterval <= 14) frequency = 'biweekly';
      else if (avgDaysInterval <= 35) frequency = 'monthly';
      else if (avgDaysInterval <= 90) frequency = 'quarterly';
      else frequency = 'yearly';

      unpaidBills.push({
        id: `plaid_${merchant}_${amount}`,
        name: merchant,
        vendor: merchant,
        amount,
        dueDate: expectedDueDate.toISOString(),
        nextDueDate: expectedDueDate.toISOString(),
        category,
        frequency,
        isRecurring: true,
        status: 'pending',
        aiDetected: true,
        source: 'plaid',
        accountId: latest.accountId || latest.account_id,
        accountName: latest.accountName || latest.account_name
      });
    });

    // Also check explicit recurring transactions that might not be grouped
    const explicitRecurring = txns.filter(tx => {
      const rawCat = tx.category || tx.categories || [];
      const catArray = Array.isArray(rawCat) ? rawCat : [rawCat];
      const cat = catArray.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c || ''))).join(' ');
      const isRecurring = !!tx.isRecurring || !!tx.recurring || (tx.recurringPattern && tx.recurringPattern !== 'none');
      const billCategory = /utilities|telecom|internet|phone|water|electric|rent|mortgage|insurance|subscription|streaming|loan|credit card|bill/.test(cat);

      if (!isRecurring && !billCategory) return false;

      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      if (isNaN(txDate.getTime())) return false;
      txDate.setHours(0, 0, 0, 0);

      // Check if already paid this month
      const txMonth = txDate.getMonth();
      const txYear = txDate.getFullYear();
      if (txMonth === currentMonth && txYear === currentYear) {
        return false; // Already paid this month, exclude
      }

      return true;
    });

    // Deduplicate explicit bills against recurring bills we already found
    explicitRecurring.forEach((t, i) => {
      const merchant = (t.merchant || t.name || '').trim().toLowerCase();
      const amount = Math.abs(typeof t.amount === 'string' ? parseFloat(t.amount) : (t.amount ?? 0));

      // Check if we already have this merchant in unpaidBills
      const alreadyAdded = unpaidBills.some(bill =>
        bill.vendor.toLowerCase() === merchant && Math.abs(bill.amount - amount) <= 0.50
      );

      if (alreadyAdded) return; // Skip, already added

      const txDate = new Date(t.date || t.createdAt || t.transaction_date);
      txDate.setHours(0, 0, 0, 0);

      // Calculate next due date based on transaction date
      let nextDueDate = new Date(txDate);
      nextDueDate.setMonth(nextDueDate.getMonth() + 1);
      nextDueDate.setHours(0, 0, 0, 0);

      // If that date is in the past, move to next month
      if (nextDueDate < today) {
        nextDueDate = new Date(today);
        nextDueDate.setMonth(nextDueDate.getMonth() + 1);
        nextDueDate.setDate(txDate.getDate()); // Use same day of month
        nextDueDate.setHours(0, 0, 0, 0);
      }

      const rawCat = t.category || t.categories || [];
      const catArray = Array.isArray(rawCat) ? rawCat : [rawCat];
      const cat = catArray.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c || ''))).join(' ');
      let category = 'others';
      if (/utilities|electric|water|gas/.test(cat)) category = 'utilities';
      else if (/telecom|phone|internet|mobile/.test(cat)) category = 'telecom';
      else if (/rent|housing|mortgage/.test(cat)) category = 'housing';
      else if (/insurance/.test(cat)) category = 'insurance';
      else if (/subscription|streaming|entertainment/.test(cat)) category = 'subscriptions';
      else if (/loan|credit/.test(cat)) category = 'loans';

      unpaidBills.push({
        id: t.id || `plaid_explicit_${i}`,
        name: t.merchant || t.name || 'Bill',
        vendor: t.merchant || t.name || '',
        amount,
        dueDate: nextDueDate.toISOString(),
        nextDueDate: nextDueDate.toISOString(),
        category,
        frequency: t.recurringPattern || 'monthly',
        isRecurring: true,
        status: 'pending',
        aiDetected: true,
        source: 'plaid',
        accountId: t.accountId || t.account_id,
        accountName: t.accountName || t.account_name
      });
    });

    // Deduplicate final list
    const key = b => `${(b.vendor || '').toLowerCase()}_${b.amount.toFixed(2)}`;
    const seen = new Set();
    const deduped = unpaidBills.filter(b => {
      const k = key(b);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    console.log('✨ Final deduplicated unpaid Plaid bills:', deduped.length);
    return deduped;
  }, []);

  return { extractPlaidBillsFromTransactions };
};
