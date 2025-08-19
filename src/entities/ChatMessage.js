{
  "name": "ChatMessage",
  "type": "object",
  "properties": {
    "message": {
      "type": "string",
      "description": "Chat message content"
    },
    "sender": {
      "type": "string",
      "enum": [
        "user",
        "ai"
      ],
      "description": "Who sent the message"
    },
    "timestamp": {
      "type": "string",
      "format": "date-time",
      "description": "Message timestamp"
    },
    "message_type": {
      "type": "string",
      "enum": [
        "text",
        "insight",
        "recommendation",
        "goal_update"
      ],
      "default": "text"
    },
    "metadata": {
      "type": "object",
      "description": "Additional message metadata"
    }
  },
  "required": [
    "message",
    "sender"
  ]
}
