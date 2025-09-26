import React, { useState } from 'react';

// Lightweight chat component used inside AI Suggestions modal
// Provides a minimal default export so importing modules can render AI chat.
const ChatManagement = ({ compactMode = false, initialPrompt = '', showHeader = true }) => {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi! Ask me anything about your goals.' }
  ]);
  const [input, setInput] = useState('');
  const maxHeightClass = compactMode ? 'max-h-64' : 'max-h-96';

  React.useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
    }
  }, [initialPrompt]);

  const handleSend = (e) => {
    e?.preventDefault?.();
    const text = input.trim();
    if (!text) return;
    const next = [...messages, { role: 'user', content: text }];
    // For now, echo a helpful placeholder response
    next.push({ role: 'assistant', content: 'Thanks! I will analyze this and suggest goals accordingly.' });
    setMessages(next);
    setInput('');
  };

  return (
    <div className={`border rounded-xl bg-white ${compactMode ? '' : 'shadow-sm'}`}>
      {showHeader && (
        <div className="px-3 py-2 border-b bg-gray-50 rounded-t-xl flex items-center justify-between">
          <div className="text-sm font-semibold text-gray-800">AI Chat</div>
        </div>
      )}
      <div className={`p-3 overflow-y-auto ${maxHeightClass} space-y-2`}>
        {messages.map((m, i) => (
          <div key={i} className={`text-sm ${m.role === 'assistant' ? 'text-gray-800' : 'text-gray-900'}`}>
            <span className={`font-medium ${m.role === 'assistant' ? 'text-purple-600' : 'text-blue-600'}`}>
              {m.role === 'assistant' ? 'AI' : 'You'}:
            </span>{' '}
            <span>{m.content}</span>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="flex items-center gap-2 p-3 border-t">
        <input
          id="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your question..."
          className="flex-1 px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <button
          type="submit"
          className="px-3 py-2 text-sm rounded-md bg-purple-600 text-white hover:bg-purple-700"
        >
          Send
        </button>
      </form>
    </div>
  );
};

export default ChatManagement;


