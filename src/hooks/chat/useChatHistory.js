import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { ChatService } from '../../services/api/chatService';

export const useChatHistory = (isAuthenticated) => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isConversationExhausted, setIsConversationExhausted] = useState(false);
  const newChatCreatedRef = useRef(false);

  const deriveTitleFromMessages = useCallback((msgs) => {
    const defaultTitle = `Voice Chat - ${new Date().toLocaleDateString()}`;
    if (!Array.isArray(msgs) || msgs.length === 0) return defaultTitle;
    const firstUserText = msgs.find(m => (m?.sender === 'user') && String(m?.messageType || 'text').toLowerCase() === 'text' && typeof m?.message === 'string' && m.message.trim().length > 0)?.message;
    if (!firstUserText) return defaultTitle;
    const words = firstUserText.trim().replace(/\s+/g, ' ').split(' ').slice(0, 8);
    const title = words.join(' ');
    return title.charAt(0).toUpperCase() + title.slice(1);
  }, []);

  const sortedConversations = useMemo(() => {
    return [...conversations].sort((a, b) => {
      const dateA = new Date(a.updatedAt || a.createdAt || 0);
      const dateB = new Date(b.updatedAt || b.createdAt || 0);
      return dateB - dateA;
    });
  }, [conversations]);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await ChatService.getConversations({ limit: 25 });
      let conversationsList = res?.data?.conversations || res?.data?.data || res?.data || res?.conversations || [];
      if (!Array.isArray(conversationsList)) conversationsList = [];

      if (conversationsList.length > 0) {
        const conversationGroups = new Map();
        conversationsList.forEach(conv => {
          const title = conv.title || 'Untitled Chat';
          const date = new Date(conv.updatedAt || conv.createdAt || Date.now());
          const dateKey = date.toLocaleDateString();
          const groupKey = `${title}|${dateKey}`;

          if (!conversationGroups.has(groupKey)) {
            const initialMessages = conv.messages || [];
            conversationGroups.set(groupKey, {
              id: conv.id,
              title,
              dateKey,
              createdAt: date,
              updatedAt: date,
              conversationIds: [conv.id],
              messages: initialMessages,
              messageCount: conv.messageCount || initialMessages.length,
              lastMessage: conv.lastMessage,
              firstMessageTime: date
            });
          } else {
            const group = conversationGroups.get(groupKey);
            const groupFirstTime = new Date(group.firstMessageTime);
            const currentTime = new Date(conv.createdAt || conv.updatedAt || Date.now());
            const hoursDiff = Math.abs(currentTime - groupFirstTime) / (1000 * 60 * 60);

            if (hoursDiff <= 1) {
              group.conversationIds.push(conv.id);
              let newMessages = conv.messages || [];
              const allMessages = [...group.messages, ...newMessages];
              const uniqueMessages = allMessages.filter((msg, index, self) =>
                index === self.findIndex(m => m.id === msg.id || (m.message === msg.message && m.sender === msg.sender && Math.abs(new Date(m.createdAt || 0) - new Date(msg.createdAt || 0)) < 1000))
              );
              uniqueMessages.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
              group.messages = uniqueMessages;
              group.messageCount = uniqueMessages.length > 0 ? uniqueMessages.length : (group.messageCount || 0) + (conv.messageCount || 0);
              group.lastMessage = uniqueMessages[uniqueMessages.length - 1] || group.lastMessage || conv.lastMessage;
              if (currentTime > new Date(group.updatedAt)) group.updatedAt = currentTime;
            } else {
              const timeSuffix = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
              conversationGroups.set(`${title}|${dateKey}|${timeSuffix}`, {
                id: conv.id,
                title: `${title} (${timeSuffix})`,
                dateKey,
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

        const groupedConversations = Array.from(conversationGroups.values()).sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
        
        for (const group of groupedConversations) {
          if (group.conversationIds?.length > 0) {
            let totalCount = 0;
            group.conversationIds.forEach(convId => {
              const conv = conversationsList.find(c => c.id === convId);
              if (conv) totalCount += conv.messageCount || conv.messages?.length || 0;
            });
            group.messageCount = group.messages?.length > 0 ? group.messages.length : totalCount;
          }
        }

        setConversations(groupedConversations);

        if (newChatCreatedRef.current) {
          newChatCreatedRef.current = false;
          return;
        }

// Disable auto-selection on initial load to prevent state mismatches with messages hook
        /*
        if (!selectedConversation) {
          const firstConversation = groupedConversations[0];
          setSelectedConversation(firstConversation);
          setCurrentChatId(firstConversation.id);
        }
        */
      }
    } catch (error) {
      console.error("❌ Error loading chat data:", error);
    }
  }, [isAuthenticated]);

  const handleConversationSelect = useCallback(async (conversation, setMessages) => {
    setCurrentChatId(conversation.id);
    setSelectedConversation(conversation);
    setMessages([]);

    setIsLoading(true);
    try {
      let allMessages = [...(conversation.messages || [])];

      if (conversation.conversationIds?.length > 1) {
        const threadPromises = conversation.conversationIds.map(async (convId) => {
          try {
            const res = await ChatService.getConversationById(convId, { includeMessages: true, messageLimit: 1000 });
            return res?.data?.messages || res?.data?.conversation?.messages || res?.data?.data?.messages || [];
          } catch (e) {
            const thread = await ChatService.getConversation(convId, { includeMetadata: true });
            return thread?.data?.messages || thread?.data?.conversation?.messages || [];
          }
        });
        const results = await Promise.all(threadPromises);
        results.forEach(msgs => { allMessages = [...allMessages, ...msgs]; });
      } else if (allMessages.length === 0) {
        try {
          const res = await ChatService.getConversationById(conversation.id, { includeMessages: true, messageLimit: 1000 });
          allMessages = res?.data?.messages || res?.data?.conversation?.messages || res?.data?.data?.messages || [];
        } catch (e) {
          const thread = await ChatService.getConversation(conversation.id, { includeMetadata: true });
          allMessages = thread?.data?.messages || thread?.data?.conversation?.messages || [];
        }
      }

      const uniqueMessages = allMessages.filter((msg, index, self) =>
        index === self.findIndex(m => m.id === msg.id || (m.message === msg.message && m.sender === msg.sender && Math.abs(new Date(m.createdAt || 0) - new Date(msg.createdAt || 0)) < 1000))
      );
      uniqueMessages.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

      setMessages(uniqueMessages);
      setConversations(prev => {
        const idx = prev.findIndex(c => c.id === conversation.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], messages: uniqueMessages, messageCount: uniqueMessages.length, lastMessage: uniqueMessages[uniqueMessages.length - 1] };
          return updated;
        }
        return prev;
      });
    } catch (err) {
      console.error('❌ Failed to load conversation thread:', err);
      setMessages(Array.isArray(conversation.messages) ? conversation.messages : []);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleNewChat = useCallback(async (messages, setMessages) => {
    newChatCreatedRef.current = true;
    setIsConversationExhausted(false);

    if (selectedConversation && messages.length > 0) {
      const currentConvo = {
        ...selectedConversation,
        messages: [...messages],
        messageCount: messages.length,
        lastMessage: messages[messages.length - 1],
        updatedAt: new Date().toISOString()
      };
      setConversations(prev => {
        const idx = prev.findIndex(c => c.id === selectedConversation.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = currentConvo;
          return updated;
        }
        return prev;
      });
    }

    setMessages([]);
    setCurrentChatId(null);
    setSelectedConversation(null);

    try {
      const res = await ChatService.createConversation({
        title: `New Chat - ${new Date().toLocaleDateString()}`,
        messages: [],
        messageCount: 0
      });

      const newConvo = {
        id: res?.data?.id || `temp-${Date.now()}`,
        title: res?.data?.title || `New Chat - ${new Date().toLocaleDateString()}`,
        messages: [],
        messageCount: 0,
        createdAt: res?.data?.createdAt || new Date().toISOString(),
        updatedAt: res?.data?.updatedAt || new Date().toISOString(),
        isTemporary: !res?.data?.id
      };

      setCurrentChatId(newConvo.id);
      setSelectedConversation(newConvo);
      setConversations(prev => [newConvo, ...prev]);
    } catch (err) {
      const tempConvo = {
        id: `temp-${Date.now()}`,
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
    }
  }, [selectedConversation]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    conversations,
    setConversations,
    sortedConversations,
    selectedConversation,
    setSelectedConversation,
    currentChatId,
    setCurrentChatId,
    isLoading,
    setIsLoading,
    isConversationExhausted,
    setIsConversationExhausted,
    handleConversationSelect,
    handleNewChat,
    deriveTitleFromMessages
  };
};
