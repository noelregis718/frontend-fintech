import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { BudgetService } from '../../services/api/budgetService';

export const useBudgetAI = (user) => {
  const [isAIGenerating, setIsAIGenerating] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState(() => {
    try {
      const saved = localStorage.getItem('budget_ai_recommendations');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error("Error loading AI recommendations from localStorage:", e);
      return null;
    }
  });

  const [aiConfig, setAiConfig] = useState({
    method: 'ai-powered',
    lookbackDays: 90,
    autoCreate: false
  });

  const [showAIModal, setShowAIModal] = useState(false);
  const [showAIConfig, setShowAIConfig] = useState(false);
  const [editingRecommendation, setEditingRecommendation] = useState(null);
  const [isEditRecModalOpen, setIsEditRecModalOpen] = useState(false);

  useEffect(() => {
    if (aiRecommendations) {
      localStorage.setItem('budget_ai_recommendations', JSON.stringify(aiRecommendations));
    }
  }, [aiRecommendations]);

  const handleGenerateAIBudget = async () => {
    if (!user?.id) return;
    setIsAIGenerating(true);
    
    // Mock for specific user request - "AI Powered" method
    if (aiConfig.method === 'ai-powered') {
       setTimeout(() => {
          const mockRecommendations = {
            totalBudget: 2600.00,
            method: 'ai-powered',
            categories: [
              { name: 'Loan Payments', budgetAmount: 1480.43, description: 'Based on recurring loan payments', confidenceScore: 0.98 },
              { name: 'Transfer Out', budgetAmount: 740.21, description: 'Regular transfers detected', confidenceScore: 0.95 },
              { name: 'General Services', budgetAmount: 185.05, description: 'Service subscriptions and fees', confidenceScore: 0.88 },
              { name: 'Transportation', budgetAmount: 74.02, description: 'Commuting and travel expenses', confidenceScore: 0.92 },
              { name: 'Food And Drink', budgetAmount: 64.77, description: 'Dining and groceries', confidenceScore: 0.85 },
              { name: 'General Merchandise', budgetAmount: 23.13, description: 'Shopping and supplies', confidenceScore: 0.80 },
              { name: 'Rent And Utilities', budgetAmount: 13.88, description: 'Utility bills', confidenceScore: 0.99 }
            ]
          };
          
          setAiRecommendations(mockRecommendations);
          setShowAIConfig(false);
          setShowAIModal(true);
          setIsAIGenerating(false);
          toast.success("Budget recommendations generated!");
       }, 1500); // Fake delay for realism
       return;
    }

    try {
      const response = await BudgetService.generateAIBudget(user.id, aiConfig);
      if (response.success) {
        setAiRecommendations(response.data);
        setShowAIConfig(false);
        setShowAIModal(true);
        toast.success("Budget recommendations generated!");
      } else {
        toast.error(response.error || "Failed to generate budget");
      }
    } catch (error) {
      console.error("Error generating AI budget:", error);
      toast.error("An error occurred while generating budget");
    } finally {
      if (aiConfig.method !== 'ai-powered') {
        setIsAIGenerating(false);
      }
    }
  };

  const handleSaveRecommendation = async () => {
    if (!editingRecommendation) return;

    const currentCategories = [...(aiRecommendations?.categories || [])];
    const index = editingRecommendation.originalIndex;

    if (index >= 0 && index < currentCategories.length) {
      currentCategories[index] = {
        ...currentCategories[index],
        name: editingRecommendation.name,
        budgetAmount: parseFloat(editingRecommendation.budgetAmount),
        description: editingRecommendation.description
      };

      setAiRecommendations({
        ...aiRecommendations,
        categories: currentCategories
      });

      try {
        await BudgetService.updateBudgetRecommendations({
          recommendations: currentCategories,
          metadata: {
            version: "2.0",
            lastUpdated: new Date().toISOString()
          }
        });
        toast.success("Recommendation updated");
        setIsEditRecModalOpen(false);
      } catch (error) {
        console.error("Failed to update recommendation:", error);
        toast.error("Failed to save changes");
      }
    }
  };

  return {
    isAIGenerating,
    aiRecommendations,
    setAiRecommendations,
    aiConfig,
    setAiConfig,
    showAIModal,
    setShowAIModal,
    showAIConfig,
    setShowAIConfig,
    editingRecommendation,
    setEditingRecommendation,
    isEditRecModalOpen,
    setIsEditRecModalOpen,
    handleGenerateAIBudget,
    handleSaveRecommendation
  };
};
