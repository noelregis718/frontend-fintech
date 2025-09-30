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
    <div className={`border rounded-2xl bg-white ${compactMode ? '' : 'shadow-[0_10px_30px_rgba(2,6,23,0.06)]'} overflow-hidden`}>
      {showHeader && (
        <div className="px-3 py-2 border-b bg-gradient-to-r from-purple-50 to-indigo-50 rounded-t-2xl flex items-center justify-between">
          <div className="text-sm font-semibold text-gray-800">AI Chat</div>
        </div>
      )}
      <div className={`p-3 overflow-y-auto ${maxHeightClass} space-y-2`}> 
        {messages.map((m, i) => (
          <div key={i} className={`text-sm flex ${m.role === 'assistant' ? 'justify-start' : 'justify-end'}`}>
            <div className={`${m.role === 'assistant' ? 'bg-purple-50 text-gray-800' : 'bg-indigo-600 text-white'} px-3 py-2 rounded-xl max-w-[85%] shadow-sm`}>
              <span className="font-medium mr-1">{m.role === 'assistant' ? 'AI' : 'You'}:</span>
              <span>{m.content}</span>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="flex items-center gap-2 p-3 border-t bg-white/70">
        <input
          id="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your question..."
          className="flex-1 px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <button
          type="submit"
          className="px-3 py-2 text-sm rounded-md bg-purple-600 text-white hover:bg-purple-700 shadow-sm"
        >
          Send
        </button>
      </form>
    </div>
  );
};

export default ChatManagement;


