/**
 * Analytics Utility Functions
 */

export const formatCurrency = (value) => {
  if (value === null || value === undefined) return "$0";
  const num = Number(value) || 0;
  const sign = num < 0 ? "-" : "";
  return `${sign}$${Math.abs(num).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatCurrencyFull = (value) => {
  if (value === null || value === undefined) return "$0";
  const num = Number(value) || 0;
  const sign = num < 0 ? "-" : "";
  return `${sign}$${Math.abs(num).toLocaleString()}`;
};

// Map 0–1 ratio to heat color from green → yellow → red
export const getHeatColor = (ratio) => {
  const t = Math.max(0, Math.min(1, ratio || 0));
  // 0 = green (120deg), 1 = red (0deg)
  const hue = 120 - 120 * t;
  return `hsl(${hue}, 80%, 45%)`;
};

// Simple high-level category classifier for merchants/transactions
export const getSimpleCategory = (tx) => {
  const rawCategory =
    tx.category ||
    tx.personal_finance_category?.primary ||
    tx.personal_finance_category?.detailed ||
    "";
  const rawMerchant =
    tx.merchantName ||
    tx.vendorName ||
    tx.name ||
    tx.merchant ||
    "";

  const text = `${rawCategory} ${rawMerchant}`.toLowerCase();

  // Income & refunds
  if (
    text.includes("salary") ||
    text.includes("payroll") ||
    text.includes("paycheck") ||
    text.includes("income") ||
    text.includes("refund") ||
    text.includes("rebate") ||
    text.includes("cashback") ||
    text.includes("interest income") ||
    text.includes("dividend")
  ) {
    return "Income & Refunds";
  }

  // Food & Drinks
  if (
    text.includes("food") ||
    text.includes("dining") ||
    text.includes("restaurant") ||
    text.includes("cafe") ||
    text.includes("coffee") ||
    text.includes("grocery") ||
    text.includes("supermarket") ||
    text.includes("burger") ||
    text.includes("pizza") ||
    text.includes("starbucks") ||
    text.includes("dunkin") ||
    text.includes("doordash") ||
    text.includes("uber eats") ||
    text.includes("grubhub")
  ) {
    return "Food & Drinks";
  }

  // Transport & travel
  if (
    text.includes("uber") ||
    text.includes("lyft") ||
    text.includes("taxi") ||
    text.includes("metro") ||
    text.includes("train") ||
    text.includes("bus") ||
    text.includes("fuel") ||
    text.includes("gas") ||
    text.includes("parking") ||
    text.includes("toll")
  ) {
    return "Transport";
  }

  // Housing, rent, stays
  if (
    text.includes("rent") ||
    text.includes("mortgage") ||
    text.includes("airbnb") ||
    text.includes("hotel") ||
    text.includes("booking") ||
    text.includes("stay")
  ) {
    return "Housing & Stay";
  }

  // Shopping & general retail
  if (
    text.includes("amazon") ||
    text.includes("walmart") ||
    text.includes("target") ||
    text.includes("shopping") ||
    text.includes("store")
  ) {
    return "Shopping";
  }

  // Health & wellness
  if (
    text.includes("gym") ||
    text.includes("fitness") ||
    text.includes("health") ||
    text.includes("clinic") ||
    text.includes("pharmacy") ||
    text.includes("doctor")
  ) {
    return "Health & Wellness";
  }

  // Technology & Software
  if (
    text.includes("technology") ||
    text.includes("software") ||
    text.includes("digital") ||
    text.includes("icloud") ||
    text.includes("google") ||
    text.includes("microsoft") ||
    text.includes("apple") ||
    text.includes("adobe") ||
    text.includes("github") ||
    text.includes("openai") ||
    text.includes("aws") ||
    text.includes("azure") ||
    text.includes("heroku") ||
    text.includes("tech")
  ) {
    return "Technology";
  }

  // Entertainment
  if (
    text.includes("netflix") ||
    text.includes("spotify") ||
    text.includes("prime video") ||
    text.includes("cinema") ||
    text.includes("movie")
  ) {
    return "Entertainment";
  }

  // Bills & utilities
  if (
    text.includes("internet") ||
    text.includes("broadband") ||
    text.includes("mobile") ||
    text.includes("phone") ||
    text.includes("electric") ||
    text.includes("water") ||
    text.includes("utility")
  ) {
    return "Bills & Utilities";
  }

  // Financial fees & charges
  if (
    text.includes("fee") ||
    text.includes("charge") ||
    text.includes("overdraft") ||
    text.includes("atm") ||
    text.includes("wire") ||
    text.includes("transfer") ||
    text.includes("bank") ||
    text.includes("interest charge")
  ) {
    return "Financial & Fees";
  }

  // Unclassified – let treemap skip instead of showing a generic "Other"
  return null;
};
