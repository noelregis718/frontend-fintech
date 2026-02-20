import React, { useState, useRef, useContext, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Search, Plus, ChevronLeft, ChevronRight, BarChart3, History, Package, Mic } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// UI Components
import PageWrapper from '../components/layout/PageWrapper';
import { Card } from '../components/ui/card';
import { ScrollArea } from '../components/ui/scroll-area';
import { Button } from '../components/ui/button';
import { useSidebar } from '../components/ui/sidebar';
import ChatMessageList from '../components/chat/ChatMessageList.jsx';
import ChatInput from '../components/chat/ChatInput.jsx';
import ChatLandingPage from '../components/chat/ChatLandingPage.jsx';

// Modals
import VoiceAgent from '../components/chat/VoiceAgent.jsx';
import ConfirmationPrompt from '../components/chat/ConfirmationPrompt.jsx';
import ClarityCreditsAnalytics from '../components/chat/ClarityCreditsAnalytics.jsx';
import CreditPackages from '../components/chat/CreditPackages.jsx';
import StripeCreditPackageModal from '../components/chat/StripeCreditPackageModal.jsx';
import CreditHistory from '../components/chat/CreditHistory.jsx';
import InsufficientCreditsOverlay from '../components/chat/InsufficientCreditsOverlay.jsx';

// Contexts & Services
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useAuth } from '../services/auth/AuthContext';
import userService from '../services/api/userService';

// Hooks
import { useTTS } from '../hooks/chat/useTTS';
import { useSpeechRecognition } from '../hooks/chat/useSpeechRecognition';
import { useChatCredits } from '../hooks/chat/useChatCredits';
import { useChatHistory } from '../hooks/chat/useChatHistory';
import { useChatMessages } from '../hooks/chat/useChatMessages';
import { useBills } from '../hooks/useBills';
import { useGoals } from '../hooks/useGoals';

// Utils
import { downloadChatMessage } from '../utils/chat/chatExportUtils';

const QUICK_QUESTIONS = [
  "How can I save more money?",
  "Help me create a budget",
  "Analyze my spending patterns",
  "Financial tips for beginners"
];

