import React, { useState, useEffect, useRef, useMemo } from "react";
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
  MicOff,
  Copy,
  Check,
  Share2,
  Download,
  RotateCcw,
  Volume2,
  VolumeX,
  FileText,
  FileJson,
  Type,
  Paperclip,
  X,
  File,
  Image as ImageIcon,
  Pencil
} from "lucide-react";
import { jsPDF } from "jspdf";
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
import SiriOrb from "../components/ui/siri-orb";
import VoiceChatButton from "../components/ui/VoiceChatButton";
import PlusButton from "../components/ui/PlusButton";
import PageWrapper from "../components/layout/PageWrapper";
import ConfirmationPrompt from "../components/chat/ConfirmationPrompt";
import ExhaustedChatOverlay from "../components/chat/ExhaustedChatOverlay";
import {
  getTransactionAmountAbs,
  isCreditTransaction,
  isDebitTransaction
} from "../utils/transactionClassification";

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
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeDownloadMenu, setActiveDownloadMenu] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [user, setUser] = useState(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingText, setEditingText] = useState("");

  // Memoize sorted conversations for performance
  const sortedConversations = useMemo(() => {
    return [...conversations].sort((a, b) => {
      const dateA = new Date(a.updatedAt || a.createdAt || 0);
      const dateB = new Date(b.updatedAt || b.createdAt || 0);
      return dateB - dateA; // Most recent first
    });
  }, [conversations]);

  // Write tools confirmation state
  const [pendingOperation, setPendingOperation] = useState(null);
  const [isExecutingOperation, setIsExecutingOperation] = useState(false);

  // Conversation exhausted state
  const [isConversationExhausted, setIsConversationExhausted] = useState(false);

  // Landing/Intro Mode state
  const [showLanding, setShowLanding] = useState(true);

  // Track when new chat was just created to prevent auto-selection of old conversations
  const newChatCreatedRef = useRef(false);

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

  const speakText = (text, isManual = false) => {
    console.log('speakText called with:', { text: text.substring(0, 50) + '...', ttsEnabled, isManual, speechSynthesis: 'speechSynthesis' in window });
    if (!ttsEnabled && !isManual) {
      console.log('Speech synthesis disabled by user and not a manual request');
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
          handleSendMessage(transcript, true);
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

  const handleCopy = (text, index) => {
    if (!text) return;

    const copyToClipboard = (str) => {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(str);
      } else {
        // Fallback for non-secure contexts (HTTP)
        const textArea = document.createElement("textarea");
        textArea.value = str;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        return new Promise((res, rej) => {
          document.execCommand('copy') ? res() : rej();
          textArea.remove();
        });
      }
    };

    copyToClipboard(text).then(() => {
      setCopiedIndex(index);
      toast.success('Query copied to clipboard');
      setTimeout(() => setCopiedIndex(null), 2000);
    }).catch(err => {
      console.error('Failed to copy text: ', err);
      toast.error('Failed to copy query');
    });
  };

  const downloadAs = (content, format, filename = "ankfin-insight") => {
    if (!content) return;

    if (format === 'md') {
      const blob = new Blob([content], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.md`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Downloaded as Markdown');
    } else if (format === 'doc') {
      const blob = new Blob([content], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.doc`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Downloaded as Word doc');
    } else if (format === 'pdf') {
      try {
        const doc = new jsPDF();
        // Add branding
        doc.setFontSize(10);
        doc.setTextColor(150);
        doc.text('AnkFin AI Financial Insight', 15, 12);

        doc.setFontSize(12);
        doc.setTextColor(0);
        const splitText = doc.splitTextToSize(content, 180);
        doc.text(splitText, 15, 25);
        doc.save(`${filename}.pdf`);
        toast.success('Downloaded as PDF');
      } catch (err) {
        console.error('PDF Generation Error:', err);
        toast.error('Failed to generate PDF');
      }
    }
  };

  const handleRegenerate = (index) => {
    // Find the last user message before this AI response
    const previousMessages = [...messages].slice(0, index);
    const lastUserMessage = previousMessages.reverse().find(m => m.sender === 'user');
    if (lastUserMessage) {
      console.log('🔄 Regenerating response for:', lastUserMessage.message);
      handleSendMessage(lastUserMessage.message);
    } else {
      toast.error('Could not find original query to regenerate');
    }
  };

  const handleShare = (text) => {
    if (navigator.share) {
      navigator.share({
        title: 'Financial Insight from AnkFin',
        text: text.substring(0, 100) + '...',
        url: window.location.href,
      }).catch(err => {
        if (err.name !== 'AbortError') {
          console.error('Share failed:', err);
        }
      });
    } else {
      // Fallback: Copy share link
      navigator.clipboard.writeText(window.location.href).then(() => {
        toast.success('Share link copied to clipboard');
      }).catch(() => {
        toast.error('Failed to copy share link');
      });
    }
  };

  const handleStartEdit = (index, text) => {
    setEditingIndex(index);
    setEditingText(text);
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditingText("");
  };

  const handleSaveEdit = async (index) => {
    if (!editingText.trim()) {
      toast.error("Message cannot be empty");
      return;
    }

    const newText = editingText.trim();

    // Branching logic: Remove all messages after this one
    const truncatedMessages = messages.slice(0, index);
    setMessages(truncatedMessages);

    // Clear editing state
    setEditingIndex(null);
    setEditingText("");

    // Send the new message
    console.log('📝 Editing message at index', index, '- sending new query:', newText);
    handleSendMessage(newText);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    // Limit to 5 files
    if (attachments.length + files.length > 5) {
      toast.error('Maximum 5 files allowed');
      return;
    }

    const newAttachments = files.map(file => {
      const isImage = file.type.startsWith('image/');
      return {
        file,
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        size: (file.size / 1024).toFixed(1) + ' KB',
        type: file.type,
        previewUrl: isImage ? URL.createObjectURL(file) : null
      };
    });

    setAttachments(prev => [...prev, ...newAttachments]);
    // Reset file input so same file can be chosen again if removed
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.success(`${files.length} file(s) attached`);
  };

  const removeAttachment = (id) => {
    setAttachments(prev => {
      const filtered = prev.filter(a => a.id !== id);
      const removed = prev.find(a => a.id === id);
      if (removed?.previewUrl) {
        URL.revokeObjectURL(removed.previewUrl);
      }
      return filtered;
    });
  };

  // Function to start a new chat
  const handleNewChat = async () => {
    console.log('🆕 User clicked New Chat button - creating new conversation');

    // CRITICAL: Mark that new chat was just created - prevents loadData from auto-selecting old conversations
    newChatCreatedRef.current = true;

    // Reset exhausted state
    setIsConversationExhausted(false);

    // CRITICAL: Clear current conversation state FIRST to prevent reusing old IDs
    const oldConversation = selectedConversation;
    setCurrentChatId(null);
    setSelectedConversation(null);

    // Save current conversation if it has messages
    if (oldConversation && messages.length > 0) {
      const currentConvo = {
        ...oldConversation,
        messages: [...messages],
        messageCount: messages.length,
        lastMessage: messages[messages.length - 1],
        updatedAt: new Date().toISOString()
      };

      setConversations(prev => {
        const idx = prev.findIndex(c => c.id === oldConversation.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = currentConvo;
          return updated;
        }
        return prev;
      });

      console.log('💾 Saved current conversation:', oldConversation.id);
    }

    // Clear current chat state
    setMessages([]);
    setInputMessage("");

    // Create a NEW conversation explicitly
    try {
      const newConvoRes = await ChatService.createConversation({
        title: `New Chat - ${new Date().toLocaleDateString()}`,
        messages: [],
        messageCount: 0
      });

      if (newConvoRes?.data?.id) {
        const newConvo = {
          id: newConvoRes.data.id,
          title: newConvoRes.data.title || `New Chat - ${new Date().toLocaleDateString()}`,
          messages: [],
          messageCount: 0,
          createdAt: newConvoRes.data.createdAt || new Date().toISOString(),
          updatedAt: newConvoRes.data.updatedAt || new Date().toISOString()
        };

        setCurrentChatId(newConvo.id);
        setSelectedConversation(newConvo);
        setConversations(prev => [newConvo, ...prev]);

        console.log('✅ New conversation created:', newConvo.id);
      } else {
        // Create a temporary conversation locally - backend will assign real ID on first message
        console.log('⚠️ Backend response incomplete - creating temporary conversation');
        const tempConvo = {
          id: `temp-${Date.now()}`, // Temporary ID
          title: `New Chat - ${new Date().toLocaleDateString()}`,
          messages: [],
          messageCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isTemporary: true
        };
        setCurrentChatId(tempConvo.id);
        setSelectedConversation(tempConvo);
        setConversations(prev => [tempConvo, ...prev]);
        console.log('✅ Temporary conversation created:', tempConvo.id);
      }
    } catch (err) {
      console.error('❌ Failed to create conversation:', err);
      // Create a temporary conversation locally - backend will assign real ID on first message
      console.log('⚠️ Backend error - creating temporary conversation');
      const tempConvo = {
        id: `temp-${Date.now()}`, // Temporary ID
        title: `New Chat - ${new Date().toLocaleDateString()}`,
        messages: [],
        messageCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isTemporary: true
      };
      setCurrentChatId(tempConvo.id);
      setSelectedConversation(tempConvo);
      setConversations(prev => [tempConvo, ...prev]);
      console.log('✅ Temporary conversation created after error:', tempConvo.id);
    }

    // NOTE: Removed conversations refresh here - it was causing race conditions
    // that would overwrite the newly selected temp conversation with the old one.
    // The conversations list will be refreshed naturally on next page load or
    // after sending a message successfully.
    console.log('✅ New chat ready - temp conversation is now selected');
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

  // Helper to derive user's initial for avatar fallback
  const getUserInitial = () => {
    const name =
      userProfile?.fullName ||
      userProfile?.firstName ||
      authUser?.fullName ||
      authUser?.firstName ||
      authUser?.email ||
      "";
    const trimmed = String(name).trim();
    if (!trimmed) return "U";
    return trimmed.charAt(0).toUpperCase();
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadData = async () => {
    try {
      console.log("🔄 Loading ALL chat conversations...");

      // Load ALL conversations (both active and inactive) to show all history
      // Load a subset of conversations initially for speed (pagination ready)
      const res = await ChatService.getConversations({ limit: 25 }); // Reduced from 100 for performance
      console.log("📥 Raw response from getConversations:", res);
      console.log("📥 Response data:", res?.data);
      console.log("📥 Conversations array:", res?.data?.conversations);
      console.log("📥 Number of conversations:", res?.data?.conversations?.length);

      // Handle multiple possible response formats
      let conversationsList = [];

      if (res?.data?.conversations && Array.isArray(res.data.conversations)) {
        conversationsList = res.data.conversations;
      } else if (res?.data?.data && Array.isArray(res.data.data)) {
        conversationsList = res.data.data;
      } else if (Array.isArray(res?.data)) {
        conversationsList = res.data;
      } else if (res?.conversations && Array.isArray(res.conversations)) {
        conversationsList = res.conversations;
      }

      console.log("📋 Extracted conversations list:", conversationsList);
      console.log("📋 Number of conversations extracted:", conversationsList.length);

      if (conversationsList.length > 0) {
        // Group conversations by title and date (same day)
        // If messages are within 1 hour of the first message, group them together
        const conversationGroups = new Map();

        conversationsList.forEach(conv => {
          const title = conv.title || 'Untitled Chat';
          const date = new Date(conv.updatedAt || conv.createdAt || Date.now());
          const dateKey = date.toLocaleDateString(); // Same day
          const groupKey = `${title}|${dateKey}`;

          if (!conversationGroups.has(groupKey)) {
            // First conversation in this group
            const initialMessages = conv.messages || [];
            conversationGroups.set(groupKey, {
              id: conv.id, // Use first conversation ID as group ID
              title: title,
              dateKey: dateKey,
              createdAt: date,
              updatedAt: date,
              conversationIds: [conv.id], // Track all conversation IDs in this group
              messages: initialMessages,
              messageCount: conv.messageCount || initialMessages.length, // Use messageCount from conversation or messages length
              lastMessage: conv.lastMessage,
              firstMessageTime: date // Track first message time for 1-hour window
            });
            const initialCount = conv.messageCount || initialMessages.length;
            console.log(`📝 Created new group "${title}" with ${initialCount} messages`);
          } else {
            // Add to existing group if within 1 hour
            const group = conversationGroups.get(groupKey);
            const groupFirstTime = new Date(group.firstMessageTime);
            const currentTime = new Date(conv.createdAt || conv.updatedAt || Date.now());
            const hoursDiff = Math.abs(currentTime - groupFirstTime) / (1000 * 60 * 60);

            if (hoursDiff <= 1) {
              // Within 1 hour - add to group
              group.conversationIds.push(conv.id);

              // Get messages from this conversation (may need to fetch if not embedded)
              let newMessages = conv.messages || [];

              // If no embedded messages, try to get message count from conversation metadata
              if (newMessages.length === 0 && conv.messageCount) {
                // Use messageCount as fallback, but we'll fetch actual messages later if needed
                console.log(`⚠️ No embedded messages for ${conv.id}, but messageCount is ${conv.messageCount}`);
              }

              // Merge messages and deduplicate
              const allMessages = [...group.messages, ...newMessages];
              const uniqueMessages = allMessages.filter((msg, index, self) =>
                index === self.findIndex(m =>
                  m.id === msg.id ||
                  (m.message === msg.message &&
                    m.sender === msg.sender &&
                    Math.abs(new Date(m.createdAt || 0) - new Date(msg.createdAt || 0)) < 1000)
                )
              );

              // Sort by date
              uniqueMessages.sort((a, b) => {
                const dateA = new Date(a.createdAt || a.created_at || 0);
                const dateB = new Date(b.createdAt || b.created_at || 0);
                return dateA - dateB;
              });

              group.messages = uniqueMessages;
              // Calculate total: use actual messages length, or sum of messageCounts if messages not available
              if (uniqueMessages.length > 0) {
                group.messageCount = uniqueMessages.length;
              } else {
                // Sum messageCounts from all conversations in group
                const totalCount = (group.messageCount || 0) + (conv.messageCount || 0);
                group.messageCount = totalCount;
              }
              group.lastMessage = uniqueMessages[uniqueMessages.length - 1] || group.lastMessage || conv.lastMessage;

              // Update updatedAt to most recent
              if (currentTime > new Date(group.updatedAt)) {
                group.updatedAt = currentTime;
              }

              console.log(`✅ Grouped conversation ${conv.id} into "${title}" (${hoursDiff.toFixed(2)}h difference) - Total: ${group.messageCount} messages`);
            } else {
              // More than 1 hour - create separate group with time suffix
              const timeSuffix = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
              const newGroupKey = `${title}|${dateKey}|${timeSuffix}`;
              conversationGroups.set(newGroupKey, {
                id: conv.id,
                title: `${title} (${timeSuffix})`,
                dateKey: dateKey,
                createdAt: currentTime,
                updatedAt: currentTime,
                conversationIds: [conv.id],
                messages: conv.messages || [],
                messageCount: (conv.messages || []).length,
                lastMessage: conv.lastMessage,
                firstMessageTime: currentTime
              });
            }
          }
        });

        // Convert groups to array and sort by updatedAt (most recent first)
        const groupedConversations = Array.from(conversationGroups.values()).sort((a, b) => {
          const dateA = new Date(a.updatedAt || a.createdAt || 0);
          const dateB = new Date(b.updatedAt || b.createdAt || 0);
          return dateB - dateA;
        });

        // CRITICAL: Calculate accurate messageCount for each group BEFORE displaying
        // Sum messageCounts from all conversations in each group
        for (const group of groupedConversations) {
          if (group.conversationIds && group.conversationIds.length > 0) {
            let totalCount = 0;
            for (const convId of group.conversationIds) {
              const conv = conversationsList.find(c => c.id === convId);
              if (conv) {
                // Use messageCount if available, otherwise use messages array length
                const convCount = conv.messageCount || (conv.messages?.length || 0);
                totalCount += convCount;
              }
            }
            // Use the calculated total, or messages array length if messages are available
            if (group.messages && group.messages.length > 0) {
              group.messageCount = group.messages.length;
            } else {
              group.messageCount = totalCount;
            }
            console.log(`📊 Calculated message count for "${group.title}": ${group.messageCount} messages (from ${group.conversationIds.length} conversations)`);
          }
        }

        console.log("✅ Grouped conversations:", groupedConversations.length, "from", conversationsList.length, "raw");
        console.log("📋 Grouped conversation details:", groupedConversations.map(c => ({
          title: c.title,
          conversationIds: c.conversationIds.length,
          messageCount: c.messageCount,
          hasMessages: !!(c.messages && c.messages.length > 0)
        })));
        setConversations(groupedConversations);

        // CRITICAL: Only auto-select first conversation if:
        // 1. No new chat was just created (user didn't click + button)
        // 2. No conversation is currently selected
        if (newChatCreatedRef.current) {
          console.log('⚠️ New chat was just created - NOT auto-selecting old conversation');
          // Reset the flag after respecting it
          newChatCreatedRef.current = false;
          // Keep selectedConversation as null - user wants a fresh chat
          return;
        }

        // Select the first (most recent) grouped conversation by default
        const firstConversation = groupedConversations[0];
        setSelectedConversation(firstConversation);
        setCurrentChatId(firstConversation.id);

        // Load all messages from all conversation IDs in the group
        let allGroupMessages = [...(firstConversation.messages || [])];

        if (firstConversation.conversationIds && firstConversation.conversationIds.length > 1) {
          // Fetch messages from all conversation IDs in the group
          console.log(`🔄 Loading messages from ${firstConversation.conversationIds.length} conversations in group`);

          // Parallelize fetching messages from all conversation IDs in the group
          const threadPromises = firstConversation.conversationIds
            .filter(id => id !== firstConversation.id)
            .map(convId => ChatService.getConversation(convId, { includeMetadata: true })
              .then(thread => thread?.data?.messages || thread?.data?.conversation?.messages || [])
              .catch(e => {
                console.warn(`⚠️ Could not fetch messages for conversation ${convId}`);
                return [];
              })
            );

          const results = await Promise.all(threadPromises);
          results.forEach(threadMessages => {
            allGroupMessages = [...allGroupMessages, ...threadMessages];
          });

          // Deduplicate and sort
          const uniqueMessages = allGroupMessages.filter((msg, index, self) =>
            index === self.findIndex(m =>
              m.id === msg.id ||
              (m.message === msg.message &&
                m.sender === msg.sender &&
                Math.abs(new Date(m.createdAt || 0) - new Date(msg.createdAt || 0)) < 1000)
            )
          );

          uniqueMessages.sort((a, b) => {
            const dateA = new Date(a.createdAt || a.created_at || 0);
            const dateB = new Date(b.createdAt || b.created_at || 0);
            return dateA - dateB;
          });

          allGroupMessages = uniqueMessages;
        } else {
          // Single conversation - use embedded messages or fetch
          if (allGroupMessages.length === 0) {
            try {
              const thread = await ChatService.getConversation(firstConversation.id, { includeMetadata: true });
              allGroupMessages = thread?.data?.messages || thread?.data?.conversation?.messages || [];
            } catch (e) {
              console.warn('⚠️ Could not fetch messages');
            }
          }
        }

        // Sort all messages by date
        const sortedMessages = Array.isArray(allGroupMessages) ? allGroupMessages.sort((a, b) => {
          const dateA = new Date(a.createdAt || a.created_at || 0);
          const dateB = new Date(b.createdAt || b.created_at || 0);
          return dateA - dateB;
        }) : [];

        setMessages(sortedMessages);
        console.log(`✅ Loaded ${sortedMessages.length} messages from grouped conversation`);
      } else {
        console.warn("⚠️ No conversations found in response");
        // No conversations found, start with empty arrays
        setConversations([]);
        setMessages([]);
        setSelectedConversation(null);
        setCurrentChatId(null);
      }
    } catch (error) {
      console.error("❌ Error loading chat data:", error);
      console.error("❌ Error details:", error.response?.data || error.message);
      // Set empty arrays on error
      setConversations([]);
      setMessages([]);
      setSelectedConversation(null);
    }
  };

  const handleConversationSelect = async (conversation) => {
    console.log('🔄 Selecting grouped conversation:', conversation.id);
    console.log('📊 Group details:', {
      id: conversation.id,
      title: conversation.title,
      conversationIds: conversation.conversationIds?.length || 1,
      messageCount: conversation.messageCount,
      hasEmbeddedMessages: !!conversation.messages,
      embeddedMessageCount: conversation.messages?.length || 0
    });

    // CRITICAL: Set the conversationId BEFORE clearing messages to ensure continuity
    setCurrentChatId(conversation.id);
    setSelectedConversation(conversation);

    // Clear current messages immediately for better UX
    setMessages([]);

    // Check if this is a voice session conversation
    if (conversation.type === 'voice' && conversation.sessionId) {
      console.log('🎤 Voice session conversation selected:', conversation.sessionId);
      setSelectedVoiceSessionId(conversation.sessionId);
      setIsVoiceAgentOpen(true);
      return;
    }

    setIsLoading(true);
    try {
      // If this is a grouped conversation, load messages from ALL conversation IDs
      let allMessages = [...(conversation.messages || [])];

      if (conversation.conversationIds && conversation.conversationIds.length > 1) {
        console.log(`🔄 Loading messages from ${conversation.conversationIds.length} conversations in group`);

        // Load messages from all conversation IDs in the group
        // Parallelize fetching messages from all conversation IDs in the group
        const threadPromises = conversation.conversationIds.map(async (convId) => {
          try {
            const alt = await ChatService.getConversationById(convId, {
              includeMessages: true,
              messageLimit: 1000
            });
            const threadMessages = alt?.data?.messages || alt?.data?.conversation?.messages || alt?.data?.data?.messages || [];
            console.log(`✅ Loaded ${threadMessages.length} messages from conversation ${convId}`);
            return threadMessages;
          } catch (e1) {
            try {
              const thread = await ChatService.getConversation(convId, { includeMetadata: true });
              const threadMessages = thread?.data?.messages || thread?.data?.conversation?.messages || [];
              console.log(`✅ Loaded ${threadMessages.length} messages from conversation ${convId} (alt method)`);
              return threadMessages;
            } catch (e2) {
              console.warn(`⚠️ Could not load messages for conversation ${convId}`);
              return [];
            }
          }
        });

        const results = await Promise.all(threadPromises);
        results.forEach(threadMessages => {
          allMessages = [...allMessages, ...threadMessages];
        });
      } else {
        // Single conversation - try to load messages
        try {
          const alt = await ChatService.getConversationById(conversation.id, {
            includeMessages: true,
            messageLimit: 1000
          });
          allMessages = alt?.data?.messages || alt?.data?.conversation?.messages || alt?.data?.data?.messages || conversation.messages || [];
        } catch (e1) {
          try {
            const thread = await ChatService.getConversation(conversation.id, { includeMetadata: true });
            allMessages = thread?.data?.messages || thread?.data?.conversation?.messages || conversation.messages || [];
          } catch (e2) {
            allMessages = conversation.messages || [];
          }
        }
      }

      // Deduplicate messages
      const uniqueMessages = allMessages.filter((msg, index, self) =>
        index === self.findIndex(m =>
          m.id === msg.id ||
          (m.message === msg.message &&
            m.sender === msg.sender &&
            Math.abs(new Date(m.createdAt || 0) - new Date(msg.createdAt || 0)) < 1000)
        )
      );

      let threadMessages = uniqueMessages;

      // Ensure messages are sorted by creation date
      if (Array.isArray(threadMessages) && threadMessages.length > 0) {
        threadMessages = threadMessages.sort((a, b) => {
          const dateA = new Date(a.createdAt || a.created_at || 0);
          const dateB = new Date(b.createdAt || b.created_at || 0);
          return dateA - dateB;
        });
      }

      // Set messages - this will trigger the UI to display them
      const finalMessages = Array.isArray(threadMessages) && threadMessages.length > 0 ? threadMessages : [];
      setMessages(finalMessages);

      // Update conversation in list with loaded messages
      setConversations(prev => {
        const existingIndex = prev.findIndex(c => c.id === conversation.id);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            messages: finalMessages,
            messageCount: finalMessages.length,
            lastMessage: finalMessages[finalMessages.length - 1]
          };
          return updated;
        }
        return prev;
      });

      console.log('✅ Conversation loaded with', finalMessages.length, 'messages');

      // Wait a bit for React to render, then scroll to bottom
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 200);

    } catch (err) {
      console.error('❌ Failed to load conversation thread:', err);
      // Fallback to embedded messages if available
      const fallbackMessages = conversation?.messages || [];
      const finalFallback = Array.isArray(fallbackMessages) ? fallbackMessages : [];
      setMessages(finalFallback);

      // Scroll even on error if we have fallback messages
      if (finalFallback.length > 0) {
        setTimeout(() => {
          if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
          }
        }, 200);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (overrideText = null, isVoiceInput = false) => {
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
    // Use the explicit flag if provided, otherwise default to text
    const inputMethod = isVoiceInput ? 'voice' : 'text';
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
    // Clear input
    setInputMessage("");
    // Clear attachments for now since backend won't process them
    if (attachments.length > 0) {
      toast.info('File analysis is in preview (UI only)');
      setAttachments([]);
    }
    setLastInputMethod('text');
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
          dueDate: b.dueDate || b.nextDueDate,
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
        .filter(t => new Date(t.date || t.createdAt) >= startOfWeek)
        .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
        .slice(0, 15)
        .map(t => ({ id: t.id, amount: Number(t.amount || 0), category: t.category || t.subcategory || 'Other', date: t.date || t.createdAt, name: t.merchant || t.name || t.description || 'Transaction' }));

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
        name: acc.accountName || acc.name || 'Account',
        institution: acc.institutionName || acc.institution || 'Bank',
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
          weeklySpent: recentTx.filter(isDebitTransaction).reduce((s, t) => s + getTransactionAmountAbs(t), 0),
          weeklyIncome: recentTx.filter(isCreditTransaction).reduce((s, t) => s + getTransactionAmountAbs(t), 0),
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
      // Check if we need to create a new conversation after 10 message exchanges
      // 10 exchanges = 20 messages total (10 user + 10 AI)
      const currentMessageCount = messages.length;
      const MAX_MESSAGES = 20;
      const shouldCreateNewConversation = currentMessageCount >= MAX_MESSAGES;

      // CRITICAL: Always use existing conversation unless user explicitly started a new chat
      // Priority: selectedConversation > currentChatId > DON'T auto-select old conversations
      let conversationIdToUse = selectedConversation?.id || currentChatId;

      // Do NOT automatically select the most recent conversation - this causes exhausted conversations to be reused!
      // If no conversation is selected, it means user is starting fresh or clicked + button
      // Let the backend create a new conversation ID on first message
      if (!conversationIdToUse) {
        console.log('⚠️ No conversation selected - backend will create new ID on first message');
      }

      console.log('🔍 Conversation check:', {
        currentMessages: currentMessageCount,
        maxMessages: MAX_MESSAGES,
        shouldCreateNew: shouldCreateNewConversation,
        currentConvoId: conversationIdToUse,
        hasSelectedConvo: !!selectedConversation,
        hasCurrentChatId: !!currentChatId,
        conversationsCount: conversations.length
      });

      // If we've reached 10 exchanges (20 messages), create a new conversation
      if (shouldCreateNewConversation && conversationIdToUse) {
        console.log('🔄 REACHED 10 EXCHANGES - Creating new conversation...');
        console.log('📊 Current conversation has:', currentMessageCount, 'messages');

        // Save current conversation before creating new one
        if (selectedConversation && messages.length > 0) {
          const savedConvo = {
            ...selectedConversation,
            messages: [...messages],
            messageCount: messages.length,
            lastMessage: messages[messages.length - 1],
            updatedAt: new Date().toISOString(),
            isComplete: true
          };

          setConversations(prev => {
            const existingIndex = prev.findIndex(c => c.id === selectedConversation.id);
            if (existingIndex >= 0) {
              const updated = [...prev];
              updated[existingIndex] = savedConvo;
              return updated;
            } else {
              return [savedConvo, ...prev];
            }
          });

          console.log('💾 Saved completed conversation:', selectedConversation.id, 'with', messages.length, 'messages');
        }

        // Create new conversation with NEW ID
        try {
          const newConvoRes = await ChatService.createConversation({
            title: `Chat - ${new Date().toLocaleDateString()}`,
            messages: [],
            messageCount: 0
          });

          if (newConvoRes?.data?.id) {
            conversationIdToUse = newConvoRes.data.id;
            const newConvo = {
              id: conversationIdToUse,
              title: newConvoRes.data.title || `Chat - ${new Date().toLocaleDateString()}`,
              messages: [],
              messageCount: 0,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };

            setCurrentChatId(conversationIdToUse);
            setSelectedConversation(newConvo);
            setMessages([]);
            setConversations(prev => [newConvo, ...prev]);

            console.log('✅ NEW CONVERSATION CREATED:', conversationIdToUse);
          } else {
            // Backend will create on first message
            console.log('⚠️ Backend will create conversation ID on first message');
            conversationIdToUse = null;
            setCurrentChatId(null);
            setSelectedConversation(null);
            setMessages([]);
          }
        } catch (err) {
          console.error('❌ Failed to create new conversation:', err);
          // Backend will create on first message
          console.log('⚠️ Backend will create conversation ID on first message');
          conversationIdToUse = null;
          setCurrentChatId(null);
          setSelectedConversation(null);
          setMessages([]);
        }
      } else if (!conversationIdToUse) {
        // No conversation yet - let backend create one on first message
        console.log('⚠️ No conversation found - backend will create one');
      } else {
        console.log('✅ REUSING existing conversationId:', conversationIdToUse, 'Messages:', currentMessageCount, '/ 20');
      }

      console.log('📤 Sending message with conversationId:', conversationIdToUse);
      console.log('📤 Current state:', {
        selectedConversationId: selectedConversation?.id,
        currentChatId,
        conversationIdToUse,
        messageCount: messages.length,
        shouldCreateNew: shouldCreateNewConversation
      });

      const response = await ChatService.sendMessage({
        message: currentMessage,
        sender: 'user',
        messageType: 'text',
        isSensitive: false,
        ...(conversationIdToUse ? { conversationId: conversationIdToUse } : {}),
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

      // ALWAYS use the backend-provided conversation id when present.
      // This ensures we use real UUIDs from the database, not fake local IDs.
      const responseConversationId = response?.data?.conversationId;
      const canonicalConversationId = responseConversationId || conversationIdToUse || '';

      if (responseConversationId && conversationIdToUse && responseConversationId !== conversationIdToUse) {
        console.log('✅ Backend returned conversationId; using it for continuity:', responseConversationId);
        // Update local state to use backend's ID
        setCurrentChatId(responseConversationId);

        // If we had a temporary conversation, replace it with the real one
        if (conversationIdToUse.startsWith('temp-')) {
          console.log('🔄 Replacing temporary conversation with backend ID:', conversationIdToUse, '->', responseConversationId);
          setConversations(prev => prev.filter(c => c.id !== conversationIdToUse));
          setSelectedConversation(prev => prev?.id === conversationIdToUse ? { ...prev, id: responseConversationId, isTemporary: false } : prev);
        }
      } else if (responseConversationId && !conversationIdToUse) {
        console.log('✅ Backend created new conversationId:', responseConversationId);
        setCurrentChatId(responseConversationId);
      }

      // Use the response data directly (already transformed by service)
      const aiMessage = {
        id: response.data.id || Date.now().toString(),
        userId: response.data.userId || '',
        conversationId: canonicalConversationId,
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

      // Check if this response contains a pending operation that requires confirmation
      if (aiMessage.metadata?.pendingOperation) {
        console.log('📋 Pending operation detected:', aiMessage.metadata.pendingOperation);
        setPendingOperation(aiMessage.metadata.pendingOperation);
      }

      // CRITICAL: Ensure both user and AI messages have the SAME conversationId
      userMessage.conversationId = canonicalConversationId;
      aiMessage.conversationId = canonicalConversationId;

      // Add AI message to local state
      setMessages(prev => [...prev, aiMessage]);

      // Use the canonical conversation id (backend when available)
      const finalConversationId = canonicalConversationId;

      // Get current messages from state (includes the AI message we just added)
      const currentMessages = [...messages, userMessage, aiMessage];

      console.log('📥 Response conversationId:', response.data.conversationId);
      console.log('📥 ConversationId we sent:', conversationIdToUse);
      console.log('📥 Final conversationId:', finalConversationId);
      console.log('📥 Total messages in this conversation:', currentMessages.length);
      console.log('📥 Will create new conversation after:', 20 - currentMessages.length, 'more messages');
      console.log('📋 All messages have conversationId:', currentMessages.every(m => m.conversationId === finalConversationId));

      if (finalConversationId) {
        // Update conversation with ALL messages - SAME ID for all messages in this window
        const updatedConvo = {
          id: finalConversationId,
          title: selectedConversation?.title || deriveTitleFromMessages([userMessage]),
          messages: currentMessages, // ALL messages with same conversationId
          messageCount: currentMessages.length,
          lastMessage: aiMessage,
          createdAt: selectedConversation?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isComplete: currentMessages.length >= 20 // Mark complete after 10 exchanges
        };

        // CRITICAL: Persist the same conversationId for next message
        setSelectedConversation(updatedConvo);
        setCurrentChatId(finalConversationId);

        console.log('✅ UPDATED CONVERSATION:', finalConversationId);
        console.log('   - Total messages:', currentMessages.length, '/ 20');
        console.log('   - Messages until new conversation:', 20 - currentMessages.length);
        console.log('   - Is complete:', currentMessages.length >= 20);
        console.log('   - All messages saved together:', currentMessages.length);

        // CRITICAL: ONLY update existing conversation in the list, DON'T add duplicates
        // The conversation should already exist in the list from when it was created
        setConversations(prev => {
          // Robustly find existing group by main ID or any of its sub-IDs
          const existingIndex = prev.findIndex(c =>
            c.id === finalConversationId ||
            (Array.isArray(c.conversationIds) && c.conversationIds.includes(finalConversationId))
          );

          if (existingIndex >= 0) {
            // Remove from current position and move to top
            const updatedList = [...prev];
            const updatedGroup = {
              ...updatedList[existingIndex],
              ...updatedConvo,
              messages: currentMessages // Ensure ALL messages are included
            };
            updatedList.splice(existingIndex, 1);
            console.log('   ✅ Moving existing conversation group to top:', finalConversationId);
            return [updatedGroup, ...updatedList];
          } else {
            // First message in a new conversation, or not in list yet
            console.log('   📝 First message - adding conversation to top of list');
            return [updatedConvo, ...prev];
          }
        });

        // Log next action
        if (currentMessages.length === 20) {
          console.log('🎉 CONVERSATION COMPLETE! Next message will start a new conversation.');
        }
      } else {
        console.error('❌ No conversationId available after message send!');
      }

      // Refresh conversations list from backend to ensure all are saved
      // Wait a bit longer to ensure backend has saved the conversation
      const refreshConversations = async () => {
        try {
          // Wait 1.5 seconds for backend to process and save
          await new Promise(resolve => setTimeout(resolve, 1500));

          console.log('🔄 Refreshing conversations list from backend...');
          const res = await ChatService.getConversations({ limit: 100 });
          console.log('🔄 Refresh response:', res);
          console.log('🔄 Refresh response data:', res?.data);

          // Handle multiple possible response formats (same as loadData)
          let conversationsList = [];

          if (res?.data?.conversations && Array.isArray(res.data.conversations)) {
            conversationsList = res.data.conversations;
          } else if (res?.data?.data && Array.isArray(res.data.data)) {
            conversationsList = res.data.data;
          } else if (Array.isArray(res?.data)) {
            conversationsList = res.data;
          } else if (res?.conversations && Array.isArray(res.conversations)) {
            conversationsList = res.conversations;
          }

          console.log('🔄 Extracted conversations from refresh:', conversationsList.length);

          if (conversationsList.length > 0) {
            // Sort by most recent
            const sorted = [...conversationsList].sort((a, b) => {
              const dateA = new Date(a.updatedAt || a.createdAt || 0);
              const dateB = new Date(b.updatedAt || b.createdAt || 0);
              return dateB - dateA;
            });
            setConversations(sorted);
            console.log('✅ Conversations refreshed from backend:', sorted.length, 'conversations');
            console.log('📋 Conversation IDs:', sorted.map(c => c.id));
            console.log('📋 Conversation details:', sorted.map(c => ({
              id: c.id,
              title: c.title || 'Untitled',
              messageCount: c.messageCount || 0,
              updatedAt: c.updatedAt || c.createdAt
            })));
          } else {
            console.warn('⚠️ No conversations returned from backend refresh, response:', res);
          }
        } catch (err) {
          console.error('❌ Failed to refresh conversations:', err);
          console.error('❌ Error details:', err.response?.data || err.message);
        }
      };

      // Real-time update: Refresh credit balance and analytics immediately after message
      const updateCreditsInRealTime = async () => {
        try {
          // Update credit balance in real-time
          const balanceRes = await CreditsService.getBalance();
          const balancePayload = balanceRes?.data || {};
          const balanceData = balancePayload.data || balancePayload;
          if (balanceData) {
            setCreditBalance(balanceData);
          }

          // Update analytics in real-time
          const analyticsRes = await CreditsService.getAnalytics();
          const analyticsPayload = analyticsRes?.data || {};
          const analyticsData = analyticsPayload.data || analyticsPayload;
          if (analyticsData) {
            setCreditAnalytics(analyticsData);
            // Sync balance from analytics if available
            if (typeof analyticsData.balance === 'number') {
              setCreditBalance((prev) => ({
                ...(prev || {}),
                balance: analyticsData.balance,
                conversationsRemaining: analyticsData.balance,
                lifetimeEarned: analyticsData.lifetimeEarned ?? prev?.lifetimeEarned,
                lifetimeSpent: analyticsData.lifetimeSpent ?? prev?.lifetimeSpent
              }));
            }
          }

          // Update credit history to show the new transaction
          const historyRes = await CreditsService.getHistory({ page: 1, limit: 20 });
          const historyPayload = historyRes?.data || {};
          const historyData = historyPayload.data || historyPayload;
          if (Array.isArray(historyData?.transactions)) {
            setCreditHistory(historyData.transactions);
          }

          // Update conversation credits if analytics modal is open
          if (isCreditsAnalyticsOpen && selectedConversation?.id) {
            try {
              const convoRes = await CreditsService.getConversationStatus(selectedConversation.id);
              const convoPayload = convoRes?.data || {};
              const convoData = convoPayload.data || convoPayload;
              if (convoData) {
                setConversationCredits(convoData);
              }
            } catch (convoErr) {
              console.error('❌ Failed to update conversation credits in real-time:', convoErr);
            }
          }

          console.log('✅ Real-time credits updated:', { balance: balanceData, analytics: analyticsData });
        } catch (err) {
          console.error('❌ Failed to update credits in real-time:', err);
          // Don't show error toast - this is a background update
        }
      };

      // Update credits and refresh conversations immediately (don't await to avoid blocking UI)
      updateCreditsInRealTime();
      // DON'T refresh conversations - already updated locally above
      // refreshConversations(); // REMOVED - was causing duplicates in sidebar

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

      // Check if this is a CONVERSATION_EXHAUSTED error
      const errorMessage = error?.response?.data?.error || error?.message || '';
      const isExhausted = errorMessage === 'CONVERSATION_EXHAUSTED' ||
        error?.response?.status === 402;

      if (isExhausted) {
        console.log('🚫 Conversation exhausted - showing overlay');
        setIsConversationExhausted(true);

        // Add a system message to the chat
        const exhaustedMessage = {
          id: Date.now().toString(),
          userId: '',
          conversationId: '',
          message: 'This conversation has reached its limit of 10 exchanges. Please start a new chat to continue.',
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
        setMessages(prev => [...prev, exhaustedMessage]);
      } else {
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
    }

    setIsLoading(false);
  };

  // Handle confirmation of pending write operations
  const handleConfirmOperation = async (operation) => {
    if (!operation || !currentChatId) return;

    setIsExecutingOperation(true);

    try {
      // Send confirmation message with operation metadata
      const response = await ChatService.sendMessage({
        message: 'Confirmed',
        sender: 'user',
        messageType: 'text',
        conversationId: currentChatId,
        metadata: {
          confirmingOperation: operation,
          confirmed: true
        }
      });

      // Add confirmation result to messages
      const confirmationMessage = {
        id: response.data.id || Date.now().toString(),
        userId: response.data.userId || '',
        conversationId: currentChatId,
        message: response.data.message || 'Operation completed successfully.',
        sender: 'ai',
        messageType: 'text',
        metadata: response.data.metadata || null,
        aiModel: response.data.aiModel || null,
        createdAt: response.data.createdAt || new Date().toISOString()
      };

      setMessages(prev => [...prev, confirmationMessage]);

      // Clear pending operation
      setPendingOperation(null);

      // Show success toast
      toast.success('Operation completed successfully');

      // Refresh financial data if needed
      if (operation.toolName.includes('SavingsGoal') || operation.toolName.includes('Goal')) {
        // Refresh goals data
        console.log('Refreshing goals data after operation');
      }

    } catch (error) {
      console.error('Failed to confirm operation:', error);
      toast.error('Failed to complete operation. Please try again.');
    } finally {
      setIsExecutingOperation(false);
    }
  };

  // Handle cancellation of pending write operations
  const handleCancelOperation = () => {
    setPendingOperation(null);
    toast('Operation cancelled', { icon: '❌' });
  };

  const quickQuestions = [
    { text: "How can I save more money?" },
    { text: "Help me create a budget" },
    { text: "Analyze my spending patterns" },
    { text: "Financial tips for beginners" }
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
          <Card className="h-[calc(100vh-3rem)] border border-gray-300 shadow-xl bg-transparent relative overflow-hidden flex flex-col rounded-[24px]">
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            {/* Landing Mode Overlay - Full Screen */}
            {showLanding && (
              <div
                className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white/95 backdrop-blur-3xl transition-all duration-500"
                onClick={() => setShowLanding(false)}
              >
                <div
                  className="flex flex-col items-center gap-12 animate-in fade-in zoom-in duration-500"
                  onClick={(e) => e.stopPropagation()}
                >
                  <SiriOrb size="350px" />
                  <div className="flex flex-col items-center gap-6">
                    <h2 className="text-4xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent tracking-tight">
                      How can I help you?
                    </h2>
                    <Button
                      size="lg"
                      className="rounded-full px-10 py-8 h-auto text-xl font-bold shadow-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white border-0 transition-all hover:scale-105 active:scale-95 ring-4 ring-indigo-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsVoiceAgentOpen(true);
                        setShowLanding(false);
                      }}
                    >
                      <Mic className="w-6 h-6 mr-3" />
                      Start Voice Chat
                    </Button>
                    <p className="text-base text-slate-400 font-medium animate-pulse">
                      Tap anywhere else to type
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Foreground content */}
            <div className="relative z-10 flex flex-col h-full">
              <CardHeader className="bg-white border-b border-gray-200">
                <CardTitle className="flex items-center gap-3">
                  {/* Left side: AI title with sidebar collapse beside it */}
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-medium text-gray-700 tracking-tight">AI Financial Advisor</h1>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={isSidebarOpen ? 'Close conversations' : 'Open conversations'}
                      className="ml-16 mt-1 border-gray-200 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700"
                      onClick={() => setIsSidebarOpen((prev) => !prev)}
                    >
                      {isSidebarOpen ? (
                        <ChevronLeft className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </Button>
                  </div>

                  {/* Right side: error states + controls (voice, new chat, view buttons) */}
                  <div className="ml-auto flex items-center gap-4">
                    {/* Error states */}
                    <div className="hidden md:flex flex-col text-xs text-gray-500">
                      {creditLoading && <span>Loading credits…</span>}
                      {!creditLoading && creditError && (
                        <span className="text-red-500">Credits unavailable</span>
                      )}
                      {creditAnalyticsLoading && <span>Loading usage analytics…</span>}
                      {!creditAnalyticsLoading && creditAnalyticsError && (
                        <span className="text-red-500">{creditAnalyticsError}</span>
                      )}
                    </div>

                    {/* Voice/new chat row + view buttons below (unchanged) */}
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex gap-2 items-center">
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
                        />

                        {/* New Chat Plus Button */}
                        <PlusButton
                          variant="new-chat"
                          onNewChat={() => {
                            console.log('✨ Plus button clicked - starting new chat');
                            handleNewChat();
                          }}
                          size="sm"
                        />
                      </div>

                      {/* Second row: view buttons only, in one line */}
                      <div className="hidden md:flex items-center gap-2">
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
                    </div>
                  </div>
                </CardTitle>
              </CardHeader>

              <CardContent className="flex-1 flex p-0 overflow-hidden">
                {/* Conversations Sidebar */}
                {isSidebarOpen && (
                  <div className="w-80 border-r border-gray-200 bg-white flex flex-col">
                    <div className="p-4 border-b border-gray-200 bg-slate-100">
                      <h3 className="font-semibold text-gray-800">Conversations</h3>
                      <p className="text-sm text-gray-500">{conversations.length} conversations</p>
                    </div>
                    <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                      {/* Show ALL conversations including the currently selected one, sorted by most recent */}
                      {sortedConversations.map((conversation) => (
                        <div
                          key={conversation.id}
                          onClick={() => handleConversationSelect(conversation)}
                          className={`p-3 border-b border-gray-100 cursor-pointer hover:bg-gray-100 transition-colors ${selectedConversation?.id === conversation.id ? 'bg-indigo-50 border-indigo-200' : ''
                            }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-semibold text-gray-900 truncate">{(conversation.title && conversation.title.trim()) || deriveTitleFromMessages(conversation.messages || [])}</h4>
                              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                                {conversation.lastMessage?.message || 'No messages yet'}
                              </p>
                              <div className="flex items-center gap-2 mt-1.5 text-[10px] text-gray-400">
                                <span>
                                  {(() => {
                                    // Calculate actual message count from messages array or use stored count
                                    const actualCount = conversation.messages?.length || conversation.messageCount || 0;
                                    return `${actualCount} ${actualCount === 1 ? 'message' : 'messages'}`;
                                  })()}
                                </span>
                                <span>•</span>
                                <span>{new Date(conversation.updatedAt || conversation.createdAt).toLocaleDateString()}</span>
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
                <div className="flex-1 flex flex-col relative">
                  {/* Exhausted Chat Overlay - positioned within messages area */}
                  <ExhaustedChatOverlay
                    isVisible={isConversationExhausted}
                    onStartNewChat={() => {
                      console.log('🔄 Starting new chat from exhausted overlay');
                      setIsConversationExhausted(false);
                      handleNewChat();
                    }}
                  />

                  <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 p-6 space-y-6">
                    <AnimatePresence>
                      {messages.map((message, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.3 }}
                          className={`flex w-full ${message.sender === 'user' && editingIndex !== index ? 'justify-end' : 'justify-start'} transition-all duration-200 ease-in-out`}
                        >
                          <div
                            className={`group flex flex-col w-full ${message.sender === 'user' && editingIndex !== index ? 'items-end' : 'items-start'
                              } transition-all duration-200 ease-in-out`}
                          >
                            <div className="mb-1">
                              {message.sender === 'ai' ? (
                                <div className="w-8 h-8 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center">
                                  <img
                                    src="/ankfin-logo.png"
                                    alt="AnkFin"
                                    className="w-5 h-5 object-contain"
                                  />
                                </div>
                              ) : (
                                <>
                                  {userProfile?.avatar ? (
                                    <img
                                      src={userProfile.avatar}
                                      alt={userProfile.fullName || 'User avatar'}
                                      className="w-8 h-8 rounded-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-semibold">
                                      {getUserInitial()}
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                            <div
                              className={`group relative inline-block rounded-2xl transition-all duration-200 ease-in-out ${message.sender === 'user'
                                ? editingIndex === index
                                  ? 'w-full max-w-full' // Gemini Spec: Override Fit-content/70%
                                  : 'p-3 bg-indigo-600 text-white rounded-br-lg max-w-[40ch]'
                                : 'p-3 bg-slate-100 text-gray-800 rounded-bl-lg max-w-[80%]'
                                }`}
                            >
                              {message.sender === 'user' && editingIndex !== index && (
                                <div className="absolute left-0 -translate-x-full pr-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center gap-2">
                                  {/* Pencil/Edit Button */}
                                  <div className="relative flex items-center justify-center group/editbtn">
                                    <span className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 text-[10px] font-medium text-gray-500 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md border border-gray-100 shadow-sm opacity-0 group-hover/editbtn:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap scale-95 group-hover/editbtn:scale-100">
                                      Edit Query
                                    </span>
                                    <button
                                      onClick={() => handleStartEdit(index, message.message)}
                                      className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-md transition-all"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  {/* Copy Button */}
                                  <div className="relative flex items-center justify-center group/copybtn">
                                    <span className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 text-[10px] font-medium text-gray-500 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md border border-gray-100 shadow-sm opacity-0 group-hover/copybtn:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap scale-95 group-hover/copybtn:scale-100">
                                      Copy Query
                                    </span>
                                    <button
                                      onClick={() => handleCopy(message.message, index)}
                                      className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-md transition-all"
                                    >
                                      {copiedIndex === index ? (
                                        <Check className="w-3.5 h-3.5 text-green-600" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              )}
                              {message.sender === 'user' ? (
                                editingIndex === index ? (
                                  <div className="flex flex-col w-full bg-transparent p-0">
                                    <textarea
                                      autoFocus
                                      value={editingText}
                                      onChange={(e) => {
                                        setEditingText(e.target.value);
                                        // Gemini Spec: Auto-growing height
                                        e.target.style.height = 'auto';
                                        e.target.style.height = e.target.scrollHeight + 'px';
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                          e.preventDefault();
                                          handleSaveEdit(index);
                                        } else if (e.key === 'Escape') {
                                          handleCancelEdit();
                                        }
                                      }}
                                      className="bg-indigo-600 border-2 border-white/20 text-white text-base focus:ring-1 focus:ring-white/30 rounded-[24px] resize-none w-full p-4 min-h-[80px] placeholder-white/60 overflow-hidden"
                                      style={{ height: 'auto' }}
                                      placeholder="Edit your message..."
                                    />
                                    <div className="flex justify-end gap-4 mt-2 pr-2">
                                      <button
                                        onClick={handleCancelEdit}
                                        className="text-sm px-4 py-2 font-semibold text-indigo-400 hover:text-indigo-300 transition-all"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        onClick={() => handleSaveEdit(index)}
                                        className="text-sm px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-full transition-all shadow-lg active:scale-95"
                                      >
                                        Update
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="whitespace-pre-wrap text-sm">{message.message}</p>
                                )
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

                              {/* Suggested Questions */}
                              {message.sender === 'ai' && message.metadata?.suggestedQuestions && message.metadata.suggestedQuestions.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-gray-200/50">
                                  {message.metadata.suggestedQuestions.map((question, qIdx) => (
                                    <button
                                      key={qIdx}
                                      onClick={() => handleSendMessage(question)}
                                      className="text-xs bg-white border border-gray-200 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 px-3 py-1.5 rounded-full transition-all text-left shadow-sm hover:shadow-md active:scale-95"
                                    >
                                      {question}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Response Action Bar for AI messages */}
                            {message.sender === 'ai' && (
                              <div className="flex items-center gap-1 mt-1.5 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 relative">
                                {/* Download Button with Dropdown */}
                                <div className="relative">
                                  <button
                                    onClick={() => setActiveDownloadMenu(activeDownloadMenu === index ? null : index)}
                                    className={`p-1.5 rounded-md transition-all flex items-center gap-1 ${activeDownloadMenu === index
                                      ? 'bg-indigo-600 text-white'
                                      : 'text-gray-400 hover:text-indigo-600 hover:bg-white'}`}
                                    title="Download insight"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>

                                  <AnimatePresence>
                                    {activeDownloadMenu === index && (
                                      <>
                                        {/* Invisible backdrop to close on click outside */}
                                        <div
                                          className="fixed inset-0 z-40"
                                          onClick={() => setActiveDownloadMenu(null)}
                                        />
                                        <motion.div
                                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                          animate={{ opacity: 1, y: 0, scale: 1 }}
                                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                          className="absolute bottom-full mb-2 left-0 z-50 min-w-[140px] bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden py-1.5"
                                        >
                                          <button
                                            onClick={() => {
                                              downloadAs(message.message, 'pdf');
                                              setActiveDownloadMenu(null);
                                            }}
                                            className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-red-50 hover:text-red-700 flex items-center gap-2 transition-colors"
                                          >
                                            <FileText className="w-3.5 h-3.5" />
                                            Download PDF
                                          </button>
                                          <button
                                            onClick={() => {
                                              downloadAs(message.message, 'md');
                                              setActiveDownloadMenu(null);
                                            }}
                                            className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 hover:text-gray-900 flex items-center gap-2 transition-colors"
                                          >
                                            <FileJson className="w-3.5 h-3.5" />
                                            Markdown (.md)
                                          </button>
                                          <button
                                            onClick={() => {
                                              downloadAs(message.message, 'doc');
                                              setActiveDownloadMenu(null);
                                            }}
                                            className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2 transition-colors"
                                          >
                                            <Type className="w-3.5 h-3.5" />
                                            Word Doc (.doc)
                                          </button>
                                        </motion.div>
                                      </>
                                    )}
                                  </AnimatePresence>
                                </div>

                                {/* Copy Button */}
                                <button
                                  onClick={() => handleCopy(message.message, index)}
                                  className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-md transition-all"
                                  title="Copy response"
                                >
                                  {copiedIndex === index ? (
                                    <Check className="w-3.5 h-3.5 text-green-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>

                                {/* Regenerate Button */}
                                <button
                                  onClick={() => handleRegenerate(index)}
                                  className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-white rounded-md transition-all"
                                  title="Regenerate"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>

                                {/* Listen Button */}
                                <button
                                  onClick={() => {
                                    if (isSpeaking) {
                                      stopSpeaking();
                                    } else {
                                      speakText(message.message, true);
                                    }
                                  }}
                                  className={`p-1.5 rounded-md transition-all ${isSpeaking ? 'text-indigo-600 bg-white' : 'text-gray-400 hover:text-indigo-600 hover:bg-white'}`}
                                  title={isSpeaking ? 'Stop listening' : 'Listen'}
                                >
                                  {isSpeaking ? (
                                    <VolumeX className="w-3.5 h-3.5" />
                                  ) : (
                                    <Volume2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {isLoading && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex justify-start"
                      >
                        <div className="flex flex-col items-start max-w-full">
                          <div className="mb-1">
                            <div className="w-8 h-8 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center">
                              <img
                                src="/ankfin-logo.png"
                                alt="AnkFin"
                                className="w-5 h-5 object-contain"
                              />
                            </div>
                          </div>
                          <div className="mt-1 ml-1">
                            <motion.span
                              animate={{ opacity: [0.4, 1, 0.4] }}
                              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                              className="text-base font-medium text-indigo-500/80 tracking-wide"
                            >
                              Thinking...
                            </motion.span>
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
                            <span className="text-sm text-gray-700">{question.text}</span>
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Input Area */}
                  <div className="border-t bg-slate-100 p-4">
                    {/* File Attachment Previews */}
                    <AnimatePresence>
                      {attachments.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="flex flex-wrap gap-2 mb-3"
                        >
                          {attachments.map((file) => (
                            <motion.div
                              key={file.id}
                              className="group relative flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-2 pr-12 shadow-sm hover:shadow-md transition-all min-w-[200px]"
                            >
                              <div className="flex-shrink-0 w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center border border-gray-100 shadow-sm">
                                {file.previewUrl ? (
                                  <img
                                    src={file.previewUrl}
                                    alt={file.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : file.type.includes('image') ? (
                                  <ImageIcon className="w-5 h-5 text-indigo-400" />
                                ) : (
                                  <File className="w-5 h-5 text-indigo-400" />
                                )}
                              </div>
                              <div className="flex flex-col justify-center min-w-0 py-0.5">
                                <span className="text-sm font-medium text-gray-700 truncate max-w-[140px]">
                                  {file.name}
                                </span>
                                <span className="text-xs text-gray-500">{file.size}</span>
                              </div>
                              <button
                                onClick={() => removeAttachment(file.id)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 hover:bg-red-50 rounded-full text-gray-400 hover:text-red-500 transition-colors bg-gray-50/50"
                                title="Remove file"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </motion.div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="flex gap-3 items-center bg-white border border-gray-200 shadow-sm rounded-lg p-2">
                      {/* Hidden File Input */}
                      <input
                        type="file"
                        multiple
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                      />

                      {/* Attachment Button */}
                      <Button
                        size="icon"
                        variant="ghost"
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-md text-gray-500 hover:text-indigo-600 hover:bg-white"
                        title="Attach files (PDF, Image, Word)"
                      >
                        <Paperclip className="w-4 h-4" />
                      </Button>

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
                        disabled={(!inputMessage.trim() && attachments.length === 0) || isLoading}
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
            </div>
          </Card>
        </motion.div >
      </div >

      {/* Voice Agent Modal */}
      < VoiceAgent
        isOpen={isVoiceAgentOpen}
        onClose={() => {
          setIsVoiceAgentOpen(false);
          setSelectedVoiceSessionId(null);
        }
        }
        userId={authUser?.id}
        conversationId={currentChatId}
        sessionId={selectedVoiceSessionId}
      />

      {/* Credits Analytics Modal */}
      {
        isCreditsAnalyticsOpen &&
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
                        </div>

                        {/* Current conversation usage */}
                        <div className="rounded-lg border border-indigo-100 bg-indigo-50 px-5 py-4 text-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                              Current conversation usage
                            </p>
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
        )
      }

      {/* Credit Packages Modal */}
      {
        showCreditPackages &&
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
                          className={`w-full text-left px-3 py-2 rounded-md border text-xs bg-white shadow-sm flex flex-col cursor-pointer transition ${pkg.popular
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
                          {purchasingPackageId === pkg.id && (
                            <div className="mt-0.5">
                              <span className="text-[10px] text-indigo-600">Processing...</span>
                            </div>
                          )}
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
        )
      }

      {/* Credit History Modal */}
      {
        showCreditHistory &&
        createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => setShowCreditHistory(false)}
          >
            <div
              className="w-[95vw] max-w-2xl bg-white border border-gray-200 rounded-xl shadow-2xl max-h-[80vh] flex flex-col"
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
                      creditHistory.map((txn) => {
                        const txnDate = txn.createdAt ? new Date(txn.createdAt) : null;
                        const dateStr = txnDate ? txnDate.toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        }) : '';
                        const timeStr = txnDate ? txnDate.toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true
                        }) : '';
                        const conversationId = txn.conversationId || txn.conversation_id || null;
                        const balanceAfter = txn.balanceAfter || txn.balance_after || null;
                        const priceUsd = txn.priceUsd || txn.price_usd || null;

                        return (
                          <div
                            key={txn.id}
                            className="bg-white border border-gray-200 rounded-lg px-3 py-2.5 space-y-2 hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-semibold text-sm text-gray-900 capitalize">
                                    {txn.type?.replace(/_/g, " ") || "Transaction"}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-600 mb-1.5">
                                  {txn.description || 'No description available'}
                                </p>
                                <div className="flex flex-wrap items-center gap-3 text-[10px] text-gray-500">
                                  <div className="flex items-center gap-1">
                                    <span className="font-medium">Date:</span>
                                    <span>{dateStr}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <span className="font-medium">Time:</span>
                                    <span>{timeStr}</span>
                                  </div>
                                  {balanceAfter != null && (
                                    <div className="flex items-center gap-1">
                                      <span className="font-medium">Balance after:</span>
                                      <span className="text-gray-700">{balanceAfter}</span>
                                    </div>
                                  )}
                                  {priceUsd != null && (
                                    <div className="flex items-center gap-1">
                                      <span className="font-medium">Price:</span>
                                      <span className="text-gray-700">${priceUsd}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-col items-end flex-shrink-0">
                                <span
                                  className={`text-base font-bold ${txn.amount < 0 ? "text-red-600" : "text-emerald-600"
                                    }`}
                                >
                                  {txn.amount > 0 ? `+${txn.amount}` : txn.amount}
                                </span>
                                <span className="text-[10px] text-gray-400 mt-0.5">
                                  credits
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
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
        )
      }

      {/* Confirmation Prompt for Write Operations */}
      {
        pendingOperation && (
          <ConfirmationPrompt
            operation={pendingOperation}
            onConfirm={handleConfirmOperation}
            onCancel={handleCancelOperation}
            isExecuting={isExecutingOperation}
          />
        )
      }
    </PageWrapper >
  );
}
