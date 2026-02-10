import { useState } from 'react';

export const useBudgetModals = () => {
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showGraphModal, setShowGraphModal] = useState(false);
  const [showTopSpendingModal, setShowTopSpendingModal] = useState(false);
  const [showCategoryBreakdownModal, setShowCategoryBreakdownModal] = useState(false);
  const [showBudgetStatusModal, setShowBudgetStatusModal] = useState(false);
  const [showAgendaModal, setShowAgendaModal] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);

  return {
    showBudgetModal, setShowBudgetModal,
    showGraphModal, setShowGraphModal,
    showTopSpendingModal, setShowTopSpendingModal,
    showCategoryBreakdownModal, setShowCategoryBreakdownModal,
    showBudgetStatusModal, setShowBudgetStatusModal,
    showAgendaModal, setShowAgendaModal,
    showSummaryModal, setShowSummaryModal,
    showGoalForm, setShowGoalForm
  };
};
