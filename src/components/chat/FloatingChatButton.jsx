import React from 'react';
import { Bot, X } from 'lucide-react';
import ChatManagement from './ChatManagement';

const FloatingChatButton = () => {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        aria-label="Open AI Chat"
        onClick={() => setOpen(true)}
        className="fixed z-[9000] bottom-6 right-6 w-14 h-14 rounded-full shadow-lg bg-gradient-to-br from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 transition-colors flex items-center justify-center text-white"
      >
        <Bot className="w-6 h-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[9001] flex items-end justify-end bg-transparent">
          <div className="m-4 w-[380px] sm:w-[440px] h-[560px] bg-white rounded-3xl shadow-2xl border overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b bg-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center text-white">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-gray-900">Hi there! 👋</div>
                  <div className="text-gray-600 text-base">How can we help?</div>
                </div>
              </div>
              <button className="text-gray-500 hover:text-gray-700" aria-label="Close" onClick={() => setOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 pt-4 space-y-3">
              <button className="w-full text-left rounded-xl border px-4 py-3 hover:bg-gray-50 flex items-center justify-between">
                <span className="text-gray-800 font-medium">Send us a message</span>
                <span className="text-purple-600">›</span>
              </button>
              <div className="rounded-xl border px-4 py-3">
                <div className="text-gray-800 font-medium mb-2">Quick Prompts</div>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    'Suggest a savings goal for me',
                    'How much should I save monthly?',
                    'Analyze my cash flow',
                    'Tips to reach my goal faster'
                  ].map((p) => (
                    <button
                      key={p}
                      onClick={() => {
                        const el = document.getElementById('chat-input');
                        if (el) el.value = p;
                      }}
                      className="text-sm rounded-lg border px-3 py-2 hover:bg-gray-50 text-left"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 flex-1 overflow-hidden">
              <ChatManagement compactMode={true} showHeader={false} />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingChatButton;


