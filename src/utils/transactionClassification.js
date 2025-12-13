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

export function isCreditTransaction(tx) {
  const type = normalizeTransactionType(tx);

  if (type === 'credit' || type === 'deposit' || type === 'income' || type === 'refund') return true;
  if (type === 'debit' || type === 'payment' || type === 'purchase' || type === 'withdrawal' || type === 'expense') return false;
  if (type === 'transfer') return false;

  const amount = getTransactionAmountNumber(tx);
  if (amount < 0) return true;

  const description = String(tx?.description ?? tx?.merchant ?? tx?.name ?? '')
    .trim()
    .toLowerCase();

  if (
    description.includes('deposit') ||
    description.includes('salary') ||
    description.includes('payroll') ||
    description.includes('paycheck') ||
    description.includes('income') ||
    description.includes('refund') ||
    description.includes('interest') ||
    description.includes('dividend') ||
    description.includes('transfer in')
  ) {
    return true;
  }

  return false;
}

export function isTransferTransaction(tx) {
  const type = normalizeTransactionType(tx);
  return type === 'transfer';
}

export function isDebitTransaction(tx) {
  const type = normalizeTransactionType(tx);

  if (type === 'debit' || type === 'payment' || type === 'purchase' || type === 'withdrawal' || type === 'expense') return true;
  if (type === 'credit' || type === 'deposit' || type === 'income' || type === 'refund') return false;
  if (type === 'transfer') return false;

  const amount = getTransactionAmountNumber(tx);
  if (amount < 0) return false;

  const description = String(tx?.description ?? tx?.merchant ?? tx?.name ?? '')
    .trim()
    .toLowerCase();

  if (
    description.includes('purchase') ||
    description.includes('payment') ||
    description.includes('bill') ||
    description.includes('fee') ||
    description.includes('charge') ||
    description.includes('withdrawal') ||
    description.includes('debit')
  ) {
    return true;
  }

  // If we don't know, default to debit/expense (safer for spending views)
  return true;
}

export function getTransactionAmountAbs(tx) {
  return Math.abs(getTransactionAmountNumber(tx));
}

export function getSignedTransactionAmount(tx) {
  const abs = getTransactionAmountAbs(tx);
  if (isTransferTransaction(tx)) return 0;
  if (isCreditTransaction(tx)) return abs;
  if (isDebitTransaction(tx)) return -abs;
  return getTransactionAmountNumber(tx);
}
