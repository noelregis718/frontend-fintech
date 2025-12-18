import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { Bot, X, Target, DollarSign, TrendingUp, Home, Plane, Shield, PiggyBank, Lightbulb, ChevronRight, Sparkles, GripVertical } from 'lucide-react';
import { SavingsGoalService } from '../../services/api/savingsGoalService';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { toast } from 'react-hot-toast';
import DatePicker from '../ui/datePicker';

const AISuggestionsWidget = ({ onGoalCreated }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [position, setPosition] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);
  const [formData, setFormData] = useState({});
  const [isCreating, setIsCreating] = useState(false);
  const [modalPosition, setModalPosition] = useState({ x: 0, y: 0 });
  const [isModalDragging, setIsModalDragging] = useState(false);
  const [modalDragStart, setModalDragStart] = useState({ x: 0, y: 0 });
  const widgetRef = useRef(null);
  const modalRef = useRef(null);

  // Fetch AI suggestions
  const fetchSuggestions = async () => {
    console.log('🤖 Fetching AI suggestions...');
    setLoading(true);
    setError(null);
    try {
      const response = await SavingsGoalService.getAISuggestions();
      console.log('🤖 AI suggestions response:', response);
      if (response && (response.success || response.data)) {
        setSuggestions(response.data || response);
        console.log('🤖 AI suggestions set:', response.data);
      } else {
        console.error('🤖 AI suggestions failed:', response);
        setError('Failed to load AI suggestions');
      }
    } catch (error) {
      console.error('Error fetching AI suggestions:', error);
      setError('Failed to load AI suggestions');
    } finally {
      setLoading(false);
    }
  };

  // Handle create goal from suggestion
  const handleCreateGoal = (suggestion) => {
    setSelectedSuggestion(suggestion);
    // Pre-fill form data with suggestion
    setFormData({
      title: suggestion.title,
      description: suggestion.description,
      target_amount: suggestion.recommendedAmount,
      current_amount: 0,
      category: suggestion.category,
      priority: suggestion.priority,
      monthly_contribution: Math.round(suggestion.recommendedAmount / 12), // Estimate monthly contribution
      target_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 year from now
      auto_contribute: false,
      contribution_source: 'checking'
    });
    setShowCreateForm(true);
    setIsOpen(false); // Close the suggestions modal
  };

  // Handle goal creation
  const handleCreateGoalSubmit = async () => {
    console.log('🎯 Creating goal from AI suggestion:', formData);
    setIsCreating(true);
    try {
      const goalData = {
        title: formData.title,
        description: formData.description,
        targetAmount: parseFloat(formData.target_amount),
        currentAmount: parseFloat(formData.current_amount) || 0,
        targetDate: formData.target_date,
        monthlyContribution: parseFloat(formData.monthly_contribution),
        priority: formData.priority,
        category: formData.category,
        isActive: true,
        isLocked: false,
        autoContribute: formData.auto_contribute || false,
        contributionSource: formData.contribution_source || 'checking'
      };

      console.log('🎯 Goal data to send:', goalData);
      const response = await SavingsGoalService.createGoal(goalData);
      console.log('🎯 Create goal response:', response);
      
      if (response.success) {
        toast.success(response.message || 'Goal created successfully from AI suggestion!');
        setShowCreateForm(false);
        setSelectedSuggestion(null);
        setFormData({});
        
        // Call the callback to refresh analytics data
        if (onGoalCreated) {
          onGoalCreated();
        }
        
        // Refresh the page to update the three summary boxes
        window.location.reload();
      } else {
        toast.error('Failed to create goal. Please try again.');
      }
    } catch (error) {
      console.error('Error creating goal:', error);
      toast.error('Failed to create goal. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  // Handle mouse down for dragging
  const handleMouseDown = (e) => {
    if (e.target.closest('.ai-widget-content')) return; // Don't drag if clicking on content
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };

  // Handle mouse move for dragging
  const handleMouseMove = (e) => {
    if (!isDragging) return;
    
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    
    // Keep widget within viewport bounds
    const maxX = window.innerWidth - 400; // Widget width
    const maxY = window.innerHeight - 300; // Widget height
    
    setPosition({
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    });
  };

  // Handle mouse up for dragging
  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Handle modal mouse down for dragging
  const handleModalMouseDown = (e) => {
    // Only allow dragging from header, not content
    if (e.target.closest('.modal-content') || e.target.closest('button')) return;
    
    e.preventDefault();
    e.stopPropagation();
    setIsModalDragging(true);
    
    setModalDragStart({
      x: e.clientX - modalPosition.x,
      y: e.clientY - modalPosition.y
    });
  };

  // Handle modal mouse move for dragging
  const handleModalMouseMove = (e) => {
    if (!isModalDragging) return;
    
    e.preventDefault();
    const newX = e.clientX - modalDragStart.x;
    const newY = e.clientY - modalDragStart.y;
    
    // Keep modal within viewport bounds
    const modalWidth = Math.min(900, window.innerWidth * 0.9);
    const modalHeight = Math.min(800, window.innerHeight * 0.85);
    const maxX = Math.max(0, window.innerWidth - modalWidth);
    const maxY = Math.max(0, window.innerHeight - modalHeight);
    
    setModalPosition({
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    });
  };

  // Handle modal mouse up for dragging
  const handleModalMouseUp = () => {
    setIsModalDragging(false);
  };

  // Add event listeners for dragging
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, dragStart]);

  // Add event listeners for modal dragging
  useEffect(() => {
    if (isModalDragging) {
      document.addEventListener('mousemove', handleModalMouseMove);
      document.addEventListener('mouseup', handleModalMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleModalMouseMove);
        document.removeEventListener('mouseup', handleModalMouseUp);
      };
    }
  }, [isModalDragging, modalDragStart]);

  // Fetch suggestions when modal opens
  useEffect(() => {
    if (isOpen && !suggestions && !loading) {
      fetchSuggestions();
    }
  }, [isOpen]);

  // Reset modal position when opening
  useEffect(() => {
    if (isOpen) {
      const centerPos = getCenterPosition();
      setModalPosition(centerPos);
    }
  }, [isOpen]);

  // Calculate center position
  const getCenterPosition = () => {
    const modalWidth = Math.min(900, window.innerWidth * 0.9);
    const modalHeight = Math.min(800, window.innerHeight * 0.85);
    return {
      x: (window.innerWidth - modalWidth) / 2,
      y: (window.innerHeight - modalHeight) / 2
    };
  };

  // Get icon for category
  const getCategoryIcon = (category) => {
    const icons = {
      emergency: Shield,
      retirement: PiggyBank,
      home: Home,
      investment: TrendingUp,
      vacation: Plane,
      general: DollarSign
    };
    return icons[category] || Target;
  };

  // Get color for priority
  const getPriorityColor = (priority) => {
    const colors = {
      high: 'bg-gray-100 text-gray-800 border-gray-200',
      medium: 'bg-gray-100 text-gray-800 border-gray-200',
      low: 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[priority] || colors.medium;
  };

  // Get priority label
  const getPriorityLabel = (priority) => {
    const labels = {
      high: 'High Priority',
      medium: 'Medium Priority',
      low: 'Low Priority'
    };
    return labels[priority] || 'Medium Priority';
  };

  return (
    <>
      {/* Floating AI Button */}
      <motion.div
        ref={widgetRef}
        className="fixed bottom-6 right-6 z-50"
        style={{
          x: position.x,
          y: position.y,
          cursor: isDragging ? 'grabbing' : 'grab'
        }}
        onMouseDown={handleMouseDown}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <Button
          onClick={() => setIsOpen(!isOpen)}
          className="w-14 h-14 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-lg hover:shadow-xl transition-all duration-200"
          size="icon"
        >
          <Bot className="w-6 h-6 text-white" />
        </Button>
      </motion.div>

      {/* AI Suggestions Modal */}
      {isOpen && createPortal(
        <AnimatePresence>
          <motion.div
            className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/50"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9998
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              ref={modalRef}
              className="ai-widget-content bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200"
              style={{
                position: 'fixed',
                left: modalPosition.x,
                top: modalPosition.y,
                width: 'min(90vw, 900px)',
                height: 'min(85vh, 800px)',
                maxWidth: '900px',
                maxHeight: '800px',
                zIndex: 9999,
                margin: 0,
                padding: 0,
                cursor: isModalDragging ? 'grabbing' : 'grab',
                userSelect: 'none',
                transition: isModalDragging ? 'none' : 'all 0.2s ease'
              }}
              initial={{ scale: 0.8, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 20 }}
              onMouseDown={handleModalMouseDown}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header - Draggable */}
              <div 
                className={`bg-white border-b border-gray-200 text-gray-900 p-4 cursor-grab active:cursor-grabbing transition-all duration-200 ${
                  isModalDragging ? 'shadow-md scale-[1.01]' : 'hover:shadow-sm'
                }`}
                onMouseDown={handleModalMouseDown}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Bot className="w-5 h-5 text-gray-700" />
                    </div>
                    <div className="flex items-center gap-2">
                      <div>
                        <h3 className="font-semibold text-lg">AI Suggestions</h3>
                        <p className="text-sm text-gray-500">Personalized goal recommendations</p>
                      </div>
                      <GripVertical className="w-4 h-4 text-gray-400 opacity-60" />
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsOpen(false)}
                    className="text-gray-600 hover:bg-gray-100"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Content */}
              <div className="modal-content p-4 h-full overflow-y-auto">
                {loading && (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                    <span className="ml-3 text-gray-600">Loading AI suggestions...</span>
                  </div>
                )}

                {error && (
                  <div className="text-center py-8">
                    <div className="text-red-500 mb-2">Failed to load suggestions</div>
                    <Button onClick={fetchSuggestions} variant="outline" size="sm">
                      Try Again
                    </Button>
                  </div>
                )}

                {!loading && !error && !suggestions && (
                    <div className="text-center py-8">
                    <Sparkles className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h4 className="font-semibold text-gray-900 mb-2">Get AI-Powered Suggestions</h4>
                    <p className="text-gray-600 mb-4">Let our AI analyze your financial situation and suggest personalized savings goals.</p>
                    <Button onClick={fetchSuggestions} className="bg-gray-900 hover:bg-gray-800 text-white" disabled={loading}>
                      <Lightbulb className="w-4 h-4 mr-2" />
                      Get Suggestions
                    </Button>
                  </div>
                )}


                {suggestions && (
                  <div className="space-y-4">
                    {/* Context Info */}
                    {suggestions.contextUsed && (
                      <div className="bg-gray-50 rounded-lg p-3 mb-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Target className="w-4 h-4" />
                          <span>Analyzed {suggestions.contextUsed.goalsAnalyzed} goals</span>
                          {suggestions.contextUsed.transactionsAnalyzed > 0 && (
                            <span>• {suggestions.contextUsed.transactionsAnalyzed} transactions</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Suggestions */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {suggestions.suggestions?.suggestions?.map((suggestion, index) => {
                        const IconComponent = getCategoryIcon(suggestion.category);
                        return (
                          <Card key={index} className="border border-gray-200 hover:border-gray-300 transition-all duration-200 hover:shadow-lg bg-white">
                            <CardContent className="p-6">
                              <div className="space-y-4">
                                {/* Header with Icon and Priority */}
                                <div className="flex items-start justify-between">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                      <IconComponent className="w-6 h-6 text-gray-700" />
                                    </div>
                                    <div>
                                      <h4 className="font-bold text-lg text-gray-900">{suggestion.title}</h4>
                                      <p className="text-sm text-gray-500 capitalize">{suggestion.category} Goal</p>
                                    </div>
                                  </div>
                                  <Badge className={`text-sm px-3 py-1 ${getPriorityColor(suggestion.priority)}`}>
                                    {getPriorityLabel(suggestion.priority)}
                                  </Badge>
                                </div>

                                {/* Description */}
                                <div className="bg-gray-50 rounded-lg p-4">
                                  <p className="text-gray-700 leading-relaxed">{suggestion.description}</p>
                                </div>

                                {/* Amount and Action */}
                                <div className="flex items-center justify-between pt-2">
                                  <div className="space-y-1">
                                    <p className="text-sm text-gray-600">Recommended Amount</p>
                                    <div className="text-2xl font-bold text-gray-900">
                                      ${suggestion.recommendedAmount?.toLocaleString()}
                                    </div>
                                  </div>
                                  <Button 
                                    onClick={() => handleCreateGoal(suggestion)}
                                    className="bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 px-6 py-2"
                                  >
                                    <ChevronRight className="w-4 h-4 mr-2" />
                                    Create Goal
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>

                    {/* Refresh Button */}
                    <div className="pt-4 border-t border-gray-200">
                      <Button 
                        onClick={fetchSuggestions} 
                        variant="outline" 
                        className="w-full border-gray-300 text-gray-800 hover:bg-gray-100"
                        disabled={loading}
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        Refresh Suggestions
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}

      {/* Create Goal Form Modal */}
      <AnimatePresence>
        {showCreateForm && selectedSuggestion && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCreateForm(false)}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
              initial={{ scale: 0.8, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-xl">Create Goal from AI Suggestion</h3>
                      <p className="text-purple-100">Pre-filled with AI recommendation</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowCreateForm(false)}
                    className="text-white hover:bg-white/20"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Form Content */}
              <div className="p-6 max-h-[70vh] overflow-y-auto">
                <div className="space-y-6">
                  {/* Pre-filled Goal Details */}
                  <div className="bg-purple-50 rounded-lg p-4">
                    <h4 className="font-semibold text-purple-900 mb-2">AI Suggestion Details</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-purple-700 font-medium">Title:</span>
                        <p className="text-gray-800">{selectedSuggestion.title}</p>
                      </div>
                      <div>
                        <span className="text-purple-700 font-medium">Category:</span>
                        <p className="text-gray-800 capitalize">{selectedSuggestion.category}</p>
                      </div>
                      <div>
                        <span className="text-purple-700 font-medium">Priority:</span>
                        <p className="text-gray-800">{getPriorityLabel(selectedSuggestion.priority)}</p>
                      </div>
                      <div>
                        <span className="text-purple-700 font-medium">Recommended Amount:</span>
                        <p className="text-gray-800 font-bold">${selectedSuggestion.recommendedAmount?.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>

                  {/* Goal Creation Form */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Goal Title</label>
                      <input
                        type="text"
                        value={formData.title || ''}
                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Enter goal title"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                      <textarea
                        value={formData.description || ''}
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Enter goal description"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Target Amount</label>
                        <input
                          type="number"
                          value={formData.target_amount || ''}
                          onChange={(e) => setFormData({...formData, target_amount: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="Enter target amount"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Current Amount</label>
                        <input
                          type="number"
                          value={formData.current_amount || ''}
                          onChange={(e) => setFormData({...formData, current_amount: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="Enter current amount"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Contribution</label>
                        <input
                          type="number"
                          value={formData.monthly_contribution || ''}
                          onChange={(e) => setFormData({...formData, monthly_contribution: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="Enter monthly contribution"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Contribution Source</label>
                        <select
                          value={formData.contribution_source || 'checking'}
                          onChange={(e) => setFormData({...formData, contribution_source: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        >
                          <option value="checking">Checking Account</option>
                          <option value="savings">Savings Account</option>
                          <option value="investment">Investment Account</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Target Date</label>
                        <DatePicker
                          value={formData.target_date || ''}
                          onChange={(val) => setFormData({...formData, target_date: val})}
                          placeholder="Select target date"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                        <select
                          value={formData.priority || 'medium'}
                          onChange={(e) => setFormData({...formData, priority: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        >
                          <option value="low">Low Priority</option>
                          <option value="medium">Medium Priority</option>
                          <option value="high">High Priority</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                      <select
                        value={formData.category || 'general'}
                        onChange={(e) => setFormData({...formData, category: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      >
                        <option value="emergency">Emergency Fund</option>
                        <option value="retirement">Retirement</option>
                        <option value="home">Home Down Payment</option>
                        <option value="investment">Investment</option>
                        <option value="vacation">Vacation</option>
                        <option value="general">General Savings</option>
                      </select>
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="auto_contribute"
                        checked={formData.auto_contribute || false}
                        onChange={(e) => setFormData({...formData, auto_contribute: e.target.checked})}
                        className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                      />
                      <label htmlFor="auto_contribute" className="text-sm font-medium text-gray-700">
                        Enable Auto-Contribute
                      </label>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4 border-t border-gray-200">
                    <Button
                      onClick={() => setShowCreateForm(false)}
                      variant="outline"
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCreateGoalSubmit}
                      disabled={isCreating}
                      className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                    >
                      {isCreating ? 'Creating...' : 'Create Goal'}
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AISuggestionsWidget;
