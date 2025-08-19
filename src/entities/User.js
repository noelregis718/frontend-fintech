{
  "name": "User",
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "description": "Unique user identifier"
    },
    "full_name": {
      "type": "string",
      "description": "User's full name"
    },
    "email": {
      "type": "string",
      "format": "email",
      "description": "User's email address"
    },
    "avatar_url": {
      "type": "string",
      "description": "URL to user's avatar image"
    },
    "preferences": {
      "type": "object",
      "description": "User preferences and settings"
    },
    "created_at": {
      "type": "string",
      "format": "date-time",
      "description": "Account creation timestamp"
    },
    "last_login": {
      "type": "string",
      "format": "date-time",
      "description": "Last login timestamp"
    }
  },
  "required": [
    "id",
    "full_name",
    "email"
  ]
}
