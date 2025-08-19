{
  "name": "SavingsGoal",
  "type": "object",
  "properties": {
    "title": {
      "type": "string"
    },
    "description": {
      "type": "string"
    },
    "target_amount": {
      "type": "number"
    },
    "current_amount": {
      "type": "number",
      "default": 0
    },
    "target_date": {
      "type": "string",
      "format": "date"
    },
    "monthly_contribution": {
      "type": "number"
    },
    "priority": {
      "type": "string",
      "enum": [
        "high",
        "medium",
        "low"
      ],
      "default": "medium"
    },
    "category": {
      "type": "string",
      "enum": [
        "emergency",
        "vacation",
        "house",
        "car",
        "education",
        "retirement",
        "other"
      ]
    },
    "is_active": {
      "type": "boolean",
      "default": true
    },
    "is_locked": {
      "type": "boolean",
      "default": false,
      "description": "Soft-lock to discourage withdrawals"
    },
    "wallet_id": {
      "type": "string",
      "description": "Associated non-custodial wallet ID"
    }
  },
  "required": [
    "title",
    "target_amount",
    "target_date"
  ]
}