export default function Chat() {
  const { user: authUser, isAuthenticated } = useAuth();
  const financialData = useFinancialDataContext();

  // Local state for user profile
  const [userProfile, setUserProfile] = useState(null);
  useEffect(() => {
    const loadUserProfile = async () => {
      if (!isAuthenticated) return;
      try {
        const response = await userService.getProfile();
        if (response.success && response.data) {
          setUserProfile(response.data);
        }
      } catch (error) {
        console.warn('⚠️ Failed to load user profile:', error);
      }
    };
    loadUserProfile();
  }, [isAuthenticated]);

  // UI States
  const [inputMessage, setInputMessage] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [activeDownloadMenu, setActiveDownloadMenu] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);

  // Modal States
  const [isVoiceAgentOpen, setIsVoiceAgentOpen] = useState(false);
  const [isCreditsAnalyticsOpen, setIsCreditsAnalyticsOpen] = useState(false);
  const [showCreditPackages, setShowCreditPackages] = useState(false);
  const [selectedPackageForPurchase, setSelectedPackageForPurchase] = useState(null);
  const [isStripeModalOpen, setIsStripeModalOpen] = useState(false);
  const [showCreditHistory, setShowCreditHistory] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [showInsufficientOverlay, setShowInsufficientOverlay] = useState(false);

  const fileInputRef = useRef(null);

  // Data Hooks
  const { bills: billsRaw } = useBills({}, isAuthenticated);
  const { goals: liveGoals = [] } = useGoals({}, isAuthenticated);

  // Logic Hooks
  const tts = useTTS();
  const history = useChatHistory(isAuthenticated);
  const credits = useChatCredits(isAuthenticated, authUser, history.selectedConversation?.id);

  const messages = useChatMessages({
    authUser,
    userProfile,
    liveSummary: financialData.plaidDerivedData,
    chatPlaidAccounts: financialData.plaidAccounts,
    chatPlaidTotalBalance: financialData.plaidTotalBalance,
    chatPlaidLoading: financialData.plaidLoading,
    chatPlaidError: financialData.plaidError,
    billsRaw,
    liveTransactions: financialData.transactions,
    liveGoals,
    allReceipts: financialData.receipts,
    localBuckets: financialData.buckets,
    selectedConversation: history.selectedConversation,
    setSelectedConversation: history.setSelectedConversation,
    currentChatId: history.currentChatId,
    setCurrentChatId: history.setCurrentChatId,
    setConversations: history.setConversations,
    speakText: tts.speakText,
    ttsEnabled: tts.ttsEnabled,
    updateCreditsInRealTime: credits.fetchAnalytics,
    deriveTitleFromMessages: history.deriveTitleFromMessages
  });

  const { isOpen: isMainNavOpen } = useSidebar();
  const isFullWidthMode = !isSidebarVisible && !isMainNavOpen;

  // Automatically hide landing page only if there are already messages in the list
  // but let it persist otherwise until user clicks
  useEffect(() => {
    if (credits.creditBalance !== null) {
      const isExhausted = credits.creditBalance.balance <= 0;
      if (isExhausted !== messages.isInsufficientCredits) {
        messages.setIsInsufficientCredits(isExhausted);
        // Automatically show the overlay when credits first become exhausted
        if (isExhausted) {
          setShowInsufficientOverlay(true);
        }
      }
    }
  }, [credits.creditBalance, messages.isInsufficientCredits, messages.setIsInsufficientCredits]);

  const stt = useSpeechRecognition({
    onTranscript: (text) => messages.handleSendMessage(text, true)
  });

  // Handlers
  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    const newAttachments = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      type: file.type,
      size: (file.size / 1024).toFixed(1) + ' KB',
      file: file
    }));
    setAttachments(prev => [...prev, ...newAttachments]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (id) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  const userInitial = authUser?.firstName?.charAt(0) || authUser?.fullName?.charAt(0) || '';

  // Conversations Grouping Logic
  const filteredConversations = history.conversations.filter(c =>
    (c.title || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupConversationsByDate = (convs) => {
    const groups = {
      Today: [],
      Yesterday: [],
      'Previous 7 Days': [],
      Older: []
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);

    convs.forEach(c => {
      const date = new Date(c.updatedAt || c.createdAt);
      if (date >= today) groups.Today.push(c);
      else if (date >= yesterday) groups.Yesterday.push(c);
      else if (date >= lastWeek) groups['Previous 7 Days'].push(c);
      else groups.Older.push(c);
    });

    return Object.entries(groups).filter(([_, items]) => items.length > 0);
  };

  const conversationGroups = groupConversationsByDate(filteredConversations);

  const handleStartStripePurchase = async (pkg) => {
    setSelectedPackageForPurchase(pkg);
    const result = await credits.initiatePurchasePackage(pkg.id);
    if (result && result.clientSecret) {
      setIsStripeModalOpen(true);
    }
  };

  const handleStripePaymentSuccess = async (paymentIntent) => {
    setIsStripeModalOpen(false);
    // Explicitly confirm with backend for faster balance update
    if (paymentIntent?.id) {
      await credits.confirmPurchasePackage(paymentIntent.id);
    } else {
      credits.refreshCredits();
    }
    toast.success('Credits purchased successfully!');
  };

  return (
    <PageWrapper wrapperClassName="!p-0 overflow-hidden">
      <div className={`flex w-full h-[100vh] box-border overflow-hidden transition-all duration-300 ${isFullWidthMode ? 'p-0 bg-white' : 'p-4 bg-slate-50'}`}>
        <Card className={`flex-1 flex flex-row bg-white border-none overflow-hidden relative transition-all duration-300 ${isFullWidthMode ? 'rounded-none shadow-none' : 'shadow-2xl rounded-[32px]'}`}>

          {/* Landing Page Overlay - Full Page within the Card */}
          <AnimatePresence>
            {showLanding && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-[100] bg-white flex flex-col"
              >
                <ChatLandingPage
                  onStartVoiceChat={() => setIsVoiceAgentOpen(true)}
                  onOpenChat={() => setShowLanding(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* LEFT SIDEBAR: Conversations */}
          <AnimatePresence initial={false}>
            {isSidebarVisible && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 340, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="border-r border-slate-100 flex flex-col bg-slate-50/30 overflow-hidden shrink-0 w-[340px] max-w-[340px]"
              >
                {/* App Header (Moved to Sidebar) */}
                <div className="h-[92px] pl-[18px] pr-6 flex items-center justify-between border-b border-slate-100 bg-white shrink-0">
                  <h1 className="text-xl font-semibold text-[#334155] tracking-tight truncate">AI Financial Advisor</h1>
                  <button
                    onClick={() => setIsSidebarVisible(false)}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-all border border-slate-200/50 shrink-0"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </div>

                {/* Conversations Header */}
                <div className="bg-[#EFF2F6] pl-[18px] pr-6 py-5 border-b border-slate-100 shrink-0">
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-semibold text-slate-600 truncate">Conversations</h2>
                    <p className="text-[14px] font-medium text-slate-400 mt-0.5 truncate">{history.conversations.length} conversations</p>
                  </div>
                </div>

                <ScrollArea className="flex-1 w-full overflow-x-hidden">
                  <div className="w-full border-b border-gray-200">
                    {conversationGroups.map(([groupName, items]) => (
                      <div key={groupName} className="divide-y divide-gray-200 w-full overflow-hidden">
                        {items.map((conv) => (
                          <button
                            key={conv.id}
                            onClick={() => history.handleConversationSelect(conv, messages.setMessages)}
                            className={`w-full text-left py-3 px-4 transition-all group relative border-l-2 flex flex-col min-w-0 ${history.currentChatId === conv.id
                              ? 'bg-[#E8EBF4] border-indigo-600'
                              : 'bg-white hover:bg-slate-50 border-transparent'
                              }`}
                          >
                            <div className="w-full min-w-0 max-w-full flex flex-col pointer-events-none">
                              {/* Title Wrapper */}
                              <div className="w-full min-w-0 flex items-center justify-between mb-0.5">
                                <span className={`text-[14px] font-bold tracking-tight truncate block pr-2 ${history.currentChatId === conv.id ? 'text-[#0F172A]' : 'text-[#1E293B]'}`}>
                                  {conv.title || 'Untitled Session'}
                                </span>
                              </div>

                              {/* Preview Wrapper */}
                              <div className="w-full min-w-0 mb-1.5">
                                <p className={`text-[12px] line-clamp-2 leading-relaxed font-medium pointer-events-none ${history.currentChatId === conv.id ? 'text-[#475569]' : 'text-[#64748B]'}`}>
                                  {conv.lastMessage?.message || "No messages yet"}
                                </p>
                              </div>

                              {/* Metadata Wrapper */}
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#94A3B8] w-full min-w-0">
                                <span className="truncate shrink">{conv.messageCount || 0} messages</span>
                                <span className="w-1 h-1 rounded-full bg-current opacity-30 shrink-0"></span>
                                <span className="truncate shrink">{new Date(conv.updatedAt || conv.createdAt).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </motion.div>
            )}
          </AnimatePresence>

          {/* RIGHT MAIN CONTENT */}
          <div className="flex-1 flex flex-col bg-white relative">
            <header className={`px-6 border-b border-slate-100 bg-white/90 backdrop-blur-sm sticky top-0 z-10 shrink-0 flex items-center justify-between h-[92px]`}>
              <div className="flex items-center gap-4">
                {!isSidebarVisible && (
                  <>
                    <h1 className="text-[18px] font-semibold text-slate-800 tracking-tight">AI Financial Advisor</h1>
                    <button
                      onClick={() => setIsSidebarVisible(true)}
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-all border border-slate-200/50"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Header Actions - Always visible on the right */}
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1.5">
                  <Button
                    onClick={() => setIsVoiceAgentOpen(true)}
                    className="bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] hover:from-[#7C3AED] hover:to-[#4F46E5] text-white rounded-full px-4 py-1.5 shadow-md shadow-indigo-100 hover:shadow-lg font-bold text-[12px] transition-all transform hover:-translate-y-0.5 h-auto leading-none"
                  >
                    Voice Chat
                  </Button>

                  <button
                    onClick={() => history.handleNewChat(messages.messages, messages.setMessages)}
                    className="w-6 h-6 flex items-center justify-center rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] border border-[#E2E8F0] shadow-sm transition-all transform hover:-translate-y-0.5 active:scale-95"
                  >
                    <Plus className="w-3 h-3 stroke-[2.5]" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button onClick={() => setShowCreditPackages(true)} className="px-4 py-1.5 rounded-full bg-indigo-50/50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold transition-colors">
                    View packages
                  </button>
                  <button onClick={() => setShowCreditHistory(true)} className="px-4 py-1.5 rounded-full bg-white border border-slate-200/60 text-slate-600 hover:border-slate-300 hover:bg-slate-50 text-[11px] font-semibold transition-colors">
                    View history
                  </button>
                  <button onClick={() => setIsCreditsAnalyticsOpen(true)} className="px-4 py-1.5 rounded-full bg-purple-100/90 text-purple-700 hover:bg-purple-200/50 text-[11px] font-semibold transition-colors">
                    View analytics
                  </button>
                </div>
              </div>
            </header>

            {/* Messages Area */}
            <div className="flex-1 overflow-hidden relative flex flex-col">
              <ChatMessageList
                messages={messages.messages}
                isLoading={messages.isLoading}
                editingIndex={messages.editingIndex}
                editingText={messages.editingText}
                setEditingText={messages.setEditingText}
                handleStartEdit={(idx, text) => { messages.setEditingIndex(idx); messages.setEditingText(text); }}
                handleCancelEdit={() => { messages.setEditingIndex(null); messages.setEditingText(""); }}
                handleSaveEdit={messages.handleSaveEdit}
                handleCopy={handleCopy}
                copiedIndex={copiedIndex}
                activeDownloadMenu={activeDownloadMenu}
                setActiveDownloadMenu={setActiveDownloadMenu}
                downloadAs={downloadChatMessage}
                handleRegenerate={messages.handleRegenerate}
                isSpeaking={tts.isSpeaking}
                stopSpeaking={tts.stopSpeaking}
                speakText={tts.speakText}
                userInitial={userInitial}
                userProfile={userProfile}
                handleSendMessage={messages.handleSendMessage}
                isInsufficientCredits={messages.isInsufficientCredits}
              />

              {messages.messages.length === 0 && (
                <>
                  <div className="border-t border-slate-100 w-full" />
                  <div className="px-6 mb-6 mt-4">
                    <p className="text-[#64748B] text-[15px] font-medium mb-3 ml-1">Quick questions to get started:</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {QUICK_QUESTIONS.map((q, idx) => (
                        <button
                          key={idx}
                          onClick={() => messages.handleSendMessage(q)}
                          className="text-left px-4 py-2.5 bg-[#F1F5F9]/60 hover:bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-[#334155] text-[13px] font-semibold transition-all hover:shadow-sm active:scale-[0.98]"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="bg-[#EFF2F6] mt-2">
                <ChatInput
                  inputMessage={inputMessage}
                  setInputMessage={setInputMessage}
                  handleSendMessage={() => {
                    messages.handleSendMessage(inputMessage);
                    setInputMessage("");
                    setAttachments([]);
                  }}
                  isLoading={messages.isLoading}
                  isListening={stt.isListening}
                  startListening={stt.startListening}
                  stopListening={stt.stopListening}
                  isSpeechSupported={stt.isSupported}
                  attachments={attachments}
                  removeAttachment={removeAttachment}
                  handleFileChange={handleFileChange}
                  fileInputRef={fileInputRef}
                  isSidebarOpen={true}
                  fixed={false}
                  isFullWidthMode={isFullWidthMode}
                  disabled={messages.isInsufficientCredits}
                />
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Modals & Overlays */}
      {
        isVoiceAgentOpen && (
          <VoiceAgent
            isOpen={isVoiceAgentOpen}
            userId={authUser?.id}
            conversationId={history.selectedConversation?.id}
            onClose={() => setIsVoiceAgentOpen(false)}
            onSendMessage={messages.handleSendMessage}
            isSpeaking={tts.isSpeaking}
            stopSpeaking={tts.stopSpeaking}
          />
        )
      }

      {
        messages.pendingOperation && (
          <ConfirmationPrompt
            operation={messages.pendingOperation}
            onConfirm={async () => {
              await messages.handleSendMessage("Confirm");
              messages.setPendingOperation(null);
            }}
            onCancel={() => messages.setPendingOperation(null)}
          />
        )
      }

      <ClarityCreditsAnalytics
        isOpen={isCreditsAnalyticsOpen}
        onClose={() => setIsCreditsAnalyticsOpen(false)}
        creditAnalytics={credits.creditAnalytics}
        creditHistory={credits.creditHistory}
        creditBalance={credits.creditBalance}
        conversationCredits={credits.conversationCredits}
        creditAnalyticsLoading={credits.creditAnalyticsLoading}
        creditAnalyticsError={credits.creditAnalyticsError}
        conversationCreditsLoading={credits.conversationCreditsLoading}
        conversationCreditsError={credits.conversationCreditsError}
        onInitialize={credits.handleInitializeCredits}
        isInitializing={credits.initializingCredits}
      />

      <CreditPackages
        isOpen={showCreditPackages}
        onClose={() => setShowCreditPackages(false)}
        packages={credits.creditPackages}
        onPurchase={handleStartStripePurchase}
        purchasingPackageId={credits.purchasingPackageId}
        creditPackagesLoading={credits.creditPackagesLoading}
        creditPackagesError={credits.creditPackagesError}
      />

      <StripeCreditPackageModal
        isOpen={isStripeModalOpen}
        onClose={() => setIsStripeModalOpen(false)}
        pkg={selectedPackageForPurchase}
        clientSecret={credits.clientSecret}
        onPaymentSuccess={handleStripePaymentSuccess}
      />

      <CreditHistory
        isOpen={showCreditHistory}
        onClose={() => setShowCreditHistory(false)}
        history={credits.creditHistory}
        isLoading={credits.creditHistoryLoading}
        error={credits.creditHistoryError}
      />

      <InsufficientCreditsOverlay
        isVisible={showInsufficientOverlay}
        message={messages.insufficientCreditsMessage}
        errorCode={messages.insufficientCreditsCode}
        onClose={() => setShowInsufficientOverlay(false)}
        onPurchaseCredits={() => {
          setShowInsufficientOverlay(false);
          setShowCreditPackages(true);
        }}
      />
    </PageWrapper>
  );
}
