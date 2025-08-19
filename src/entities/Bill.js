{
  "name": "Bill",
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "description": "Bill name"
    },
    "vendor": {
      "type": "string",
      "description": "Vendor/company name"
    },
    "amount": {
      "type": "number",
      "description": "Bill amount"
    },
    "due_date": {
      "type": "string",
      "format": "date",
      "description": "Bill due date"
    },
    "category": {
      "type": "string",
      "enum": [
        "utilities",
        "internet",
        "phone",
        "insurance",
        "rent",
        "credit_card",
        "subscription",
        "loan",
        "other"
      ],
      "description": "Bill category"
    },
    "frequency": {
      "type": "string",
      "enum": [
        "monthly",
        "quarterly",
        "annually",
        "weekly",
        "bi_weekly"
      ],
      "default": "monthly",
      "description": "Bill frequency"
    },
    "autopay_enabled": {
      "type": "boolean",
      "default": false,
      "description": "Whether autopay is enabled"
    },
    "is_recurring": {
      "type": "boolean",
      "default": true,
      "description": "Whether this is a recurring bill"
    },
    "status": {
      "type": "string",
      "enum": [
        "pending",
        "paid",
        "overdue",
        "scheduled"
      ],
      "default": "pending",
      "description": "Payment status"
    },
    "ai_detected": {
      "type": "boolean",
      "default": false,
      "description": "Whether this bill was detected by AI"
    },
    "last_paid_date": {
      "type": "string",
      "format": "date",
      "description": "Last payment date"
    },
    "payment_method": {
      "type": "string",
      "enum": [
        "auto",
        "manual",
        "cash",
        "card"
      ],
      "description": "Payment method"
    },
    "confidence_score": {
      "type": "number",
      "description": "AI detection confidence (0-1)"
    }
  },
  "required": [
    "name",
    "vendor",
    "amount",
    "due_date",
    "category"
  ]
}
