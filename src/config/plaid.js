// Plaid Configuration - Backend Proxy Only
// All Plaid API calls go through backend proxy endpoints

// Backend API Configuration
export const PLAID_CONFIG = {
  // Backend base URL (apiClient handles this automatically)
  baseUrl: '/plaid',
  
  // Default products for link token creation
  defaultProducts: ['transactions', 'liabilities'],
  
  // Default country codes
  defaultCountryCodes: ['US'],
  
  // Default language
  defaultLanguage: 'en',
  
  // Client name
  clientName: 'AnkFin'
};

// Default payload for link token creation (backend handles credentials)
export const getDefaultLinkTokenPayload = (overrides = {}) => {
  return {
    client_name: PLAID_CONFIG.clientName,
    products: PLAID_CONFIG.defaultProducts,
    country_codes: PLAID_CONFIG.defaultCountryCodes,
    language: PLAID_CONFIG.defaultLanguage,
    ...overrides
  };
};

// Default payload for public token exchange (backend handles credentials)
export const getDefaultExchangePayload = (publicToken, overrides = {}) => {
  return {
    public_token: publicToken,
    ...overrides
  };
};

// Note: All Plaid API credentials are handled securely by the backend
// Frontend only sends minimal payload to backend proxy endpoints
