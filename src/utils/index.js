export function createPageUrl(pageName) {
  const routes = {
    Dashboard: "/app",
    NewAnalytics: "/new-analytics",
    Chat: "/chat",
    Goals: "/goals",
    // SmartSavingsBuckets removed
    CashFlow: "/cash-flow",
    Bills: "/bills",
    Receipts: "/receipts",
    Taxes: "/taxes",
    Transactions: "/transactions"
  };
  
  return routes[pageName] || "/";
}
