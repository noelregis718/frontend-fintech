import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ChatService } from "../services/api/chatService";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { ScrollArea } from "../components/ui/scroll-area";
import MarkdownRenderer from "../components/common/MarkdownRenderer";
import {
  MessageCircle,
  Send,
  Sparkles,
  TrendingUp,
  Target,
  DollarSign,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  Square,
  Mic,
  MicOff
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-hot-toast";
import { useAuth } from "../services/auth/AuthContext";
import { useBills } from "../hooks/useBills";
import { useGoals } from "../hooks/useGoals";
import { useTransactions } from "../hooks/useTransactions";
import { useReceipts } from "../hooks/useReceipts";
import { useFinancialDataContext } from "../contexts/FinancialDataContext";
import userService from "../services/api/userService";
import { CreditsService } from "../services/api/creditsService";
import VoiceAgent from "../components/chat/VoiceAgent";
import VoiceChatButton from "../components/ui/VoiceChatButton";
import PlusButton from "../components/ui/PlusButton";
import PageWrapper from "../components/layout/PageWrapper";

export default function Chat() {
  // Auth for enabling hooks
  let authContext;
  try {
    authContext = useAuth();
  } catch (_e) {
    authContext = null;
  }
  const { isAuthenticated, user: authUser } = authContext || {};
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState(null);
  const messagesEndRef = useRef(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [currentChatId, setCurrentChatId] = useState(null);
  // Helper: derive a conversation title from the first meaningful user text
  const deriveTitleFromMessages = (msgs) => {
    const defaultTitle = `Voice Chat - ${new Date().toLocaleDateString()}`;
    if (!Array.isArray(msgs) || msgs.length === 0) return defaultTitle;
    const firstUserText = msgs.find(m => (m?.sender === 'user') && String(m?.messageType || 'text').toLowerCase() === 'text' && typeof m?.message === 'string' && m.message.trim().length > 0)?.message;
    if (!firstUserText) return defaultTitle;
    const words = firstUserText.trim().replace(/\s+/g, ' ').split(' ').slice(0, 8); // 6–10 words; use 8 as a middle ground
    const title = words.join(' ');
    // Capitalize first letter; keep the rest as-is
    const pretty = title.charAt(0).toUpperCase() + title.slice(1);
    return pretty;
  };

  // Voice Agent state
  const [isVoiceAgentOpen, setIsVoiceAgentOpen] = useState(false);
  const [selectedVoiceSessionId, setSelectedVoiceSessionId] = useState(null);

  // Speech Synthesis state
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voice, setVoice] = useState(null);
  const [speechRate, setSpeechRate] = useState(1.0);
  // Speech Recognition state
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  // Track last input method for auto-speak policy ('voice' | 'text')
  const [lastInputMethod, setLastInputMethod] = useState('text');

  // Clarity credits (C2) state
  const [creditBalance, setCreditBalance] = useState(null);
  const [creditLoading, setCreditLoading] = useState(false);
  const [creditError, setCreditError] = useState(null);
  const [creditPackages, setCreditPackages] = useState([]);
  const [creditPackagesLoading, setCreditPackagesLoading] = useState(false);
  const [creditPackagesError, setCreditPackagesError] = useState(null);
  const [showCreditPackages, setShowCreditPackages] = useState(false);
  const [purchasingPackageId, setPurchasingPackageId] = useState(null);
  const [creditHistory, setCreditHistory] = useState([]);
  const [creditHistoryLoading, setCreditHistoryLoading] = useState(false);
  const [creditHistoryError, setCreditHistoryError] = useState(null);
  const [showCreditHistory, setShowCreditHistory] = useState(false);
  const [creditAnalytics, setCreditAnalytics] = useState(null);
  const [creditAnalyticsLoading, setCreditAnalyticsLoading] = useState(false);
  const [creditAnalyticsError, setCreditAnalyticsError] = useState(null);
  const [isCreditsAnalyticsOpen, setIsCreditsAnalyticsOpen] = useState(false);
  const [conversationCredits, setConversationCredits] = useState(null);
  const [conversationCreditsLoading, setConversationCreditsLoading] = useState(false);
  const [conversationCreditsError, setConversationCreditsError] = useState(null);
  const [initializingCredits, setInitializingCredits] = useState(false);
  const [initializeCreditsError, setInitializeCreditsError] = useState(null);
  const [bonusAmount, setBonusAmount] = useState('');
  const [bonusReason, setBonusReason] = useState('');
  const [bonusSubmitting, setBonusSubmitting] = useState(false);
  const [bonusError, setBonusError] = useState(null);

  // Load voices once available
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      // Prefer an English voice if available
      const preferred = voices.find(v => /en(-|_)?(US|GB)?/i.test(v.lang)) || voices[0] || null;
      setVoice(preferred);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Load Clarity credits balance
  useEffect(() => {
    const fetchCredits = async () => {
      // Only attempt when authenticated; backend expects a bearer token
      if (!isAuthenticated) {
        setCreditBalance(null);
        setCreditPackages([]);
        return;
      }
      setCreditLoading(true);
      setCreditError(null);
      try {
        const res = await CreditsService.getBalance();
        // Expected shape:
        // { success: true, data: { balance, lifetimeEarned, lifetimeSpent, monthlyAllocation, lastAllocationAt, conversationsRemaining } }
        const payload = res?.data || {};
        const data = payload.data || payload;
        setCreditBalance(data || null);
      } catch (err) {
        console.error("❌ Failed to load Clarity credits balance:", err);
        setCreditError("Unable to load credits");
        setCreditBalance(null);
      } finally {
        setCreditLoading(false);
      }
    };

    fetchCredits();
  }, [isAuthenticated]);

  // Handle credit package purchase
  const handlePurchasePackage = async (pkg) => {
    if (!pkg?.id || purchasingPackageId) return;

    try {
      setPurchasingPackageId(pkg.id);
      console.log('🧾 Initiating credit package purchase:', pkg);

      const response = await CreditsService.purchasePackage(pkg.id);
      console.log('✅ Credits purchase response:', response?.data);

      const payload = response?.data || {};
      const data = payload.data || payload;

      // Expected shape: { success, data: { clientSecret, paymentIntentId, package } }
      if (!data?.clientSecret || !data?.paymentIntentId) {
        console.warn('⚠️ Credits purchase response missing clientSecret or paymentIntentId', data);
      } else {
        try {
          // Immediately confirm the purchase using the returned paymentIntentId
          const confirmRes = await CreditsService.confirmPurchase(data.paymentIntentId);
          console.log('✅ Credits confirm response:', confirmRes?.data);

          const confirmPayload = confirmRes?.data || {};
          const confirmData = confirmPayload.data || confirmPayload;

          // Expected confirm shape: { success, data: { newBalance, creditsAdded } }
          if (confirmData?.newBalance != null || confirmData?.creditsAdded != null) {
            setCreditBalance((prev) => {
              const currentBalance = prev?.balance ?? prev?.conversationsRemaining ?? 0;
              const newBalance =
                confirmData.newBalance != null
                  ? confirmData.newBalance
                  : currentBalance + (confirmData.creditsAdded || 0);

              return {
                ...(prev || {}),
                balance: newBalance,
                conversationsRemaining: newBalance
              };
            });
          }

          toast.success('Credits added successfully to your account.');
        } catch (confirmErr) {
          console.error('❌ Failed to confirm credit purchase:', confirmErr);
          toast.error('Payment succeeded but credits could not be confirmed. Please contact support if balance is incorrect.');
        }
      }

    } catch (err) {
      console.error('❌ Failed to initiate credit package purchase:', err);
      toast.error('Unable to start credit purchase. Please try again.');
    } finally {
      setPurchasingPackageId(null);
    }
  };

  // Load Clarity credit packages (list of bundles user can buy)
  useEffect(() => {
    const fetchPackages = async () => {
      if (!isAuthenticated) {
        setCreditPackages([]);
        return;
      }
      setCreditPackagesLoading(true);
      setCreditPackagesError(null);
      try {
        const res = await CreditsService.getPackages();
        const payload = res?.data || {};
        const data = payload.data || payload;
        const packages = Array.isArray(data?.packages) ? data.packages : [];
        setCreditPackages(packages);
      } catch (err) {
        console.error("❌ Failed to load Clarity credits packages:", err);
        setCreditPackagesError("Unable to load credit packages");
        setCreditPackages([]);
      } finally {
        setCreditPackagesLoading(false);
      }
    };

    fetchPackages();
  }, [isAuthenticated]);

  // Load Clarity credits transaction history (first page)
  useEffect(() => {
    const fetchHistory = async () => {
      if (!isAuthenticated) {
        setCreditHistory([]);
        return;
      }
      setCreditHistoryLoading(true);
      setCreditHistoryError(null);
      try {
        const res = await CreditsService.getHistory({ page: 1, limit: 20 });
        const payload = res?.data || {};
        const data = payload.data || payload;
        const txns = Array.isArray(data?.transactions) ? data.transactions : [];
        setCreditHistory(txns);
      } catch (err) {
        console.error("❌ Failed to load Clarity credits history:", err);
        setCreditHistoryError("Unable to load credit history");
        setCreditHistory([]);
      } finally {
        setCreditHistoryLoading(false);
      }
    };

    fetchHistory();
  }, [isAuthenticated]);

  // Load Clarity credits usage analytics
  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!isAuthenticated) {
        setCreditAnalytics(null);
        return;
      }
      setCreditAnalyticsLoading(true);
      setCreditAnalyticsError(null);
      try {
        const res = await CreditsService.getAnalytics();
        const payload = res?.data || {};
        const data = payload.data || payload;
        setCreditAnalytics(data || null);

        // If analytics carries an updated balance, sync it into the balance state
        if (data && typeof data.balance === 'number') {
          setCreditBalance((prev) => ({
            ...(prev || {}),
            balance: data.balance,
            conversationsRemaining: data.balance,
            lifetimeEarned: data.lifetimeEarned ?? prev?.lifetimeEarned,
            lifetimeSpent: data.lifetimeSpent ?? prev?.lifetimeSpent
          }));
        }
      } catch (err) {
        console.error("❌ Failed to load Clarity credits analytics:", err);
        setCreditAnalyticsError("Unable to load credit analytics");
        setCreditAnalytics(null);
      } finally {
        setCreditAnalyticsLoading(false);
      }
    };

    fetchAnalytics();
  }, [isAuthenticated]);

  // Load credit status for the currently selected conversation when analytics modal opens
  useEffect(() => {
    const fetchConversationCredits = async () => {
      if (!isCreditsAnalyticsOpen) return;
      const convoId = selectedConversation?.id;
      if (!convoId) {
        setConversationCredits(null);
        setConversationCreditsError(null);
        return;
      }
      setConversationCreditsLoading(true);
      setConversationCreditsError(null);
      try {
        const res = await CreditsService.getConversationStatus(convoId);
        const payload = res?.data || {};
        const data = payload.data || payload;
        setConversationCredits(data || null);
      } catch (err) {
        console.error("❌ Failed to load conversation credits status:", err);
        setConversationCreditsError("Unable to load conversation usage");
        setConversationCredits(null);
      } finally {
        setConversationCreditsLoading(false);
      }
    };

    fetchConversationCredits();
  }, [isCreditsAnalyticsOpen, selectedConversation?.id]);

  // Initialize credits for current user
  const handleInitializeCredits = async () => {
    if (initializingCredits) return;
    try {
      setInitializingCredits(true);
      setInitializeCreditsError(null);
      console.log('🧾 Initializing Clarity credits for current user...');
      await CreditsService.initializeCredits(0);
      toast.success('Credits initialized for your account.');

      // Refresh balance and analytics after initialization
      try {
        const balanceRes = await CreditsService.getBalance();
        const balancePayload = balanceRes?.data || {};
        const balanceData = balancePayload.data || balancePayload;
        setCreditBalance(balanceData || null);
      } catch (err) {
        console.error('❌ Failed to refresh credits balance after init:', err);
      }

      try {
        const analyticsRes = await CreditsService.getAnalytics();
        const analyticsPayload = analyticsRes?.data || {};
        const analyticsData = analyticsPayload.data || analyticsPayload;
        setCreditAnalytics(analyticsData || null);
      } catch (err) {
        console.error('❌ Failed to refresh credits analytics after init:', err);
      }
    } catch (err) {
      console.error('❌ Failed to initialize credits:', err);
      // Try to surface backend error message (e.g. "User already has credits initialized")
      const apiData = err?.response?.data;
      const apiMessage =
        (apiData && (apiData.error || apiData.message)) ||
        err?.message ||
        'Unable to initialize credits. Please try again.';
      setInitializeCreditsError(apiMessage);
      toast.error(apiMessage);
    } finally {
      setInitializingCredits(false);
    }
  };

  // Admin: add bonus credits for current user
  const handleAddBonusCredits = async () => {
    if (bonusSubmitting) return;
    const amountNumber = Number(bonusAmount);
    if (!Number.isFinite(amountNumber) || amountNumber === 0) {
      setBonusError('Enter a non-zero bonus amount.');
      return;
    }
    try {
      setBonusSubmitting(true);
      setBonusError(null);
      const payload = {
        userId: authUser?.id,
        amount: amountNumber,
        reason: bonusReason || 'Bonus credits'
      };
      await CreditsService.addBonusCredits(payload);
      toast.success('Bonus credits added successfully.');
      // Refresh balance and analytics
      try {
        const balanceRes = await CreditsService.getBalance();
        const balancePayload = balanceRes?.data || {};
        const balanceData = balancePayload.data || balancePayload;
        setCreditBalance(balanceData || null);
      } catch (err) {
        console.error('❌ Failed to refresh credits balance after bonus:', err);
      }
      try {
        const analyticsRes = await CreditsService.getAnalytics();
        const analyticsPayload = analyticsRes?.data || {};
        const analyticsData = analyticsPayload.data || analyticsPayload;
        setCreditAnalytics(analyticsData || null);
      } catch (err) {
        console.error('❌ Failed to refresh credits analytics after bonus:', err);
      }
      // Clear form
      setBonusAmount('');
      setBonusReason('');
    } catch (err) {
      console.error('❌ Failed to add bonus credits:', err);
      const apiData = err?.response?.data;
      const baseMessage =
        (apiData && (apiData.error || apiData.message)) ||
        err?.message ||
        'Unable to add bonus credits. Please try again.';
      const detailMessage = apiData?.details;
      const combinedMessage = detailMessage
        ? `${baseMessage}: ${detailMessage}`
        : baseMessage;
      setBonusError(combinedMessage);
      toast.error(combinedMessage);
    } finally {
      setBonusSubmitting(false);
    }
  };

  const speakText = (text) => {
    console.log('speakText called with:', { text: text.substring(0, 50) + '...', ttsEnabled, speechSynthesis: 'speechSynthesis' in window });
    if (!ttsEnabled) {
      console.log('Speech synthesis disabled by user');
      return;
    }
    if (!('speechSynthesis' in window)) {
      toast.error('Speech synthesis is not supported in this browser.');
      return;
    }
    if (!text) {
      toast('Nothing to speak yet. Send a message or wait for a reply.');
      return;
    }
    try {
      try { window.speechSynthesis.resume(); } catch (_e) { }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      if (voice) utter.voice = voice;
      utter.rate = speechRate;
      utter.volume = 1;
      utter.onstart = () => {
        console.log('Speech synthesis started');
        setIsSpeaking(true);
      };
      utter.onend = () => {
        console.log('Speech synthesis ended');
        setIsSpeaking(false);
      };
      utter.onerror = (event) => {
        console.error('Speech synthesis error:', event);
        setIsSpeaking(false);
        // Don't show error toast for interrupted speech (user intentionally stopped it)
        if (event.error !== 'interrupted') {
          toast.error('Speech synthesis error occurred.');
        }
      };
      window.speechSynthesis.speak(utter);
    } catch (_e) {
      console.error('Failed to start speech synthesis:', _e);
      setIsSpeaking(false);
      toast.error('Unable to start speech.');
    }
  };

  // Warm up the TTS engine with a silent utterance to satisfy autoplay policies
  const warmupTTS = () => {
    if (!('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      if (voice) u.voice = voice;
      u.rate = 1;
      u.volume = 0; // silent warmup
      u.onend = () => {
        try { window.speechSynthesis.cancel(); } catch (_e) { }
      };
      try { window.speechSynthesis.resume(); } catch (_e) { }
      window.speechSynthesis.speak(u);
    } catch (_e) { }
  };

  const stopSpeaking = () => {
    try {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      console.log('Speech stopped by user');
    } catch (_e) {
      console.error('Error stopping speech:', _e);
      setIsSpeaking(false);
    }
  };

  // Initialize speech recognition (if supported)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return; // No recognition support

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onerror = (e) => {
      console.warn('🎤 Speech recognition error:', e?.error || e);
      setIsListening(false);
      toast.error('Microphone error. Please allow mic access and try again.');
    };
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => {
      try {
        const transcript = Array.from(event.results)
          .map(r => r[0]?.transcript || '')
          .join(' ')
          .trim();
        if (transcript) {
          console.log('Speech recognized:', transcript);
          setInputMessage(transcript);
          // Ensure next reply is spoken since this was voice input
          console.log('Setting shouldSpeakNext to true for voice input');
          setLastInputMethod('voice');
          console.log('Current ttsEnabled state:', ttsEnabled);
          // Send message with voice flag
          handleSendMessage(transcript);
        } else {
          toast('Did not catch that. Please try again.');
        }
      } catch (_e) {
        console.error('Speech recognition processing error:', _e);
        toast.error('Unable to process speech.');
      }
    };

    recognitionRef.current = recognition;
    return () => {
      try { recognition.stop(); } catch (_e) { }
      recognitionRef.current = null;
    };
  }, []);

  const startListening = () => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      toast.error('Speech recognition not supported in this browser.');
      return;
    }
    try {
      // Ensure the next reply is spoken only for voice-initiated prompts
      setLastInputMethod('voice');
      console.log('Starting voice input - lastInputMethod set to voice');
      console.log('Speech toggle state:', ttsEnabled);
      // Warm up TTS so reply can speak later even after network delay
      if (ttsEnabled) {
        warmupTTS();
        try { window.speechSynthesis.resume(); } catch (_e) { }
        toast.success('Listening... Speak now (speech enabled)');
      } else {
        toast.success('Listening... Speak now (speech disabled)');
      }
      recognition.start();
    } catch (_e) {
      console.error('Failed to start speech recognition:', _e);
      toast.error('Unable to start voice input');
    }
  };

  const stopListening = () => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    try {
      recognition.stop();
      console.log('Stopped listening');
      toast.success('Stopped listening');
    } catch (_e) {
      console.error('Failed to stop speech recognition:', _e);
    }
  };

  // Function to start a new chat
  const handleNewChat = () => {
    // Save current conversation if it has messages
    if (messages.length > 0) {
      const currentDate = new Date().toLocaleDateString();
      const newConversation = {
        id: currentChatId || Date.now().toString(),
        // Use first meaningful user text as the title; fallback handled inside helper
        title: deriveTitleFromMessages(messages) || `Voice Chat - ${currentDate}`,
        messages: [...messages],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messageCount: messages.length,
        lastMessage: messages[messages.length - 1]
      };

      setConversations(prev => [newConversation, ...prev]);
    }

    // Clear current chat and create new chat ID
    setMessages([]);
    setSelectedConversation(null);
    setInputMessage("");
    setCurrentChatId(Date.now().toString());
  };

  // Function to update current chat in conversations (only when not active)
  const updateCurrentChat = () => {
    // Don't add current chat to conversations list - it's shown separately
    // This function is kept for future use if needed
  };

  // No need to update conversations list for current chat
  // Current chat is shown separately in sidebar

  // Live data hooks (read-only)
  const { goals: liveGoals = [] } = useGoals({}, isAuthenticated);
  const { data: billsRaw } = useBills({}, isAuthenticated);
  const { transactions: liveTransactions = [] } = useTransactions({ limit: 200 }, isAuthenticated);
  // Use centralized financial data instead of separate hook
  const { plaidDerivedData: liveSummary } = useFinancialDataContext();

  // Add Plaid account data hook (same pattern as User page)
  const {
    plaidAccounts: chatPlaidAccounts,
    plaidTotalBalance: chatPlaidTotalBalance,
    plaidDerivedData: chatPlaidDerivedData,
    plaidLoading: chatPlaidLoading,
    plaidError: chatPlaidError,
    refetchPlaid: refetchChatPlaid
  } = useFinancialDataContext();

  // Add user profile data hook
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

  const receiptsHook = (() => {
    try {
      return useReceipts({ limit: 50, page: 1 }, isAuthenticated) || {};
    } catch (_e) {
      return {};
    }
  })();
  const allReceipts = receiptsHook.allReceipts || receiptsHook.receipts || [];

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadData = async () => {
    try {
      console.log("🔄 Loading chat conversations...");

      // Single API call to get conversations using documented endpoint
      const res = await ChatService.getConversations({ isActive: true });
      console.log("✅ Chat conversations loaded:", res?.data);

      // Handle response format from documented endpoint
      if (res?.data?.conversations && res.data.conversations.length > 0) {
        setConversations(res.data.conversations);
        // Select the first conversation by default and fetch its full thread
        const firstConversation = res.data.conversations[0];
        setSelectedConversation(firstConversation);
        try {
          const thread = await ChatService.getConversation(firstConversation.id, { includeMetadata: true });
          const threadMessages = thread?.data?.messages || thread?.data?.conversation?.messages || firstConversation?.messages || [];
          setMessages(threadMessages);
        } catch (e) {
          console.warn('⚠️ Falling back to messages embedded in list response');
          setMessages(firstConversation?.messages || []);
        }
      } else {
        // No conversations found, start with empty arrays
        setConversations([]);
        setMessages([]);
        setSelectedConversation(null);
      }
    } catch (error) {
      console.error("❌ Error loading chat data:", error);
      // Set empty arrays on error
      setConversations([]);
      setMessages([]);
      setSelectedConversation(null);
    }
  };

  const handleConversationSelect = async (conversation) => {
    setSelectedConversation(conversation);
    
    // Check if this is a voice session conversation
    if (conversation.type === 'voice' && conversation.sessionId) {
      console.log('🎤 Voice session conversation selected:', conversation.sessionId);
      setSelectedVoiceSessionId(conversation.sessionId);
      setIsVoiceAgentOpen(true);
      return;
    }
    
    setIsLoading(true);
    try {
      // Prefer the dedicated endpoint to fetch a conversation thread
      let thread = await ChatService.getConversation(conversation.id, { includeMetadata: true });
      let threadMessages = thread?.data?.messages || thread?.data?.conversation?.messages;
      // If not available, try the alt endpoint with includeMessages flag
      if (!Array.isArray(threadMessages) || threadMessages.length === 0) {
        const alt = await ChatService.getConversationById(conversation.id, { includeMessages: true, messageLimit: 500 });
        threadMessages = alt?.data?.messages || alt?.data?.conversation?.messages;
      }
      setMessages(Array.isArray(threadMessages) ? threadMessages : (conversation?.messages || []));
    } catch (err) {
      console.error('❌ Failed to load conversation thread:', err);
      setMessages(conversation?.messages || []);
    } finally {
      setIsLoading(false);
      // Scroll to bottom after loading
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 0);
    }
  };

  const handleSendMessage = async (overrideText) => {
    const toSend = (overrideText ?? inputMessage).trim();
    if (!toSend) return;

    // Ensure Plaid data is available before sending
    if (chatPlaidLoading || !Array.isArray(chatPlaidAccounts) || chatPlaidAccounts.length === 0) {
      console.log("⏳ Waiting for Plaid data to be ready...");
      const maxWaitMs = 3000; // up to 3 seconds
      const startTs = Date.now();
      while ((Date.now() - startTs) < maxWaitMs) {
        if (!chatPlaidLoading && Array.isArray(chatPlaidAccounts) && chatPlaidAccounts.length > 0) break;
        // small delay then re-check
        // eslint-disable-next-line no-await-in-loop
        await new Promise(r => setTimeout(r, 250));
      }
    }

    // Determine input method for this message synchronously
    const inputMethod = overrideText ? 'voice' : 'text';
    setLastInputMethod(inputMethod);
    console.log(`Input method for this send: ${inputMethod}`);

    const userMessage = {
      id: Date.now().toString(),
      userId: '',
      conversationId: selectedConversation?.id || '',
      message: toSend,
      sender: 'user',
      messageType: 'text',
      metadata: null,
      aiModel: null,
      processingTime: null,
      feedbackRating: null,
      isSensitive: false,
      parentMessageId: null,
      createdAt: new Date().toISOString()
    };

    // Add user message to chat immediately
    setMessages(prev => [...prev, userMessage]);
    const currentMessage = toSend;
    // Clear input immediately for better UX
    setInputMessage("");
    // Set loading state
    setIsLoading(true);

    console.log('User message added to chat:', userMessage);

    try {
      // Build compact grounded context for AI
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - 7);

      console.log("🔍 Raw data being processed:");
      console.log("- billsRaw:", billsRaw);
      console.log("- liveTransactions:", liveTransactions);
      console.log("- liveGoals:", liveGoals);
      console.log("- allReceipts:", allReceipts);
      console.log("- liveSummary:", liveSummary);
      console.log("- chatPlaidAccounts:", chatPlaidAccounts);
      console.log("- chatPlaidTotalBalance:", chatPlaidTotalBalance);
      console.log("- chatPlaidLoading:", chatPlaidLoading);
      console.log("- chatPlaidError:", chatPlaidError);

      const allBills = (() => {
        const combined = [];
        if (Array.isArray(billsRaw)) combined.push(...billsRaw);
        else if (Array.isArray(billsRaw?.bills)) combined.push(...billsRaw.bills);
        else if (Array.isArray(billsRaw?.data)) combined.push(...billsRaw.data);
        else if (Array.isArray(billsRaw?.results)) combined.push(...billsRaw.results);
        return combined.filter((b, i, self) => i === self.findIndex(x => x.id === b.id));
      })();

      const today = new Date();
      const inDays = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
      const next7 = inDays(7);
      const next30 = inDays(30);
      const next90 = inDays(90);

      const normalizedBills = allBills
        .map(b => ({
          id: b.id,
          name: b.name || b.vendor || 'Bill',
          amount: typeof b.amount === 'string' ? parseFloat(b.amount) : (b.amount || 0),
          dueDate: b.due_date || b.dueDate || b.nextDueDate,
          status: b.status || b.payment_status || null,
          isPaid: b.is_paid ?? b.paid ?? false,
          frequency: b.frequency || b.recurring_interval || null,
          category: b.category || b.type || null,
          vendor: b.vendor || b.merchant || b.payee || null,
          notes: b.notes || b.description || null,
          autopay: b.autopay || b.auto_pay || false
        }))
        .filter(b => b.dueDate)
        .map(b => ({ ...b, due: new Date(b.dueDate) }))
        .filter(b => !Number.isNaN(b.due.getTime()))
        .sort((a, b) => a.due - b.due);

      const upcomingBills = normalizedBills.filter(b => b.due >= today).slice(0, 8);
      const dueSoonBills = normalizedBills.filter(b => b.due >= today && b.due <= next7);
      const overdueBills = normalizedBills.filter(b => b.due < today && !b.isPaid);
      const upcomingBillsNext30 = normalizedBills.filter(b => b.due >= today && b.due <= next30);
      const upcomingBillsNext90 = normalizedBills.filter(b => b.due >= today && b.due <= next90);

      // Current month window
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      const thisMonthBills = normalizedBills.filter(b => b.due >= monthStart && b.due <= monthEnd);

      const recentTx = (Array.isArray(liveTransactions) ? liveTransactions : [])
        .filter(t => new Date(t.date || t.createdAt || t.transaction_date) >= startOfWeek)
        .sort((a, b) => new Date(b.date || b.createdAt || b.transaction_date) - new Date(a.date || a.createdAt || a.transaction_date))
        .slice(0, 15)
        .map(t => ({ id: t.id, amount: Number(t.amount || 0), category: t.category || t.category_name || t.subcategory || 'Other', date: t.date || t.createdAt || t.transaction_date, name: t.merchant || t.name || t.description || 'Transaction' }));

      const goalsSnapshot = (Array.isArray(liveGoals) ? liveGoals : []).slice(0, 8).map(g => ({
        id: g.id,
        title: g.title || g.name,
        category: g.category || 'general',
        monthly_contribution: g.monthly_contribution || g.monthlyContribution || 0,
        target_amount: g.target_amount || g.targetAmount || 0,
        current_amount: g.current_amount || g.currentAmount || 0,
        target_date: g.target_date || g.targetDate || null
      }));

      const recentReceipts = (Array.isArray(allReceipts) ? allReceipts : [])
        .filter(r => {
          const d = new Date(r.date || r.uploadDate || r.createdAt);
          return !Number.isNaN(d.getTime()) && d >= startOfWeek;
        })
        .sort((a, b) => new Date(b.date || b.uploadDate || b.createdAt) - new Date(a.date || a.uploadDate || a.createdAt))
        .slice(0, 15)
        .map(r => ({ id: r.id, amount: Number(r.amount || 0), vendor: r.vendorName || r.vendor || 'Receipt', date: r.date || r.uploadDate || r.createdAt }));
      const receiptsSummary = {
        count: recentReceipts.length,
        totalAmount: recentReceipts.reduce((s, r) => s + (Number.isFinite(r.amount) ? r.amount : 0), 0)
      };

      // Build Plaid accounts summary for AI context (same pattern as User page)
      const plaidAccountsSummary = (Array.isArray(chatPlaidAccounts) ? chatPlaidAccounts : []).map(acc => ({
        name: acc.account_name || acc.name || 'Account',
        institution: acc.institution_name || acc.institution || 'Bank',
        type: acc.type || acc.subtype || 'account',
        currentBalance: acc.current_balance || acc.balance || 0,
        availableBalance: acc.available_balance || acc.balance || 0,
        accountId: acc.account_id || acc.id
      }));

      // Try to load locally stored buckets created on SmartSavingsBuckets page (if any)
      let localBuckets = [];
      try {
        const rawBuckets = localStorage.getItem('smart_savings_buckets');
        if (rawBuckets) {
          const parsed = JSON.parse(rawBuckets);
          if (Array.isArray(parsed)) localBuckets = parsed;
        }
      } catch (e) {
        console.warn('⚠️ Unable to parse local savings buckets from storage');
      }

      const contextSnapshot = {
        timestamp: now.toISOString(),
        user: {
          id: authUser?.id || '',
          name: authUser?.firstName || authUser?.fullName || '',
          monthlyIncome: userProfile?.monthlyIncome || 0,
          payFrequency: userProfile?.payFrequency || 'bi-weekly',
          paydayDates: userProfile?.paydayDates || [1, 15]
        },
        financialSummary: liveSummary || {},
        // Dashboard summary derived from Plaid data available to the dashboard
        dashboard: {
          plaid: {
            accountCount: plaidAccountsSummary.length,
            totalBalance: chatPlaidTotalBalance || 0,
            accounts: plaidAccountsSummary
          }
        },
        pages: {
          userPage: {
            monthlyIncome: userProfile?.monthlyIncome || 0,
            payFrequency: userProfile?.payFrequency || 'bi-weekly',
            paydayDates: userProfile?.paydayDates || [1, 15]
          },
          dashboardPage: {
            hero: {
              totalBalance: chatPlaidTotalBalance || 0,
              accounts: plaidAccountsSummary
            }
          },
          billsPage: {
            allBills: normalizedBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), status: b.status, isPaid: b.isPaid, frequency: b.frequency, category: b.category, vendor: b.vendor, autopay: b.autopay })),
            counts: {
              total: allBills.length,
              overdue: overdueBills.length,
              next7: dueSoonBills.length,
              next30: upcomingBillsNext30.length,
              next90: upcomingBillsNext90.length
            }
          },
          goalsPage: {
            allGoals: (Array.isArray(liveGoals) ? liveGoals : []),
            summary: {
              total: (Array.isArray(liveGoals) ? liveGoals.length : 0),
              monthlyContributions: (Array.isArray(liveGoals) ? liveGoals.reduce((s, g) => s + (Number(g.monthly_contribution || g.monthlyContribution || 0)), 0) : 0)
            }
          },
          transactionsPage: {
            all: (Array.isArray(liveTransactions) ? liveTransactions : []),
            recent: recentTx
          },
          receiptsPage: {
            all: (Array.isArray(allReceipts) ? allReceipts : []),
            recent: recentReceipts
          },
          cashFlowPage: {
            // Provide inputs the cashflow uses so backend can mirror logic if needed
            monthlyIncome: userProfile?.monthlyIncome || liveSummary?.totalIncome || 0,
            billsThisMonth: thisMonthBills.reduce((s, b) => s + (b.amount || 0), 0),
            goalsMonthly: (Array.isArray(liveGoals) ? liveGoals.reduce((s, g) => s + (Number(g.monthly_contribution || g.monthlyContribution || 0)), 0) : 0),
            transactionsRecent: recentTx
          },
          bucketsPage: {
            list: localBuckets,
            totals: {
              target: Array.isArray(localBuckets) ? localBuckets.reduce((s, b) => s + (Number(b.targetAmount) || 0), 0) : 0,
              saved: Array.isArray(localBuckets) ? localBuckets.reduce((s, b) => s + (Number(b.currentBalance) || 0), 0) : 0
            }
          }
        },
        plaidAccounts: {
          accounts: plaidAccountsSummary,
          totalBalance: chatPlaidTotalBalance || 0,
          accountCount: plaidAccountsSummary.length,
          summary: plaidAccountsSummary.length > 0
            ? `${plaidAccountsSummary.length} connected account(s) with total balance of $${(chatPlaidTotalBalance || 0).toFixed(2)}`
            : 'No Plaid accounts connected',
          breakdown: plaidAccountsSummary.map(acc =>
            `${acc.institution} ${acc.name}: $${acc.currentBalance.toFixed(2)}`
          ).join(', ')
        },
        bills: {
          upcoming: upcomingBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), vendor: b.vendor })),
          all: normalizedBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), status: b.status, isPaid: b.isPaid, frequency: b.frequency, category: b.category, vendor: b.vendor, notes: b.notes, autopay: b.autopay })),
          dueSoon7: {
            list: dueSoonBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), vendor: b.vendor })),
            totalAmount: dueSoonBills.reduce((s, b) => s + (b.amount || 0), 0)
          },
          overdue: {
            list: overdueBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), vendor: b.vendor })),
            totalAmount: overdueBills.reduce((s, b) => s + (b.amount || 0), 0)
          },
          next30: {
            list: upcomingBillsNext30.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString() })),
            totalAmount: upcomingBillsNext30.reduce((s, b) => s + (b.amount || 0), 0)
          },
          next90: {
            list: upcomingBillsNext90.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString() })),
            totalAmount: upcomingBillsNext90.reduce((s, b) => s + (b.amount || 0), 0)
          },
          thisMonth: {
            list: thisMonthBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), vendor: b.vendor })),
            totalAmount: thisMonthBills.reduce((s, b) => s + (b.amount || 0), 0)
          },
          total: allBills.length,
          summary: `${upcomingBills.length} upcoming bills worth $${upcomingBills.reduce((s, b) => s + b.amount, 0).toFixed(2)} (7-day: $${dueSoonBills.reduce((s, b) => s + (b.amount || 0), 0).toFixed(2)}, 30-day: $${upcomingBillsNext30.reduce((s, b) => s + (b.amount || 0), 0).toFixed(2)}, 90-day: $${upcomingBillsNext90.reduce((s, b) => s + (b.amount || 0), 0).toFixed(2)}, overdue: $${overdueBills.reduce((s, b) => s + (b.amount || 0), 0).toFixed(2)})`
        },
        goals: {
          list: goalsSnapshot,
          total: liveGoals.length,
          monthlyContributions: goalsSnapshot.reduce((s, g) => s + (g.monthly_contribution || 0), 0)
        },
        // Savings buckets (local, until backed by API)
        buckets: {
          list: localBuckets,
          total: Array.isArray(localBuckets) ? localBuckets.length : 0,
          totalTarget: Array.isArray(localBuckets) ? localBuckets.reduce((s, b) => s + (Number(b.targetAmount) || 0), 0) : 0,
          totalSaved: Array.isArray(localBuckets) ? localBuckets.reduce((s, b) => s + (Number(b.currentBalance) || 0), 0) : 0
        },
        transactions: {
          recent: recentTx,
          weeklyTotal: recentTx.length,
          weeklySpent: recentTx.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0),
          weeklyIncome: recentTx.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0),
          allTransactionsCount: liveTransactions.length
        },
        receipts: {
          recent: recentReceipts,
          summary: receiptsSummary,
          weeklyReceiptSpend: receiptsSummary.totalAmount
        }
      };

      console.log("🚀 Sending message to chat API:", currentMessage);
      console.log("📊 Context snapshot being sent:", {
        billsCount: contextSnapshot.bills.total,
        transactionsCount: contextSnapshot.transactions.allTransactionsCount,
        recentTransactionsCount: contextSnapshot.transactions.recent.length,
        goalsCount: contextSnapshot.goals.total,
        receiptsCount: contextSnapshot.receipts.recent.length,
        plaidAccountsCount: contextSnapshot.plaidAccounts.accountCount,
        plaidTotalBalance: contextSnapshot.plaidAccounts.totalBalance,
        chatPlaidLoading: chatPlaidLoading,
        chatPlaidError: chatPlaidError
      });
      console.log("📊 Full context snapshot:", JSON.stringify({ ...contextSnapshot, pages: { ...contextSnapshot.pages, transactionsPage: { counts: { total: contextSnapshot.transactions.allTransactionsCount } } } }, null, 2));

      // Debug: Log the actual Plaid accounts data being sent
      console.log("🔍 PLAID ACCOUNTS DATA BEING SENT TO AI:", {
        rawChatPlaidAccounts: chatPlaidAccounts,
        rawChatPlaidTotalBalance: chatPlaidTotalBalance,
        processedPlaidAccountsSummary: plaidAccountsSummary,
        contextPlaidAccounts: contextSnapshot.plaidAccounts
      });
      const response = await ChatService.sendMessage({
        message: currentMessage,
        sender: 'user',
        messageType: 'text',
        isSensitive: false,
        conversationId: selectedConversation?.id,
        metadata: {
          app_context: contextSnapshot,
          plaid_data: {
            accounts: plaidAccountsSummary,
            total_balance: chatPlaidTotalBalance || 0,
            account_count: plaidAccountsSummary.length,
            loading: chatPlaidLoading,
            error: chatPlaidError,
            // Redundant raw fields to help backends that don't parse deeply
            has_plaid: Array.isArray(chatPlaidAccounts) && chatPlaidAccounts.length > 0,
            raw_accounts: chatPlaidAccounts || [],
            derived: contextSnapshot.dashboard?.plaid || {}
          },
          instructions: `CRITICAL: You have access to the user's live financial data in app_context AND plaid_data. You MUST reference this actual data, not make assumptions.

CURRENT DATA SUMMARY:
- Plaid Connected Accounts: ${contextSnapshot.plaidAccounts.accountCount} account(s)
- Total Plaid Balance: $${contextSnapshot.plaidAccounts.totalBalance.toFixed(2)}
- Account Breakdown: ${contextSnapshot.plaidAccounts.breakdown || 'No accounts'}
- User Monthly Income: $${contextSnapshot.user.monthlyIncome || 0}
- Pay Frequency: ${contextSnapshot.user.payFrequency}
- Payday Dates: ${contextSnapshot.user.paydayDates.join(', ')}
- Total Transactions: ${contextSnapshot.transactions.allTransactionsCount}
- Recent Transactions (7 days): ${contextSnapshot.transactions.recent.length} 
- Weekly Spending: $${contextSnapshot.transactions.weeklySpent.toFixed(2)}
- Weekly Income: $${contextSnapshot.transactions.weeklyIncome.toFixed(2)}
- Total Bills: ${contextSnapshot.bills.total}
- Upcoming Bills: ${contextSnapshot.bills.upcoming.length} worth $${contextSnapshot.bills.upcoming.reduce((s, b) => s + b.amount, 0).toFixed(2)}
- Active Goals: ${contextSnapshot.goals.total} with $${contextSnapshot.goals.monthlyContributions} monthly contributions
- Recent Receipts: ${contextSnapshot.receipts.recent.length} worth $${contextSnapshot.receipts.weeklyReceiptSpend.toFixed(2)}

MANDATORY: When user asks about their balance, accounts, or financial status, you MUST reference the Plaid account data above. For example: "I can see you have ${contextSnapshot.plaidAccounts.accountCount} connected account(s) with a total balance of $${contextSnapshot.plaidAccounts.totalBalance.toFixed(2)}. Specifically: ${contextSnapshot.plaidAccounts.breakdown}"

Start your response by acknowledging the actual data you see. For example: "Based on your ${contextSnapshot.transactions.recent.length} recent transactions totaling $${contextSnapshot.transactions.weeklySpent.toFixed(2)} in spending and your ${contextSnapshot.plaidAccounts.accountCount} Plaid account(s) with $${contextSnapshot.plaidAccounts.totalBalance.toFixed(2)} total balance..."

NEVER say "no accounts" or "no balance" if the Plaid data shows accounts. Always use the specific Plaid account names, institutions, and balances provided.`
        }
      });
      console.log("✅ Chat API response:", response?.data);

      // Use the response data directly (already transformed by service)
      const aiMessage = {
        id: response.data.id || Date.now().toString(),
        userId: response.data.userId || '',
        conversationId: response.data.conversationId || selectedConversation?.id || '',
        message: response.data.message || 'I received your message, but I\'m having trouble processing it right now.',
        sender: response.data.sender || 'ai',
        messageType: response.data.messageType || 'text',
        metadata: response.data.metadata || null,
        aiModel: response.data.aiModel || null,
        processingTime: response.data.processingTime || null,
        feedbackRating: response.data.feedbackRating || null,
        isSensitive: response.data.isSensitive || false,
        parentMessageId: response.data.parentMessageId || null,
        createdAt: response.data.createdAt || new Date().toISOString()
      };

      setMessages(prev => [...prev, aiMessage]);
      // Speak latest AI message only when last input was via voice
      console.log('Speech response check:', { inputMethod, ttsEnabled, message: aiMessage.message.substring(0, 50) + '...' });
      if (inputMethod === 'voice' && ttsEnabled) {
        console.log('Speaking AI response:', aiMessage.message);
        // Add a small delay to ensure message is displayed before speaking
        setTimeout(() => {
          console.log('About to speak:', aiMessage.message);
          speakText(aiMessage.message);
        }, 1000);
        // reset to text so only explicit voice prompts trigger speech
        setLastInputMethod('text');
      } else if (inputMethod === 'voice' && !ttsEnabled) {
        console.log('Speech disabled - not speaking AI response');
        setLastInputMethod('text');
      } else {
        console.log('Text input - not speaking AI response');
      }

    } catch (error) {
      console.error("❌ Error sending message:", error);

      // Create error response using ChatMessage schema
      const errorResponse = {
        id: Date.now().toString(),
        userId: '',
        conversationId: '',
        message: 'I apologize, but I\'m having trouble connecting right now. Please try again in a moment.',
        sender: 'ai',
        messageType: 'text',
        metadata: null,
        aiModel: null,
        processingTime: null,
        feedbackRating: null,
        isSensitive: false,
        parentMessageId: null,
        createdAt: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorResponse]);
    }

    setIsLoading(false);
  };

  const quickQuestions = [
    { text: "How can I save more money?", icon: DollarSign },
    { text: "Help me create a budget", icon: Target },
    { text: "Analyze my spending patterns", icon: TrendingUp },
    { text: "Financial tips for beginners", icon: Lightbulb }
  ];

  const handleQuickQuestion = (question) => {
    setInputMessage(question);
  };

  return (
    <PageWrapper contentClassName="space-y-6">
      <div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="h-[calc(100vh-3rem)] border-0 shadow-lg bg-white overflow-hidden flex flex-col">
            <CardHeader className="bg-white border-b">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                  <MessageCircle className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-800">AI Financial Advisor</h1>
                  <p className="text-sm text-gray-500">Your personal CFO assistant</p>
                </div>
                <div className="flex items-center gap-4">
                  {/* Clarity Credits (C2) summary */}
                  <div className="hidden md:flex flex-col text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-700">
                        Clarity Credits
                      </span>
                      {creditPackages && creditPackages.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowCreditPackages(true);
                            setShowCreditHistory(false);
                          }}
                          className="px-2 py-0.5 text-[11px] rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 hover:bg-indigo-100 transition"
                        >
                          View packages
                        </button>
                      )}
                      {creditHistory && creditHistory.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowCreditHistory(true);
                            setShowCreditPackages(false);
                          }}
                          className="px-2 py-0.5 text-[11px] rounded-full bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 transition"
                        >
                          View history
                        </button>
                      )}
                      {creditAnalytics && (
                        <button
                          type="button"
                          onClick={() => setIsCreditsAnalyticsOpen(true)}
                          className="px-2 py-0.5 text-[11px] rounded-full bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition"
                        >
                          View analytics
                        </button>
                      )}
                    </div>
                    {creditLoading && (
                      <span>Loading credits…</span>
                    )}
                    {!creditLoading && creditError && (
                      <span className="text-red-500">Credits unavailable</span>
                    )}
                    {!creditLoading && !creditError && creditBalance && (
                      <span>
                        {creditBalance.conversationsRemaining ?? creditBalance.balance} left •
                        Lifetime used {creditBalance.lifetimeSpent ?? 0}
                      </span>
                    )}
                    {creditAnalyticsLoading && (
                      <span>Loading usage analytics…</span>
                    )}
                    {!creditAnalyticsLoading && creditAnalyticsError && (
                      <span className="text-red-500">{creditAnalyticsError}</span>
                    )}
                    {!creditAnalyticsLoading && !creditAnalyticsError && creditAnalytics && (
                      <span>
                        {creditAnalytics.totalConversations ?? 0} conversations •{" "}
                        {creditAnalytics.totalExchanges ?? 0} exchanges • est $
                        {creditAnalytics.estimatedCostPerExchange ?? "0.00"}/exchange
                      </span>
                    )}
                    {/* Packages and history are now shown in modal popups, not inline */}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={isSidebarOpen ? "Close conversations" : "Open conversations"}
                    className="border-gray-200 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700"
                    onClick={() => setIsSidebarOpen((prev) => !prev)}
                  >
                    {isSidebarOpen ? (
                      <ChevronLeft className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <div className="ml-auto flex gap-2 items-center">
                  {/* Voice Chat Button */}
                  <VoiceChatButton
                    onClick={() => {
                      setIsVoiceAgentOpen(true);
                      // Start voice session immediately when button is clicked
                      setTimeout(() => {
                        // Trigger voice session start after modal opens
                        window.dispatchEvent(new CustomEvent('start-voice-session'));
                      }, 100);
                    }}
                    isActive={isVoiceAgentOpen}
                    size="sm"
                    showAIPowered={true}
                  />

                  {/* New Chat Plus Button */}
                  <PlusButton
                    variant="new-chat"
                    onNewChat={handleNewChat}
                    size="sm"
                  />
                </div>
              </CardTitle>
            </CardHeader>

            <CardContent className="flex-1 flex p-0 overflow-hidden">
              {/* Conversations Sidebar */}
              {isSidebarOpen && (
                <div className="w-80 border-r border-gray-200 bg-gray-50 flex flex-col">
                  <div className="p-4 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-800">Conversations</h3>
                    <p className="text-sm text-gray-500">{conversations.length} conversations</p>
                  </div>
                  <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                    {/* Show current active chat if it has messages */}
                    {messages.length > 0 && currentChatId && (
                      <div className="p-4 border-b border-gray-100 bg-indigo-50 border-indigo-200">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 truncate">
                              {deriveTitleFromMessages(messages)}
                            </h4>
                            <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                              {messages[messages.length - 1]?.message || 'No messages yet'}
                            </p>
                            <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                              <span>{messages.length} messages</span>
                              <span>•</span>
                              <span>{new Date().toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Show saved conversations (excluding current chat) */}
                    {conversations.filter(conversation => conversation.id !== currentChatId).map((conversation) => (
                      <div
                        key={conversation.id}
                        onClick={() => handleConversationSelect(conversation)}
                        className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-100 transition-colors ${selectedConversation?.id === conversation.id ? 'bg-indigo-50 border-indigo-200' : ''
                          }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 truncate">{(conversation.title && conversation.title.trim()) || deriveTitleFromMessages(conversation.messages || [])}</h4>
                            <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                              {conversation.lastMessage?.message || 'No messages yet'}
                            </p>
                            <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                              <span>{conversation.messageCount} messages</span>
                              <span>•</span>
                              <span>{new Date(conversation.updatedAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                    {conversations.length === 0 && messages.length === 0 && (
                      <div className="p-4 text-center text-gray-500">
                        <MessageCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">No conversations yet</p>
                        <p className="text-xs">Start a new chat below</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Messages Area */}
              <div className="flex-1 flex flex-col">
                <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 p-6 space-y-6">
                  <AnimatePresence>
                    {messages.map((message, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.3 }}
                        className={`flex items-end gap-3 ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {message.sender === 'ai' && (
                          <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                            <Sparkles className="w-5 h-5" />
                          </div>
                        )}
                        <div className={`max-w-[80%] p-3 rounded-2xl ${message.sender === 'user'
                            ? 'bg-indigo-600 text-white rounded-br-lg'
                            : 'bg-slate-100 text-gray-800 rounded-bl-lg'
                          }`}>
                          {message.sender === 'user' ? (
                            <p className="whitespace-pre-wrap text-sm">{message.message}</p>
                          ) : (
                            <div className="text-sm">
                              <MarkdownRenderer content={message.message} />
                            </div>
                          )}

                          {/* Show additional schema information for AI messages */}
                          {message.sender === 'ai' && (
                            <div className="mt-2 text-xs opacity-70">
                              {message.aiModel && (
                                <span className="inline-block mr-2">🤖 {message.aiModel}</span>
                              )}
                              {message.processingTime && (
                                <span className="inline-block mr-2">⏱️ {message.processingTime}ms</span>
                              )}
                              {message.messageType && message.messageType !== 'text' && (
                                <span className="inline-block mr-2">📝 {message.messageType}</span>
                              )}
                              {message.isSensitive && (
                                <span className="inline-block mr-2">⚠️ Sensitive</span>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {isLoading && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-end gap-3 justify-start"
                    >
                      <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div className="max-w-[80%] p-3 rounded-2xl bg-slate-100">
                        <div className="flex items-center gap-2">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" />
                            <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.1s]" />
                            <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Questions */}
                {messages.length <= 1 && !isLoading && (
                  <div className="px-6 pb-4 border-t pt-4">
                    <p className="text-sm text-gray-600 mb-3">Quick questions to get started:</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {quickQuestions.map((question, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          className="justify-start text-left h-auto py-3 px-4 bg-gray-100 border-gray-200 hover:bg-gray-200 hover:border-gray-300"
                          onClick={() => handleQuickQuestion(question.text)}
                        >
                          <question.icon className="w-4 h-4 mr-2 text-gray-700" />
                          <span className="text-sm text-gray-700">{question.text}</span>
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Input Area */}
                <div className="border-t bg-white p-4">
                  <div className="flex gap-3 items-center bg-slate-100 rounded-lg p-2">
                    <Input
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      placeholder="Ask about your finances, budgets, or goals..."
                      className={`flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          console.log('Enter key pressed, input:', inputMessage);
                          handleSendMessage();
                        }
                      }}
                      disabled={isLoading}
                    />
                    {/* Voice input button with stop control for both listening and speaking */}
                    <Button
                      size="icon"
                      type="button"
                      onClick={() => {
                        // If assistant is speaking, stop it immediately
                        if (isSpeaking) {
                          stopSpeaking();
                          return;
                        }
                        // Toggle listening
                        if (isListening) {
                          stopListening();
                        } else {
                          startListening();
                        }
                      }}
                      className={`rounded-md transition-all duration-200 ${isSpeaking
                          ? 'bg-red-600 hover:bg-red-700 text-white'
                          : isListening
                            ? 'bg-orange-600 hover:bg-orange-700 text-white animate-pulse'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      title={
                        isSpeaking
                          ? 'Stop speech'
                          : isListening
                            ? 'Stop listening'
                            : 'Start voice input (will speak response if speech is enabled)'
                      }
                    >
                      {isSpeaking ? (
                        <Square className="w-4 h-4" />
                      ) : isListening ? (
                        <MicOff className="w-4 h-4" />
                      ) : (
                        <Mic className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      size="icon"
                      onClick={() => {
                        console.log('Send button clicked, input:', inputMessage);
                        handleSendMessage();
                      }}
                      disabled={!inputMessage.trim() || isLoading}
                      className={`rounded-md transition-all duration-200 ${isLoading
                          ? 'bg-gray-400 cursor-not-allowed'
                          : 'bg-indigo-600 hover:bg-indigo-700'
                        } text-white`}
                    >
                      <Send className="w-4 h-4 text-white" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Voice Agent Modal */}
      <VoiceAgent
        isOpen={isVoiceAgentOpen}
        onClose={() => {
          setIsVoiceAgentOpen(false);
          setSelectedVoiceSessionId(null);
        }}
        userId={authUser?.id}
        conversationId={currentChatId}
        sessionId={selectedVoiceSessionId}
      />

      {/* Credits Analytics Modal */}
      {isCreditsAnalyticsOpen &&
        createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => setIsCreditsAnalyticsOpen(false)}
          >
            <div
              className="w-[96vw] max-w-5xl bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-[90vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Clarity Credits Analytics</h2>
                  <p className="text-xs text-gray-500">
                    Detailed usage analytics for your AnkFin AI conversations and credits.
                  </p>
                </div>
                <button
                  onClick={() => setIsCreditsAnalyticsOpen(false)}
                  className="p-1.5 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <ScrollArea className="h-[70vh] pr-4">
                  <div className="flex flex-col gap-5 px-6 py-4">
                    {creditAnalyticsLoading && !creditAnalytics && (
                      <p className="text-sm text-gray-500">Loading analytics…</p>
                    )}
                    {!creditAnalyticsLoading && creditAnalyticsError && !creditAnalytics && (
                      <p className="text-sm text-red-500">{creditAnalyticsError}</p>
                    )}
                    {!creditAnalyticsLoading && creditAnalytics && (
                      <>
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm text-gray-600">
                            Manage and inspect how your Clarity credits are being used across conversations.
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleInitializeCredits}
                            disabled={initializingCredits}
                            className="whitespace-nowrap"
                          >
                            {initializingCredits ? 'Initializing…' : 'Initialize credits'}
                          </Button>
                        </div>
                        {initializeCreditsError && (
                          <p className="text-xs text-red-600">
                            {initializeCreditsError}
                          </p>
                        )}

                        {/* Admin: Bonus credits */}
                        <div className="mt-2 rounded-lg border border-purple-100 bg-purple-50 px-4 py-3 text-xs flex flex-col gap-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-purple-800">
                              Admin: Add bonus credits to this account
                            </p>
                            {authUser?.id && (
                              <p className="text-[11px] text-purple-700">
                                User ID: {authUser.id}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="number"
                              className="w-24 rounded-md border border-purple-200 px-2 py-1 text-xs"
                              placeholder="Amount"
                              value={bonusAmount}
                              onChange={(e) => setBonusAmount(e.target.value)}
                            />
                            <input
                              type="text"
                              className="flex-1 min-w-[140px] rounded-md border border-purple-200 px-2 py-1 text-xs"
                              placeholder="Reason (optional)"
                              value={bonusReason}
                              onChange={(e) => setBonusReason(e.target.value)}
                            />
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={bonusSubmitting}
                              onClick={handleAddBonusCredits}
                              className="text-xs"
                            >
                              {bonusSubmitting ? 'Adding…' : 'Add bonus'}
                            </Button>
                          </div>
                          {bonusError && (
                            <p className="text-[11px] text-red-600">
                              {bonusError}
                            </p>
                          )}
                        </div>

                        {/* Current conversation usage */}
                        <div className="rounded-lg border border-indigo-100 bg-indigo-50 px-5 py-4 text-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                              Current conversation usage
                            </p>
                            {selectedConversation?.id ? (
                              <p className="text-xs text-indigo-800">
                                Conversation ID: {selectedConversation.id}
                              </p>
                            ) : (
                              <p className="text-xs text-indigo-800">
                                No conversation selected. Open a conversation to see per-chat usage.
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-4 items-center">
                            {conversationCreditsLoading && (
                              <p className="text-xs text-indigo-700">Loading conversation usage…</p>
                            )}
                            {!conversationCreditsLoading && conversationCreditsError && (
                              <p className="text-xs text-red-600">{conversationCreditsError}</p>
                            )}
                            {!conversationCreditsLoading &&
                              !conversationCreditsError &&
                              conversationCredits && (
                                <>
                                  <div className="flex flex-col">
                                    <span className="text-[11px] text-indigo-700">Exchanges</span>
                                    <span className="text-sm font-semibold text-indigo-900">
                                      {conversationCredits.exchangeCount}/{conversationCredits.maxExchanges}
                                    </span>
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-[11px] text-indigo-700">Remaining</span>
                                    <span className="text-sm font-semibold text-indigo-900">
                                      {conversationCredits.remainingExchanges}
                                    </span>
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-[11px] text-indigo-700">Tokens used</span>
                                    <span className="text-sm font-semibold text-indigo-900">
                                      {conversationCredits.totalTokensUsed}
                                    </span>
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-[11px] text-indigo-700">Credits used</span>
                                    <span className="text-sm font-semibold text-indigo-900">
                                      {conversationCredits.creditsUsed}
                                    </span>
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-[11px] text-indigo-700">Status</span>
                                    <span className="text-sm font-semibold text-indigo-900">
                                      {conversationCredits.needsMoreCredits
                                        ? "Needs more credits"
                                        : conversationCredits.isActive
                                        ? "Active"
                                        : "Inactive"}
                                    </span>
                                  </div>
                                </>
                              )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                            <p className="text-xs text-gray-500">Current balance</p>
                            <p className="text-lg font-semibold text-gray-900">
                              {creditAnalytics.balance}
                            </p>
                          </div>
                          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                            <p className="text-xs text-gray-500">Lifetime earned</p>
                            <p className="text-lg font-semibold text-emerald-700">
                              {creditAnalytics.lifetimeEarned}
                            </p>
                          </div>
                          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                            <p className="text-xs text-gray-500">Lifetime spent</p>
                            <p className="text-lg font-semibold text-rose-700">
                              {creditAnalytics.lifetimeSpent}
                            </p>
                          </div>
                          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                            <p className="text-xs text-gray-500">Total conversations</p>
                            <p className="text-lg font-semibold text-gray-900">
                              {creditAnalytics.totalConversations}
                            </p>
                          </div>
                          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                            <p className="text-xs text-gray-500">Total exchanges</p>
                            <p className="text-lg font-semibold text-gray-900">
                              {creditAnalytics.totalExchanges}
                            </p>
                          </div>
                          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                            <p className="text-xs text-gray-500">Total tokens used</p>
                            <p className="text-lg font-semibold text-gray-900">
                              {creditAnalytics.totalTokensUsed}
                            </p>
                          </div>
                          <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
                            <p className="text-xs text-gray-500">Voice vs text exchanges</p>
                            <p className="text-sm font-semibold text-gray-900">
                              {creditAnalytics.voiceExchanges} voice •{" "}
                              {creditAnalytics.textExchanges} text
                            </p>
                            <p className="text-xs text-gray-500">
                              Voice ratio {creditAnalytics.voiceRatio}
                            </p>
                          </div>
                          <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
                            <p className="text-xs text-gray-500">Est. cost per exchange</p>
                            <p className="text-lg font-semibold text-gray-900">
                              ${creditAnalytics.estimatedCostPerExchange}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2">
                          <h3 className="text-sm font-semibold text-gray-900 mb-2">
                            Recent credit transactions
                          </h3>
                          {Array.isArray(creditAnalytics.recentTransactions) &&
                          creditAnalytics.recentTransactions.length > 0 ? (
                            <ScrollArea className="h-64 border border-gray-200 rounded-lg bg-gray-50">
                              <div className="divide-y divide-gray-200">
                                {creditAnalytics.recentTransactions.map((txn) => (
                                  <div
                                    key={txn.id}
                                    className="flex items-center justify-between px-3 py-2 text-sm bg-white"
                                  >
                                    <div className="flex flex-col">
                                      <span className="font-medium text-gray-900 capitalize">
                                        {txn.type?.replace(/_/g, " ") || "transaction"}
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        {txn.description || "No description"}
                                      </span>
                                      <span className="text-[11px] text-gray-400">
                                        {txn.createdAt
                                          ? new Date(txn.createdAt).toLocaleString()
                                          : ""}
                                      </span>
                                    </div>
                                    <div className="flex flex-col items-end gap-0.5">
                                      <span
                                        className={
                                          txn.amount < 0 ? "text-rose-600" : "text-emerald-600"
                                        }
                                      >
                                        {txn.amount > 0 ? `+${txn.amount}` : txn.amount}
                                      </span>
                                      <span className="text-[11px] text-gray-500">
                                        Balance after: {txn.balanceAfter}
                                      </span>
                                      {txn.priceUsd != null && (
                                        <span className="text-[11px] text-gray-500">
                                          Price: ${txn.priceUsd}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </ScrollArea>
                          ) : (
                            <p className="text-xs text-gray-500">
                              No recent credit transactions found.
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Credit Packages Modal */}
      {showCreditPackages &&
        createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => setShowCreditPackages(false)}
          >
            <div
              className="w-[95vw] max-w-md bg-white border border-gray-200 rounded-xl shadow-2xl max-h-[80vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Clarity Credit Packages</h2>
                  <p className="text-xs text-gray-500">
                    Choose a package to purchase additional AI conversations.
                  </p>
                </div>
                <button
                  onClick={() => setShowCreditPackages(false)}
                  className="p-1 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <ScrollArea className="h-[60vh] pr-2">
                  <div className="p-4 space-y-2">
                    {creditPackagesLoading && (
                      <p className="text-xs text-gray-500">Loading packages…</p>
                    )}
                    {!creditPackagesLoading && creditPackagesError && (
                      <p className="text-xs text-red-500">{creditPackagesError}</p>
                    )}
                    {!creditPackagesLoading &&
                      !creditPackagesError &&
                      creditPackages &&
                      creditPackages.map((pkg) => (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => handlePurchasePackage(pkg)}
                          className={`w-full text-left px-3 py-2 rounded-md border text-xs bg-white shadow-sm flex flex-col cursor-pointer transition ${
                            pkg.popular
                              ? "border-indigo-300 bg-indigo-50/70"
                              : "border-gray-200 hover:border-indigo-200 hover:bg-indigo-50/40"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-gray-800">{pkg.name}</span>
                            {pkg.popular && (
                              <span className="text-[10px] font-semibold text-indigo-700">
                                Popular
                              </span>
                            )}
                          </div>
                          <span className="text-gray-600">
                            {pkg.credits} convos • ${pkg.priceUsd}
                          </span>
                          <div className="flex items-center justify-between mt-0.5">
                            <span className="text-[10px] text-gray-500">
                              ${pkg.pricePerCredit}/credit
                            </span>
                            {purchasingPackageId === pkg.id && (
                              <span className="text-[10px] text-indigo-600">Processing...</span>
                            )}
                          </div>
                        </button>
                      ))}
                    {!creditPackagesLoading &&
                      !creditPackagesError &&
                      creditPackages &&
                      creditPackages.length === 0 && (
                        <p className="text-xs text-gray-500">
                          No packages available at the moment. Please try again later.
                        </p>
                      )}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Credit History Modal */}
      {showCreditHistory &&
        createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => setShowCreditHistory(false)}
          >
            <div
              className="w-[95vw] max-w-md bg-white border border-gray-200 rounded-xl shadow-2xl max-h-[80vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Clarity Credit History</h2>
                  <p className="text-xs text-gray-500">
                    Recent transactions for your Clarity credits.
                  </p>
                </div>
                <button
                  onClick={() => setShowCreditHistory(false)}
                  className="p-1 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <ScrollArea className="h-[60vh] pr-2">
                  <div className="p-4 space-y-2">
                    {creditHistoryLoading && (
                      <p className="text-xs text-gray-500">Loading history…</p>
                    )}
                    {!creditHistoryLoading && creditHistoryError && (
                      <p className="text-xs text-red-500">{creditHistoryError}</p>
                    )}
                    {!creditHistoryLoading &&
                      !creditHistoryError &&
                      creditHistory &&
                      creditHistory.map((txn) => (
                        <div
                          key={txn.id}
                          className="flex items-center justify-between text-[11px] text-gray-700 bg-white border border-gray-200 rounded-md px-2 py-1"
                        >
                          <div className="flex flex-col">
                            <span className="font-medium capitalize">
                              {txn.type?.replace(/_/g, " ") || "transaction"}
                            </span>
                            <span className="text-[10px] text-gray-500 line-clamp-1">
                              {txn.description}
                            </span>
                          </div>
                          <div className="flex flex-col items-end">
                            <span
                              className={
                                txn.amount < 0 ? "text-red-600" : "text-green-600"
                              }
                            >
                              {txn.amount > 0 ? `+${txn.amount}` : txn.amount}
                            </span>
                            <span className="text-[10px] text-gray-400">
                              {txn.createdAt
                                ? new Date(txn.createdAt).toLocaleDateString()
                                : ""}
                            </span>
                          </div>
                        </div>
                      ))}
                    {!creditHistoryLoading &&
                      !creditHistoryError &&
                      creditHistory &&
                      creditHistory.length === 0 && (
                        <p className="text-xs text-gray-500">
                          No credit history available yet.
                        </p>
                      )}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </div>,
          document.body
        )}
    </PageWrapper>
  );
}
