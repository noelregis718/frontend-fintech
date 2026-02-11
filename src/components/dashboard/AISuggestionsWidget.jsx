import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { SavingsGoalService } from '../../services/api/savingsGoalService';
import { Button } from '../ui/button';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { toast } from 'react-hot-toast';
import DatePicker from '../ui/date-picker';
import ModernDropdown from '../ui/modern-dropdown';

const AISuggestionsWidget = React.forwardRef(({ onGoalCreated, isFloating = true, showFloatingButton = true, className = '' }, ref) => {
  const navigate = useNavigate();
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

  // Expose methods to parent via ref
  React.useImperativeHandle(ref, () => ({
    open: () => {
      setIsOpen(true);
      fetchSuggestions();
    }
  }));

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
    } catch (err) {
      console.error('Error fetching AI suggestions:', err);
      const status = err?.response?.status || err?.status;
      if (status === 403) {
        setError({
          message: err.response?.data?.message || 'Bank account setup incomplete. Please contact support.',
          isAccessError: true
        });
      } else {
        setError('Failed to load AI suggestions');
      }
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

  const sourceOptions = [
    { value: 'checking', label: 'Checking Account' },
    { value: 'savings', label: 'Savings Account' },
    { value: 'investment', label: 'Investment Account' }
  ];

  const priorityOptions = [
    { value: 'low', label: 'Low Priority' },
    { value: 'medium', label: 'Medium Priority' },
    { value: 'high', label: 'High Priority' }
  ];

  const categoryOptions = [
    { value: 'emergency', label: 'Emergency Fund' },
    { value: 'retirement', label: 'Retirement' },
    { value: 'home', label: 'Home Down Payment' },
    { value: 'investment', label: 'Investment' },
    { value: 'vacation', label: 'Vacation' },
    { value: 'general', label: 'General Savings' }
  ];

  return (
    <>
      {/* Floating AI Button */}
      {showFloatingButton && (
        <motion.div
          ref={widgetRef}
          className={isFloating ? `fixed z-50 ${className || "bottom-6 right-6"}` : `z-50 ${className}`}
          style={isFloating ? {
            x: position.x,
            y: position.y,
            cursor: isDragging ? 'grabbing' : 'grab'
          } : {}}
          onMouseDown={isFloating ? handleMouseDown : undefined}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Button
            onClick={() => setIsOpen(!isOpen)}
            className="w-14 h-14 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-lg hover:shadow-xl transition-all duration-200"
            size="icon"
          >
            <span className="text-white font-black text-sm">AI</span>
          </Button>
        </motion.div>
      )}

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
                className={`bg-white border-b border-gray-200 text-gray-900 p-4 cursor-grab active:cursor-grabbing transition-all duration-200 ${isModalDragging ? 'shadow-md scale-[1.01]' : 'hover:shadow-sm'
                  }`}
                onMouseDown={handleModalMouseDown}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <div>
                        <h3 className="font-semibold text-lg">Goal Suggestions</h3>
                        <p className="text-sm text-gray-500">Personalized recommendations</p>
                      </div>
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
                    <span className="ml-3 text-gray-600">Loading suggestions...</span>
                  </div>
                )}

                {error && (
                  <div className="text-center py-12 px-6">
                    <div className="bg-red-50 rounded-2xl p-6 border border-red-100 max-w-md mx-auto">
                      <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <X className="w-6 h-6 text-red-600" />
                      </div>
                      <h4 className="text-red-900 font-bold mb-2">
                        {error.isAccessError ? 'Access Restricted' : 'Unable to load suggestions'}
                      </h4>
                      <p className="text-red-600 text-sm mb-6 leading-relaxed">
                        {typeof error === 'string' ? error : error.message}
                      </p>
                      <div className="flex flex-col gap-2">
                        {!error.isAccessError && (
                          <Button onClick={fetchSuggestions} className="bg-red-600 hover:bg-red-700 text-white rounded-xl py-6 font-bold">
                            Try Again
                          </Button>
                        )}
                        {error.isAccessError && (
                          <Button
                            onClick={() => navigate('/user', { state: { activeTab: 'kyc' } })}
                            className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-6 font-bold"
                          >
                            Go to Account Setup
                          </Button>
                        )}
                        <Button
                          onClick={() => setIsOpen(false)}
                          variant="ghost"
                          className="text-slate-500 hover:text-slate-700 font-medium"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {!loading && !error && !suggestions && (
                  <div className="text-center py-8">
                    <h4 className="font-semibold text-gray-900 mb-2">Get Personalized Suggestions</h4>
                    <p className="text-gray-600 mb-4">Analyze your financial situation and get personalized savings goals.</p>
                    <Button onClick={fetchSuggestions} className="bg-gray-900 hover:bg-gray-800 text-white" disabled={loading}>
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
                        return (
                          <Card key={index} className="border border-gray-200 hover:border-gray-300 transition-all duration-200 hover:shadow-lg bg-white">
                            <CardContent className="p-6">
                              <div className="space-y-4">
                                {/* Header with Icon and Priority */}
                                <div className="flex items-start justify-between">
                                  <div className="flex items-center gap-3">
                                    <div>
                                      <h4 className="font-bold text-lg text-gray-900">{suggestion.title}</h4>
                                      <p className="text-sm text-gray-500 capitalize">{suggestion.category} Goal</p>
                                    </div>
                                  </div>
                                  <Badge className={`text-sm px-3 py-1 whitespace-nowrap ${getPriorityColor(suggestion.priority)}`}>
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
      {showCreateForm && selectedSuggestion && createPortal(
        <AnimatePresence>
          <motion.div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60"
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
              <div className="bg-white border-b border-gray-100 p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div>
                      <h3 className="font-bold text-xl text-gray-900">Create Goal from Suggestion</h3>
                      <p className="text-gray-500">Pre-filled with recommendation</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowCreateForm(false)}
                    className="text-gray-400 hover:bg-gray-100 hover:text-gray-900"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Form Content */}
              <div className="p-6 max-h-[70vh] overflow-y-auto">
                <div className="space-y-6 pb-40">
                  {/* Pre-filled Goal Details */}
                  <div className="bg-slate-50 rounded-lg p-5 border border-slate-100">
                    <h4 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wider">Suggestion Details</h4>
                    <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm">
                      <div>
                        <span className="text-slate-500 font-medium block mb-1">Title</span>
                        <p className="text-slate-900 font-semibold">{selectedSuggestion.title}</p>
                      </div>
                      <div>
                        <span className="text-slate-500 font-medium block mb-1">Category</span>
                        <p className="text-slate-900 font-semibold capitalize">{selectedSuggestion.category}</p>
                      </div>
                      <div>
                        <span className="text-slate-500 font-medium block mb-1">Priority</span>
                        <p className="text-slate-900 font-semibold">{getPriorityLabel(selectedSuggestion.priority)}</p>
                      </div>
                      <div>
                        <span className="text-slate-500 font-medium block mb-1">Recommended Amount</span>
                        <p className="text-slate-900 font-bold text-lg">${selectedSuggestion.recommendedAmount?.toLocaleString()}</p>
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
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        className="w-full h-12 px-4 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                        placeholder="Enter goal title"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                      <textarea
                        value={formData.description || ''}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={3}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                        placeholder="Enter goal description"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Target Amount</label>
                        <input
                          type="number"
                          value={formData.target_amount || ''}
                          onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                          className="w-full h-12 px-4 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                          placeholder="Enter target amount"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Current Amount</label>
                        <input
                          type="number"
                          value={formData.current_amount || ''}
                          onChange={(e) => setFormData({ ...formData, current_amount: e.target.value })}
                          className="w-full h-12 px-4 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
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
                          onChange={(e) => setFormData({ ...formData, monthly_contribution: e.target.value })}
                          className="w-full h-12 px-4 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                          placeholder="Enter monthly contribution"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Contribution Source</label>
                        <ModernDropdown
                          value={formData.contribution_source || 'checking'}
                          onChange={(val) => setFormData({ ...formData, contribution_source: val })}
                          options={sourceOptions}
                          placeholder="Select source"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Target Date</label>
                        <DatePicker
                          value={formData.target_date || ''}
                          onChange={(val) => setFormData({ ...formData, target_date: val })}
                          placeholder="Select target date"
                          triggerClassName="w-full h-12 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                        <ModernDropdown
                          value={formData.priority || 'medium'}
                          onChange={(val) => setFormData({ ...formData, priority: val })}
                          options={priorityOptions}
                          placeholder="Select priority"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                      <ModernDropdown
                        value={formData.category || 'general'}
                        onChange={(val) => setFormData({ ...formData, category: val })}
                        options={categoryOptions}
                        placeholder="Select category"
                      />
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="auto_contribute"
                        checked={formData.auto_contribute || false}
                        onChange={(e) => setFormData({ ...formData, auto_contribute: e.target.checked })}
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
        </AnimatePresence>,
        document.body
      )}
    </>
  );
});

export default AISuggestionsWidget;
