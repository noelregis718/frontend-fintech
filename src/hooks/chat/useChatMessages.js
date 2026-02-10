import { useState, useCallback, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { ChatService } from '../../services/api/chatService';
import { buildChatContextSnapshot } from '../../utils/chat/chatContextUtils';

export const useChatMessages = ({
  authUser,
  userProfile,
  liveSummary,
  chatPlaidAccounts,
  chatPlaidTotalBalance,
  chatPlaidLoading,
  chatPlaidError,
  billsRaw,
  liveTransactions,
  liveGoals,
  allReceipts,
  localBuckets,
  selectedConversation,
  setSelectedConversation,
  currentChatId,
  setCurrentChatId,
  setConversations,
  speakText,
  ttsEnabled,
  updateCreditsInRealTime,
  deriveTitleFromMessages
}) => {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [lastInputMethod, setLastInputMethod] = useState('text');
  const [pendingOperation, setPendingOperation] = useState(null);

  const handleSendMessage = useCallback(async (overrideText = null, isVoiceInput = false) => {
    const toSend = (overrideText ?? "").trim() || "";
    if (!toSend) return;

    const inputMethod = isVoiceInput ? 'voice' : 'text';
    setLastInputMethod(inputMethod);

    const userMessage = {
      id: Date.now().toString(),
      userId: authUser?.id || '',
      conversationId: selectedConversation?.id || '',
      message: toSend,
      sender: 'user',
      messageType: 'text',
      createdAt: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const contextSnapshot = buildChatContextSnapshot({
        authUser,
        userProfile,
        liveSummary,
        chatPlaidAccounts,
        chatPlaidTotalBalance,
        billsRaw,
        liveTransactions,
        liveGoals,
        allReceipts,
        localBuckets
      });

      const currentMessageCount = messages.length;
      const MAX_MESSAGES = 20;
      const shouldCreateNewConversation = currentMessageCount >= MAX_MESSAGES;

      let conversationIdToUse = selectedConversation?.id || currentChatId;

      if (shouldCreateNewConversation && conversationIdToUse) {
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
          }
        } catch (err) {
          console.error('❌ Failed to create new conversation:', err);
          conversationIdToUse = null;
        }
      }

      const response = await ChatService.sendMessage({
        message: toSend,
        sender: 'user',
        messageType: 'text',
        ...(conversationIdToUse ? { conversationId: conversationIdToUse } : {}),
        metadata: {
          app_context: contextSnapshot,
          plaid_data: {
            accounts: contextSnapshot.plaidAccounts.accounts,
            total_balance: contextSnapshot.plaidAccounts.totalBalance,
            account_count: contextSnapshot.plaidAccounts.accountCount,
            loading: chatPlaidLoading,
            error: chatPlaidError,
            has_plaid: Array.isArray(chatPlaidAccounts) && chatPlaidAccounts.length > 0,
            raw_accounts: chatPlaidAccounts || [],
            derived: contextSnapshot.dashboard?.plaid || {}
          },
          instructions: `Reference the live financial data in app_context and plaid_data. Summary: $${contextSnapshot.plaidAccounts.totalBalance.toFixed(2)} across ${contextSnapshot.plaidAccounts.accountCount} accounts.`
        }
      });

      const responseConversationId = response?.data?.conversationId;
      const canonicalConversationId = responseConversationId || conversationIdToUse || '';

      if (responseConversationId && conversationIdToUse && responseConversationId !== conversationIdToUse) {
        setCurrentChatId(responseConversationId);
        if (conversationIdToUse.startsWith('temp-')) {
          setConversations(prev => prev.filter(c => c.id !== conversationIdToUse));
          setSelectedConversation(prev => prev?.id === conversationIdToUse ? { ...prev, id: responseConversationId, isTemporary: false } : prev);
        }
      }

      const aiMessage = {
        ...response.data,
        id: response.data.id || Date.now().toString(),
        conversationId: canonicalConversationId,
        sender: 'ai',
        createdAt: response.data.createdAt || new Date().toISOString()
      };

      if (aiMessage.metadata?.pendingOperation) {
        setPendingOperation(aiMessage.metadata.pendingOperation);
      }

      userMessage.conversationId = canonicalConversationId;
      aiMessage.conversationId = canonicalConversationId;

      const finalMessages = [...messages, userMessage, aiMessage];
      setMessages(finalMessages);

      const finalConversationId = canonicalConversationId;
      if (finalConversationId) {
        const updatedConvo = {
          id: finalConversationId,
          title: selectedConversation?.title || deriveTitleFromMessages([userMessage]),
          messages: finalMessages,
          messageCount: finalMessages.length,
          lastMessage: aiMessage,
          updatedAt: new Date().toISOString(),
          isComplete: finalMessages.length >= 20
        };

        setSelectedConversation(updatedConvo);
        setCurrentChatId(finalConversationId);

        setConversations(prev => {
          const idx = prev.findIndex(c => c.id === finalConversationId || (Array.isArray(c.conversationIds) && c.conversationIds.includes(finalConversationId)));
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = { ...updated[idx], ...updatedConvo };
            return [updated.splice(idx, 1)[0], ...updated];
          }
          return [updatedConvo, ...prev];
        });
      }

      updateCreditsInRealTime();

      if (inputMethod === 'voice' && ttsEnabled) {
        setTimeout(() => speakText(aiMessage.message), 1000);
      }

    } catch (error) {
      console.error("❌ Error sending message:", error);
      const errorMessage = error?.response?.data?.error || error?.message || '';
      if (errorMessage === 'CONVERSATION_EXHAUSTED' || error?.response?.status === 402) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          message: 'This conversation has reached its limit of 20 messages. Please start a new chat.',
          sender: 'ai',
          createdAt: new Date().toISOString()
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          message: 'I apologize, but I\'m having trouble connecting right now.',
          sender: 'ai',
          createdAt: new Date().toISOString()
        }]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [authUser, userProfile, liveSummary, chatPlaidAccounts, chatPlaidTotalBalance, chatPlaidLoading, chatPlaidError, billsRaw, liveTransactions, liveGoals, allReceipts, localBuckets, selectedConversation, currentChatId, messages, setSelectedConversation, setCurrentChatId, setConversations, speakText, ttsEnabled, updateCreditsInRealTime, deriveTitleFromMessages]);

  const handleRegenerate = useCallback((index) => {
    const previousMessages = [...messages].slice(0, index);
    const lastUserMessage = previousMessages.reverse().find(m => m.sender === 'user');
    if (lastUserMessage) {
      handleSendMessage(lastUserMessage.message);
    } else {
      toast.error('Could not find original query to regenerate');
    }
  }, [messages, handleSendMessage]);

  const handleSaveEdit = useCallback(async (index) => {
    if (!editingText.trim()) {
      toast.error("Message cannot be empty");
      return;
    }
    const newText = editingText.trim();
    setMessages(messages.slice(0, index));
    setEditingIndex(null);
    setEditingText("");
    handleSendMessage(newText);
  }, [messages, editingText, handleSendMessage]);

  return {
    messages,
    setMessages,
    isLoading,
    setIsLoading,
    editingIndex,
    setEditingIndex,
    editingText,
    setEditingText,
    handleSendMessage,
    handleRegenerate,
    handleSaveEdit,
    pendingOperation,
    setPendingOperation
  };
};
