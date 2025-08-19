{
  "name": "CashFlowForecast",
  "type": "object",
  "properties": {
    "forecast_date": {
      "type": "string",
      "format": "date",
      "description": "Date of forecast"
    },
    "predicted_balance": {
      "type": "number",
      "description": "Predicted account balance"
    },
    "confidence_level": {
      "type": "number",
      "description": "Prediction confidence (0-1)"
    },
    "income_prediction": {
      "type": "number",
      "description": "Predicted income for this period"
    },
    "expense_prediction": {
      "type": "number",
      "description": "Predicted expenses for this period"
    },
    "forecast_period": {
      "type": "string",
      "enum": [
        "weekly",
        "monthly",
        "quarterly"
      ],
      "default": "monthly",
      "description": "Forecast time period"
    },
    "risk_factors": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Identified financial risk factors"
    },
    "recommendations": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "AI-generated recommendations"
    },
    "runway_days": {
      "type": "number",
      "description": "Days until funds run out"
    }
  },
  "required": [
    "forecast_date",
    "predicted_balance",
    "confidence_level"
  ]
}
