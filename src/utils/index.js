export function createPageUrl(pageName) {
  const routes = {
    Dashboard: "/app",
    NewAnalytics: "/new-analytics",
    Chat: "/chat",
    Goals: "/goals",
    // SmartSavingsBuckets removed
    CashFlow: "/cash-flow",
    Budget: "/budget",
    Bills: "/bills",
    Receipts: "/receipts",
    Taxes: "/taxes",
    Transactions: "/transactions"
  };
  
  return routes[pageName] || "/";
}
