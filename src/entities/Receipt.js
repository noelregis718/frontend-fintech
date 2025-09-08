{
  "name": "Receipt",
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "description": "Unique identifier for the receipt record"
    },
    "userId": {
      "type": "string", 
      "description": "Identifier for the user who uploaded or is associated with the receipt"
    },
    "imageUrl": {
      "type": "string",
      "description": "URL pointing to the full-resolution image of the receipt"
    },
    "thumbnailUrl": {
      "type": "string",
      "description": "URL pointing to a smaller, thumbnail version of the receipt image"
    },
    "fileSize": {
      "type": "number",
      "description": "Size of the receipt image file in bytes"
    },
    "mimeType": {
      "type": "string",
      "description": "MIME type of the receipt image file (e.g., image/jpeg, image/png)"
    },
    "vendorName": {
      "type": "string",
      "description": "Name of the merchant or vendor from whom the receipt was issued"
    },
    "amount": {
      "type": "number",
      "description": "Total monetary amount of the receipt"
    },
    "taxAmount": {
      "type": "number",
      "description": "Amount of tax included in the receipt"
    },
    "tipAmount": {
      "type": "number",
      "description": "Amount of tip included in the receipt"
    },
    "date": {
      "type": "string",
      "format": "date",
      "description": "Date of the transaction as shown on the receipt"
    },
    "processingStatus": {
      "type": "string",
      "enum": ["pending", "processing", "completed", "failed", "reviewed"],
      "description": "Current status of the receipt's processing"
    },
    "currency": {
      "type": "string",
      "description": "Currency in which the transaction was made (e.g., USD, EUR)"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time",
      "description": "Timestamp indicating when this receipt record was created in the system"
    },
    "updatedAt": {
      "type": "string",
      "format": "date-time",
      "description": "Timestamp indicating when this receipt record was last updated in the system"
    }
  },
  "required": [
    "id",
    "imageUrl"
  ]
}
