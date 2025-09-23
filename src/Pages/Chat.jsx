import React, { useState, useEffect, useRef } from "react";
import { ChatService } from "../services/api/chatService";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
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
  ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState(null);
  const messagesEndRef = useRef(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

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
        // Select the first conversation by default
        const firstConversation = res.data.conversations[0];
        setSelectedConversation(firstConversation);
        setMessages(firstConversation?.messages || []);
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

  const handleConversationSelect = (conversation) => {
    setSelectedConversation(conversation);
    setMessages(conversation?.messages || []);
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: Date.now().toString(),
      userId: '',
      conversationId: '',
      message: inputMessage.trim(),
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

    setMessages(prev => [...prev, userMessage]);
    const currentMessage = inputMessage.trim();
    setInputMessage("");
    setIsLoading(true);

    try {
      console.log("🚀 Sending message to chat API:", currentMessage);
      
      // Send message to backend API using documented endpoint
      const response = await ChatService.sendMessage({ 
        message: currentMessage,
        sender: 'user',
        messageType: 'text',
        isSensitive: false
      });
      console.log("✅ Chat API response:", response?.data);
      
      // Use the response data directly (already transformed by service)
      const aiMessage = {
        id: response.data.id || Date.now().toString(),
        userId: response.data.userId || '',
        conversationId: response.data.conversationId || '',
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
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-4xl mx-auto">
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
                 <div className="flex items-center gap-2">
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
                   <motion.div
                     whileHover={{ 
                       scale: 1.05
                     }}
                     transition={{ 
                       duration: 0.2,
                       ease: "easeInOut"
                     }}
                     className="cursor-pointer"
                   >
                     <Badge className="bg-gray-100 text-gray-800 border-gray-200 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-all duration-200 focus:outline-none focus:ring-0">
                       <Sparkles className="w-3 h-3 mr-1" />
                       AI Powered
                     </Badge>
                   </motion.div>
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
                <div className="flex-1 overflow-y-auto">
                  {conversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      onClick={() => handleConversationSelect(conversation)}
                      className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-100 transition-colors ${
                        selectedConversation?.id === conversation.id ? 'bg-indigo-50 border-indigo-200' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-gray-900 truncate">{conversation.title}</h4>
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
                  {conversations.length === 0 && (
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
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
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
                          <Sparkles className="w-5 h-5"/>
                        </div>
                      )}
                      <div className={`max-w-[80%] p-3 rounded-2xl ${
                        message.sender === 'user' 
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
                        <Sparkles className="w-5 h-5"/>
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
                    className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    disabled={isLoading}
                  />
                  <Button 
                    size="icon"
                    onClick={handleSendMessage}
                    disabled={!inputMessage.trim() || isLoading}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-md"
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
    </div>
  );
}
