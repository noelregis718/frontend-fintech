import React from 'react';
import { Bot, Sparkles, ArrowRight, X } from 'lucide-react';
import ChatManagement from './ChatManagement';

const FloatingChatButton = () => {
  const [open, setOpen] = React.useState(false);
  // Draggable button position (top/left)
  const [btnPos, setBtnPos] = React.useState(() => {
    if (typeof window === 'undefined') return { x: 24, y: 24 };
    const size = 56; // 14 * 4
    return { x: window.innerWidth - size - 24, y: window.innerHeight - size - 24 };
  });
  const dragRef = React.useRef({ dragging: false, offsetX: 0, offsetY: 0 });

  // Panel positioning near the button (also draggable)
  const [panelPos, setPanelPos] = React.useState(null); // {x, y} when set
  const panelDragRef = React.useRef({ dragging: false, offsetX: 0, offsetY: 0 });

  const startBtnDrag = (e) => {
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    dragRef.current = { dragging: true, offsetX: clientX - btnPos.x, offsetY: clientY - btnPos.y };
    window.addEventListener('mousemove', onBtnDrag);
    window.addEventListener('mouseup', endBtnDrag);
    window.addEventListener('touchmove', onBtnDrag, { passive: false });
    window.addEventListener('touchend', endBtnDrag);
  };

  const onBtnDrag = (e) => {
    if (!dragRef.current.dragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const size = 56; // button size
    const x = Math.min(window.innerWidth - size - 8, Math.max(8, clientX - dragRef.current.offsetX));
    const y = Math.min(window.innerHeight - size - 8, Math.max(8, clientY - dragRef.current.offsetY));
    setBtnPos({ x, y });
  };

  const endBtnDrag = () => {
    dragRef.current.dragging = false;
    window.removeEventListener('mousemove', onBtnDrag);
    window.removeEventListener('mouseup', endBtnDrag);
    window.removeEventListener('touchmove', onBtnDrag);
    window.removeEventListener('touchend', endBtnDrag);
  };

  const computePanelPosNearButton = React.useCallback(() => {
    const panelWidth = window.innerWidth >= 640 ? 440 : 380;
    const panelHeight = 560;
    const buttonSize = 56;
    const x = Math.min(Math.max(16, btnPos.x - (panelWidth - buttonSize)), window.innerWidth - panelWidth - 16);
    const y = Math.min(Math.max(16, btnPos.y - (panelHeight - buttonSize - 8)), window.innerHeight - panelHeight - 16);
    return { x, y };
  }, [btnPos.x, btnPos.y]);

  React.useEffect(() => {
    const onResize = () => {
      setBtnPos((p) => ({
        x: Math.min(p.x, window.innerWidth - 56 - 8),
        y: Math.min(p.y, window.innerHeight - 56 - 8)
      }));
      if (open) setPanelPos((pos) => (pos ? pos : computePanelPosNearButton()));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open, computePanelPosNearButton]);

  const startPanelDrag = (e) => {
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const current = panelPos || computePanelPosNearButton();
    setPanelPos(current);
    panelDragRef.current = { dragging: true, offsetX: clientX - current.x, offsetY: clientY - current.y };
    window.addEventListener('mousemove', onPanelDrag);
    window.addEventListener('mouseup', endPanelDrag);
    window.addEventListener('touchmove', onPanelDrag, { passive: false });
    window.addEventListener('touchend', endPanelDrag);
  };

  const onPanelDrag = (e) => {
    if (!panelDragRef.current.dragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const panelWidth = window.innerWidth >= 640 ? 440 : 380;
    const panelHeight = 560;
    const x = Math.min(Math.max(8, clientX - panelDragRef.current.offsetX), window.innerWidth - panelWidth - 8);
    const y = Math.min(Math.max(8, clientY - panelDragRef.current.offsetY), window.innerHeight - panelHeight - 8);
    setPanelPos({ x, y });
  };

  const endPanelDrag = () => {
    panelDragRef.current.dragging = false;
    window.removeEventListener('mousemove', onPanelDrag);
    window.removeEventListener('mouseup', endPanelDrag);
    window.removeEventListener('touchmove', onPanelDrag);
    window.removeEventListener('touchend', endPanelDrag);
  };

  return (
    <>
      <button
        aria-label="Open AI Chat"
        onDoubleClick={() => setOpen(true)}
        onMouseDown={startBtnDrag}
        onTouchStart={startBtnDrag}
        className="fixed z-[9000] w-14 h-14 rounded-2xl transition-all duration-200 flex items-center justify-center cursor-grab active:cursor-grabbing bg-transparent ring-2 ring-gray-300/70 shadow-[0_6px_18px_rgba(0,0,0,0.12)]"
        style={{ left: btnPos.x, top: btnPos.y }}
      >
        <img src="/ankfin-logo.png" alt="Ankfin" className="w-10 h-10 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.25)]" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[9001] bg-transparent">
          <div
            className="fixed w-[380px] sm:w-[440px] h-[560px] bg-white/90 backdrop-blur rounded-3xl shadow-[0_20px_60px_-10px_rgba(99,102,241,0.35)] border border-white/40 overflow-hidden flex flex-col"
            style={ panelPos ? { left: panelPos.x, top: panelPos.y } : ( () => {
              const p = computePanelPosNearButton();
              return { left: p.x, top: p.y };
            })() }
          >
            <div
              className="flex items-center justify-between px-5 py-4 border-b bg-gradient-to-r from-white to-white/70 cursor-move select-none"
              onMouseDown={startPanelDrag}
              onTouchStart={startPanelDrag}
            >
              <div className="flex items-center gap-3">
                <img src="/ankfin-logo.png" alt="Ankfin" className="w-12 h-12 object-contain" />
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
              <button className="w-full text-left rounded-xl border px-4 py-3 hover:bg-gray-50 flex items-center justify-between shadow-sm">
                <span className="text-gray-800 font-medium">Send us a message</span>
                <ArrowRight className="w-4 h-4 text-purple-600" />
              </button>
              <div className="rounded-xl border px-4 py-3 bg-white/60">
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
                      className="text-sm rounded-lg border px-3 py-2 hover:bg-gray-50 text-left shadow-sm"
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


