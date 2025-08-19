{
  "name": "Receipt",
  "type": "object",
  "properties": {
    "image_url": {
      "type": "string",
      "description": "Receipt image URL"
    },
    "vendor_name": {
      "type": "string",
      "description": "Extracted vendor name"
    },
    "amount": {
      "type": "number",
      "description": "Extracted amount"
    },
    "date": {
      "type": "string",
      "format": "date",
      "description": "Receipt date"
    },
    "category": {
      "type": "string",
      "description": "Detected category"
    },
    "payment_method": {
      "type": "string",
      "enum": [
        "cash",
        "card",
        "digital"
      ],
      "description": "Payment method used"
    },
    "ocr_confidence": {
      "type": "number",
      "description": "OCR extraction confidence"
    },
    "processed": {
      "type": "boolean",
      "default": false,
      "description": "Whether receipt has been processed"
    },
    "matched_bill_id": {
      "type": "string",
      "description": "ID of matched bill if applicable"
    },
    "location": {
      "type": "object",
      "properties": {
        "latitude": {
          "type": "number"
        },
        "longitude": {
          "type": "number"
        },
        "address": {
          "type": "string"
        }
      }
    }
  },
  "required": [
    "image_url"
  ]
}
