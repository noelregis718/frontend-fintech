export function normalizeTransactionType(tx) {
  return String(
    tx?.type ??
      tx?.transaction_type ??
      tx?.transactionType ??
      tx?.tx_type ??
      ''
  )
    .trim()
    .toLowerCase();
}

export function getTransactionAmountNumber(tx) {
  const raw = tx?.amount;
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'string') {
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return Number(raw) || 0;
}

/**
 * Determines if a transaction is a credit (income/money coming in).
 * 
 * Classification is based ONLY on the `type` field from backend.
 * - credit = income (money in)
 * - debit = expense (money out)
 * - transfer = treated as expense (money out) unless type says otherwise
 * 
 * No amount-based classification - backend sets the type correctly.
 */
export function isCreditTransaction(tx) {
  const type = normalizeTransactionType(tx);

  // Credit types = income
  if (type === 'credit' || type === 'deposit' || type === 'income' || type === 'refund') {
    return true;
  }

  // Debit types = expense (not income)
  if (type === 'debit' || type === 'payment' || type === 'purchase' || type === 'withdrawal' || type === 'expense' || type === 'transfer') {
    return false;
  }

  // Default: not income (treat as expense)
  return false;
}

export function isTransferTransaction(tx) {
  const type = normalizeTransactionType(tx);
  return type === 'transfer';
}

/**
 * Determines if a transaction is a debit (expense/money going out).
 * 
 * Transfers ARE expenses (money leaving the account).
 */
export function isDebitTransaction(tx) {
  const type = normalizeTransactionType(tx);

  // Debit types = expense (including transfers)
  if (type === 'debit' || type === 'payment' || type === 'purchase' || type === 'withdrawal' || type === 'expense' || type === 'transfer') {
    return true;
  }

  // Credit types = income (not expense)
  if (type === 'credit' || type === 'deposit' || type === 'income' || type === 'refund') {
    return false;
  }

  // Default: treat as expense
  return true;
}

export function getTransactionAmountAbs(tx) {
  return Math.abs(getTransactionAmountNumber(tx));
}

export function getSignedTransactionAmount(tx) {
  const abs = getTransactionAmountAbs(tx);
  // Credits are positive (income), debits are negative (expense)
  if (isCreditTransaction(tx)) return abs;
  if (isDebitTransaction(tx)) return -abs;
  return -abs; // Default to expense
}
