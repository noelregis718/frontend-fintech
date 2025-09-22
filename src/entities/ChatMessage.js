{
  "name": "ChatMessage",
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "description": "Unique identifier for the chat message"
    },
    "userId": {
      "type": "string",
      "description": "ID of the user associated with the message"
    },
    "conversationId": {
      "type": "string",
      "description": "ID of the conversation to which the message belongs"
    },
    "message": {
      "type": "string",
      "description": "Actual content of the chat message"
    },
    "sender": {
      "type": "string",
      "enum": [
        "user",
        "ai"
      ],
      "description": "Who sent the message"
    },
    "messageType": {
      "type": "string",
      "enum": [
        "text",
        "image",
        "insight",
        "recommendation",
        "goal_update"
      ],
      "default": "text",
      "description": "Type of the message"
    },
    "metadata": {
      "type": "object",
      "nullable": true,
      "description": "Additional unstructured data related to the message"
    },
    "aiModel": {
      "type": "string",
      "description": "AI model used to generate the message, if applicable"
    },
    "processingTime": {
      "type": "number",
      "description": "Time taken to process the message (in milliseconds)"
    },
    "feedbackRating": {
      "type": "number",
      "minimum": 1,
      "maximum": 5,
      "description": "Rating or feedback given for the message"
    },
    "isSensitive": {
      "type": "boolean",
      "default": false,
      "description": "Flag indicating whether the message content is sensitive"
    },
    "parentMessageId": {
      "type": "string",
      "description": "ID of a parent message, useful for threading or replies"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time",
      "description": "Timestamp when the message was created"
    }
  },
  "required": [
    "message",
    "sender",
    "createdAt"
  ]
}
