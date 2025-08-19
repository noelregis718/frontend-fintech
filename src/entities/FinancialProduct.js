{
  "name": "FinancialProduct",
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "description": "Product name, e.g., 'High-Yield Savings Account'"
    },
    "provider": {
      "type": "string",
      "description": "Company offering the product"
    },
    "category": {
      "type": "string",
      "enum": [
        "savings",
        "investment",
        "credit_card",
        "loan",
        "insurance"
      ],
      "description": "Product category"
    },
    "description": {
      "type": "string",
      "description": "Brief description of the product"
    },
    "apy": {
      "type": "number",
      "description": "Annual Percentage Yield (for savings/investments)"
    },
    "term_length_months": {
      "type": "number",
      "description": "Term length in months (for CDs, loans)"
    },
    "fees": {
      "type": "string",
      "description": "Summary of associated fees"
    },
    "key_benefits": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "List of key benefits"
    },
    "simplified_details": {
      "type": "object",
      "description": "AI-simplified breakdown of product details",
      "properties": {
        "what_it_is": {
          "type": "string"
        },
        "best_for": {
          "type": "string"
        },
        "risks": {
          "type": "string"
        },
        "pro_tip": {
          "type": "string"
        }
      }
    },
    "provider_logo_url": {
      "type": "string"
    }
  },
  "required": [
    "name",
    "provider",
    "category",
    "description"
  ]
}
