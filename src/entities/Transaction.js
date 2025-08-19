{
  "name": "Transaction",
  "type": "object",
  "properties": {
    "description": {
      "type": "string"
    },
    "amount": {
      "type": "number"
    },
    "category": {
      "type": "string",
      "enum": [
        "food",
        "transport",
        "entertainment",
        "bills",
        "shopping",
        "health",
        "education",
        "income",
        "investment",
        "personal_care",
        "gifts",
        "other"
      ]
    },
    "type": {
      "type": "string",
      "enum": [
        "income",
        "expense"
      ]
    },
    "date": {
      "type": "string",
      "format": "date"
    },
    "merchant": {
      "type": "string"
    },
    "is_recurring": {
      "type": "boolean",
      "default": false
    },
    "tax_deductible": {
      "type": "boolean",
      "default": false,
      "description": "Is this expense potentially tax-deductible?"
    },
    "receipt_id": {
      "type": "string",
      "description": "Associated receipt ID"
    }
  },
  "required": [
    "description",
    "amount",
    "category",
    "type",
    "date"
  ]
}
