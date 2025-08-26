export function createPageUrl(pageName) {
  const routes = {
    Dashboard: "/app",
    Chat: "/chat",
    Goals: "/goals",
    SmartSavingsBuckets: "/smart-savings-buckets",
    CashFlow: "/cash-flow",
    Bills: "/bills",
    Marketplace: "/marketplace",
    Receipts: "/receipts",
    Taxes: "/taxes",
    Transactions: "/transactions"
  };
  
  return routes[pageName] || "/";
}
