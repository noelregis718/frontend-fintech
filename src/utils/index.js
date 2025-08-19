export function createPageUrl(pageName) {
  const routes = {
    Dashboard: "/",
    Chat: "/chat",
    Goals: "/goals",
    SmartSavingsBuckets: "/smart-savings-buckets",
    CashFlow: "/cashflow",
    Bills: "/bills",
    Marketplace: "/marketplace",
    Receipts: "/receipts",
    Taxes: "/taxes",
    Transactions: "/transactions"
  };
  
  return routes[pageName] || "/";
}
