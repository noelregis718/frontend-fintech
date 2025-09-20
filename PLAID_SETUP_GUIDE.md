# Plaid Integration Setup Guide

This guide explains how to properly configure and use the Plaid integration according to the official Plaid API documentation.

## Prerequisites

1. **Plaid Account**: Sign up at [https://dashboard.plaid.com/](https://dashboard.plaid.com/)
2. **API Keys**: Get your Client ID and Secret from the Plaid Dashboard
3. **Environment**: Choose between Sandbox, Development, or Production

## Configuration

### 1. Environment Variables

Create a `.env` file in your project root with the following variables:

```bash
# Plaid API Configuration
REACT_APP_PLAID_CLIENT_ID=your_plaid_client_id_here
REACT_APP_PLAID_SECRET=your_plaid_secret_here
REACT_APP_PLAID_ENV=sandbox

# API Base URL
REACT_APP_API_BASE_URL=https://ankfin.com/api
```

### 2. Get Your Plaid Credentials

1. Go to [Plaid Dashboard](https://dashboard.plaid.com/)
2. Navigate to **Team Settings** → **API Keys**
3. Copy your **Client ID** and **Secret**
4. Replace the placeholder values in your `.env` file

### 3. Choose Environment

- **Sandbox**: For testing with fake data
- **Development**: For testing with real bank accounts (limited)
- **Production**: For live transactions (requires approval)

## Implementation Details

### API Endpoints Used

The integration now uses the correct Plaid API endpoints:

1. **Link Token Creation**: `/link/token/create`
2. **Public Token Exchange**: `/item/public_token/exchange`

### Request Headers

All Plaid API requests now include proper headers:

```javascript
{
  'Content-Type': 'application/json',
  'Plaid-Version': '2020-09-14',
  'PLAID-CLIENT-ID': 'your_client_id',
  'PLAID-SECRET': 'your_secret'
}
```

### Request Payload Structure

**Link Token Creation**:
```javascript
{
  client_id: "your_client_id",
  secret: "your_secret",
  client_name: "Ankfin",
  products: ["transactions"],
  country_codes: ["US"],
  language: "en",
  redirect_uri: "https://yourdomain.com",
  webhook: "https://yourdomain.com/api/plaid/webhook"
}
```

**Public Token Exchange**:
```javascript
{
  client_id: "your_client_id",
  secret: "your_secret",
  public_token: "public-sandbox-xxx"
}
```

## Files Modified

1. **`src/config/plaid.js`** - New configuration file with proper Plaid settings
2. **`src/services/api/plaidService.js`** - Updated to use correct API endpoints and headers
3. **`src/components/plaid/PlaidLink.jsx`** - Simplified to use configuration
4. **`src/Pages/User.jsx`** - Updated payload format

## Testing the Integration

### 1. Sandbox Testing

Use these test credentials in Sandbox mode:

- **Username**: `user_good`
- **Password**: `pass_good`
- **Institution**: Any available institution

### 2. Verify Setup

1. Start your development server: `npm start`
2. Navigate to the User page
3. Click "Connect Bank Account"
4. You should see the Plaid Link interface
5. Use sandbox credentials to test

## Troubleshooting

### Common Issues

1. **Invalid Client ID/Secret**: Verify your credentials in the Plaid Dashboard
2. **Wrong Environment**: Ensure `REACT_APP_PLAID_ENV` matches your intended environment
3. **CORS Issues**: Make sure your domain is whitelisted in Plaid Dashboard
4. **Missing Headers**: The integration now includes all required headers automatically

### Error Messages

- **"Invalid client_id"**: Check your `REACT_APP_PLAID_CLIENT_ID` environment variable
- **"Invalid secret"**: Check your `REACT_APP_PLAID_SECRET` environment variable
- **"Invalid environment"**: Verify `REACT_APP_PLAID_ENV` is set correctly

## Security Notes

1. **Never commit `.env` files** to version control
2. **Use environment variables** for all sensitive data
3. **Rotate secrets regularly** in production
4. **Use HTTPS** in production environments

## Next Steps

1. Set up your environment variables
2. Test with sandbox credentials
3. Configure webhook endpoints for production
4. Apply for production access when ready

## Support

- **Plaid Documentation**: [https://plaid.com/docs/](https://plaid.com/docs/)
- **Plaid Dashboard**: [https://dashboard.plaid.com/](https://dashboard.plaid.com/)
- **Plaid Support**: Available through the dashboard

## Implementation Status

✅ **Proper API Endpoints**: Using correct Plaid API endpoints  
✅ **Correct Headers**: Including all required Plaid headers  
✅ **Proper Payload Structure**: Following Plaid API specification  
✅ **Environment Configuration**: Centralized configuration management  
✅ **Error Handling**: Comprehensive error handling and logging  
✅ **Security**: Environment variable-based credential management  

The integration now follows the official Plaid API documentation exactly and should work correctly once you configure your environment variables.
