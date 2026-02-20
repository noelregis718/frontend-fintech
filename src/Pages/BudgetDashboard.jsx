import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useBudget } from '../hooks/useBudget';
import { useTransactions } from '../hooks/useTransactions';
import { useBills } from '../hooks/useBills';
import { useReceipts } from '../hooks/useReceipts';
import { useGoals } from '../hooks/useGoals';
import { startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, subDays, isAfter, isBefore } from 'date-fns';
import { AnalyticsService } from '../services/api/analyticsService';
import BudgetService from '../services/api/budgetService';

// Hooks
import { useBudgetTransactions } from '../hooks/budget/useBudgetTransactions';
import { useBudgetAgenda } from '../hooks/budget/useBudgetAgenda';
import { useBudgetAI } from '../hooks/budget/useBudgetAI';
import { useFinancialHealth } from '../hooks/budget/useFinancialHealth';
import { useBudgetModals } from '../hooks/budget/useBudgetModals';
import { usePlaidBills } from '../hooks/bills/usePlaidBills';

// Components
// Components
import BudgetHeader from '../components/budget/BudgetHeader';
import BudgetCategoryGrid from '../components/budget/BudgetCategoryGrid';
import BudgetUnifiedAgenda from '../components/budget/BudgetUnifiedAgenda';
import BudgetForecastCard from '../components/budget/BudgetForecastCard';
import BudgetFinancialOverview from '../components/budget/BudgetFinancialOverview';
import BudgetTotalCard from '../components/budget/BudgetTotalCard';
import BudgetModals from '../components/budget/BudgetModals';
import PageWrapper from '../components/layout/PageWrapper';

// Utils
import {
  getTransactionAmountAbs,
  isDebitTransaction,
  isTransferTransaction
} from '../utils/transactionClassification';

/**
 * BudgetDashboard component refactored for modularity.
 * Maintains all original functionality.
 */
export default function BudgetDashboard() {
  const { user, isAuthenticated } = useAuth();
  const { transactions: contextTransactions, liabilities, plaidAccounts } = useFinancialDataContext();
  const { budget, categories, loading: budgetLoading, saveBudget, updateBudget, deleteBudget, addCategory, deleteCategory } = useBudget({ autoFetch: true });
  const { transactions: hookTransactions, categorySpendingData } = useTransactions();
  const { bills } = useBills();
  const { receipts } = useReceipts();
  const { handleGoalSubmit, goalFormError, goalCategories, resetGoalForm, goalFormData, setGoalFormData } = useGoals({}, true);

  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [timePeriod, setTimePeriod] = useState('month');
  const [calendarWeekOffset, setCalendarWeekOffset] = useState(0);

  // Modal State Management
  const modalState = useBudgetModals();

  // Custom Hooks for specialized logic
  const {
    showAIModal, setShowAIModal, aiRecommendations, aiConfig, setAiConfig,
    showAIConfig, setShowAIConfig, editingRecommendation, setEditingRecommendation,
    isEditRecModalOpen, setIsEditRecModalOpen, isAIGenerating, handleGenerateAIBudget, handleSaveRecommendation
  } = useBudgetAI(user);

  const { extractPlaidBillsFromTransactions } = usePlaidBills();

  // Fetch Budget Trend Summary
  const [budgetTrendData, setBudgetTrendData] = useState(null);
  useEffect(() => {
    const fetchBudgetTrend = async () => {
      try {
        const response = await AnalyticsService.getBudgetTrendSummary();
        if (response.data?.success) {
          setBudgetTrendData(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch budget trend summary:", error);
      }
    };
    fetchBudgetTrend();
  }, []);

  // Fetch Financial Health Summary
  const [financialHealthData, setFinancialHealthData] = useState(null);
  useEffect(() => {
    const fetchHealthSummary = async () => {
      try {
        const response = await BudgetService.getFinancialHealthSummary();
        if (response.success) {
          setFinancialHealthData(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch financial health summary:", error);
      }
    };
    fetchHealthSummary();
  }, []);

  const {
    transactions, periodSpending, lineGraphData, yAxisDomain, yAxisTicks,
    monthlyOverviewDonutData, budgetCategoriesData, totalBudget
  } = useBudgetTransactions({
    isAuthenticated, contextTransactions, hookTransactions, receipts, bills, categories, selectedMonth, timePeriod, aiRecommendations, categorySpendingData, budget
  });

  // Combine explicit bills with detected recurring transactions and Plaid liabilities for the radar
  const combinedForecastBills = useMemo(() => {
    const explicitBills = Array.isArray(bills) ? bills : [];
    const detectedBills = extractPlaidBillsFromTransactions(hookTransactions || []);

    // Extract credit card, mortgage, and student loan bills from Plaid Liabilities
    const liabilityBills = [];

    // Process all connected credit accounts to ensure none are missed
    if (Array.isArray(plaidAccounts)) {
      const creditAccounts = plaidAccounts.filter(acc =>
        acc.type === 'credit' || acc.subtype === 'credit card'
      );

      creditAccounts.forEach(acc => {
        const accId = acc.account_id || acc.accountId;
        // Use robust matching (handles string vs number IDs)
        const accountLiabilities = liabilities?.credit?.find(l => String(l.account_id) === String(accId));

        // Use real liability date or fallback
        let dueDate = accountLiabilities?.next_payment_due_date || acc.nextDueDate || null;

        // If dueDate is null but we have a balance, infer from last statement (usually +25 days)
        if (!dueDate && accountLiabilities?.last_statement_issue_date && (acc.balances?.current > 0)) {
          const lastIssue = new Date(accountLiabilities.last_statement_issue_date);
          const projectedDue = new Date(lastIssue);
          projectedDue.setDate(lastIssue.getDate() + 25);

          const today = new Date();
          if (projectedDue < today) {
            projectedDue.setMonth(projectedDue.getMonth() + 1);
          }
          dueDate = projectedDue.toISOString();
        }

        // Use minimum payment, but fallback to statement balance if min is 0 but balance exists
        let amount = Number(accountLiabilities?.minimum_payment_amount || 0);
        if (amount <= 0 && (acc.balances?.current > 0 || acc.balances?.available < acc.balances?.limit)) {
          amount = Number(accountLiabilities?.last_statement_balance || acc.balances?.current || 0);
        }

        // Only add if we have a date and non-zero amount
        if (dueDate && amount > 0) {
          liabilityBills.push({
            id: `liability_credit_${accId}`,
            name: 'Credit Card Payment',
            vendor: acc.name || 'Credit Card',
            amount: amount,
            nextDueDate: dueDate,
            dueDate: dueDate,
            category: 'loans',
            source: 'plaid_liabilities'
          });
        }
      });
    }

    if (liabilities) {
      const mortgages = liabilities.mortgage || [];
      const studentLoans = liabilities.student || [];

      // Process Mortgages (not usually in plaidAccounts as standard accounts)
      mortgages.forEach(m => {
        if (m.next_monthly_payment_due_date && m.next_payment_due_date) {
          liabilityBills.push({
            id: `liability_mortgage_${m.account_id}`,
            name: 'Mortgage Payment',
            vendor: 'Mortgage',
            amount: m.next_monthly_payment_due_date,
            nextDueDate: m.next_payment_due_date,
            dueDate: m.next_payment_due_date,
            category: 'housing',
            source: 'plaid_liabilities'
          });
        }
      });

      // Process Student Loans
      studentLoans.forEach(s => {
        if (s.next_payment_due_date && s.minimum_payment_amount) {
          liabilityBills.push({
            id: `liability_student_${s.account_id}`,
            name: 'Student Loan',
            vendor: 'Student Loan',
            amount: s.minimum_payment_amount,
            nextDueDate: s.next_payment_due_date,
            dueDate: s.next_payment_due_date,
            category: 'loans',
            source: 'plaid_liabilities'
          });
        }
      });
    }

    // Simple merge - BudgetForecastCard handles date-based display
    return [...explicitBills, ...detectedBills, ...liabilityBills];
  }, [bills, hookTransactions, extractPlaidBillsFromTransactions, liabilities, plaidAccounts]);

  const {
    agendaItems, agendaForm, setAgendaForm, addRichAgendaItem, editingItemId,
    resetAgendaForm, groupedAgendaByDate, toggleTodo, deleteTodo, handleEditClick, budgetStatusSummary
  } = useBudgetAgenda(user, selectedMonth, transactions, categories, aiRecommendations, budget);

  const {
    financialHealthScore,
    budgetBurnRate,
    monthlyExpenseRatio,
    spendingVsIncomeData
  } = useFinancialHealth({
    allTransactions: transactions,
    goals: [],
    totalBudget,
    periodSpending,
    categories
  });

  // Safe defaults
  const monthlyTotalSpending = typeof periodSpending === 'number' ? periodSpending : (periodSpending?.spent || 0);
  const budgetBurnRateSafe = budgetBurnRate || { formattedLimit: '$0.00', limit: 0, daily: 0, monthlyBudget: totalBudget || 0, monthlyExpenses: monthlyTotalSpending };
  const budgetStatusSummarySafe = budgetStatusSummary || { total: 0, overBudget: 0, onTrack: 0, underBudget: 0 };
  const healthScore = financialHealthScore?.score || 0;

  const budgetProgress = totalBudget > 0 ? (monthlyTotalSpending / totalBudget) * 100 : 0;

  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  // Calculate Last 7 Days Spending
  const last7DaysSpending = useMemo(() => {
    const today = new Date();
    const sevenDaysAgo = subDays(today, 7);
    return transactions
      .filter(t => {
        const d = new Date(t.date);
        return isAfter(d, sevenDaysAgo) && isBefore(d, today) && (isDebitTransaction(t) || t.amount < 0);
      })
      .reduce((sum, t) => sum + getTransactionAmountAbs(t), 0);
  }, [transactions]);

  // Generate Calendar Data
  const monthlyCalendarData = useMemo(() => {
    const start = startOfMonth(selectedMonth);
    const end = endOfMonth(selectedMonth);
    const days = eachDayOfInterval({ start, end }).map(date => {
      const dayTransactions = transactions.filter(t => isSameDay(new Date(t.date), date));
      const income = dayTransactions.filter(t => !isDebitTransaction(t) && t.amount > 0).reduce((sum, t) => sum + getTransactionAmountAbs(t), 0);
      const expenses = dayTransactions.filter(t => isDebitTransaction(t) || t.amount < 0).reduce((sum, t) => sum + getTransactionAmountAbs(t), 0);
      return {
        date,
        dayNumber: date.getDate(),
        income,
        expenses,
        transactions: dayTransactions
      };
    });

    // Add empty padding days if needed (simple version)
    // This matches the complex logic in previous implementations if required, 
    // but for now we provide the core data structure expected by BudgetCalendar

    // Check if BudgetCalendar expects strict grid with empty cells
    const startDay = start.getDay(); // 0 is Sunday
    const padding = Array(startDay).fill({ isEmpty: true });

    return {
      startDate: start,
      endDate: end,
      days: [...padding, ...days]
    };
  }, [selectedMonth, transactions]);


  // Helper formatting functions
  const formatCategoryName = (name) => {
    if (!name) return 'Other';
    return name.split(/[_ ]+/).map(word => {
      const l = word.toLowerCase();
      return l === 'and' ? '&' : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }).join(' ');
  };

  const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  return (
    <PageWrapper wrapperClassName="!p-0">
      <div className="w-full min-h-screen p-6 space-y-6 bg-[#F8FAFC]">
        <BudgetHeader
          setShowSummaryModal={() => modalState.setShowSummaryModal(true)}
          budgetBurnRate={budgetBurnRateSafe}
          monthlyBudgetPercentage={budgetProgress}
          totalBudget={totalBudget}
          formatCurrency={formatCurrency}
          monthlyTotalSpending={monthlyTotalSpending}
          budgetTrendData={budgetTrendData}
          financialHealthData={financialHealthData}
        />

        {/* Row 1: Top Section (Total, Overview, Categories) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Total Budget, Overview */}
          <div className="lg:col-span-7 grid grid-rows-[auto_1fr] gap-6 h-full">
            <BudgetTotalCard
              totalBudget={totalBudget}
              monthlyTotalSpending={monthlyTotalSpending}
              formatCurrency={formatCurrency}
              budgetTrendData={budgetTrendData}
              financialHealthData={financialHealthData}
            />

            <BudgetFinancialOverview
              monthlyOverviewDonutData={monthlyOverviewDonutData}
              monthlyTotalSpending={monthlyTotalSpending}
              totalBudget={totalBudget}
              formatCurrency={formatCurrency}
              formatCategoryName={formatCategoryName}
            />
          </div>

          {/* Right Column: Categories */}
          <div className="lg:col-span-12 xl:col-span-5 h-full">
            <BudgetCategoryGrid
              budgetCategoriesData={budgetCategoriesData}
              categories={categories}
              totalBudget={totalBudget}
              formatCurrency={formatCurrency}
              formatCategoryName={formatCategoryName}
              handleCategoryDeleted={deleteCategory}
              setShowCategoryDropdown={setShowCategoryDropdown}
              showCategoryDropdown={showCategoryDropdown}
              addCategory={addCategory}
              setShowAIConfig={setShowAIConfig}
              setShowAIModal={setShowAIModal}
              setShowBudgetModal={modalState.setShowBudgetModal}
              setShowGoalForm={modalState.setShowGoalForm}
            />
          </div>
        </div>

        {/* Row 2: Bottom Section (Forecast, Agenda) - 3/10 vs 7/10 Split (1.5/5 vs 3.5/5) */}
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start mt-6">
          {/* Forecast (3/10 width = ~1.5/5) */}
          <div className="lg:col-span-3 h-full">
            <BudgetForecastCard
              budgetBurnRate={budgetBurnRateSafe}
              last7DaysSpending={last7DaysSpending}
              bills={combinedForecastBills}
              formatCurrency={formatCurrency}
            />
          </div>

          {/* Agenda (7/10 width = ~3.5/5) */}
          <div className="lg:col-span-7 h-full">
            <BudgetUnifiedAgenda
              agendaItems={agendaItems}
              toggleTodo={toggleTodo}
              deleteTodo={deleteTodo}
              newTodo={agendaForm.text || ''}
              setNewTodo={(val) => setAgendaForm({ ...agendaForm, text: val })}
              addTodo={(e) => { if (e.key === 'Enter') addRichAgendaItem(); }}
              setShowAgendaModal={() => modalState.setShowAgendaModal(true)}
              budgetStatusSummary={budgetStatusSummarySafe}
              setShowBudgetModal={() => modalState.setShowBudgetModal(true)}
              calendarWeekOffset={calendarWeekOffset}
              setCalendarWeekOffset={setCalendarWeekOffset}
              monthlyCalendarData={monthlyCalendarData}
              formatCurrency={formatCurrency}
              transactions={transactions}
              selectedMonth={selectedMonth}
              formatCategoryName={formatCategoryName}
            />
          </div>
        </div>

        <BudgetModals
          {...modalState}
          user={user}
          isAIGenerating={isAIGenerating}
          handleGenerateAIBudget={handleGenerateAIBudget}
          aiRecommendations={aiRecommendations}
          handleSaveRecommendation={handleSaveRecommendation}
          showAIConfig={showAIConfig}
          setShowAIConfig={setShowAIConfig}
          aiConfig={aiConfig}
          setAiConfig={setAiConfig}
          showAIModal={showAIModal}
          setShowAIModal={setShowAIModal}
          editingRecommendation={editingRecommendation}
          setEditingRecommendation={setEditingRecommendation}
          isEditRecModalOpen={isEditRecModalOpen}
          setIsEditRecModalOpen={setIsEditRecModalOpen}
          goalCategories={goalCategories}
          handleGoalSubmit={handleGoalSubmit}
          goalFormError={goalFormError}
          resetGoalForm={resetGoalForm}
          goalFormData={goalFormData}
          setGoalFormData={setGoalFormData}
          categories={categories}
          budget={budget}
          totalBudget={totalBudget}
          saveBudget={saveBudget}
          handleSaveBudget={saveBudget}
          handleDeleteBudget={deleteBudget}
          handleCategoryAdded={addCategory}
          handleCategoryDeleted={deleteCategory}
          timePeriod={timePeriod}
          lineGraphData={lineGraphData}
          yAxisDomain={yAxisDomain}
          yAxisTicks={yAxisTicks}
          formatCurrency={formatCurrency}
          periodSpending={periodSpending}
          categorySpendingData={categorySpendingData}
          budgetStatusSummary={budgetStatusSummarySafe}
          budgetCategoriesData={budgetCategoriesData}
          selectedMonth={selectedMonth}
          transactions={transactions}
          isTransferTransaction={isTransferTransaction}
          isDebitTransaction={isDebitTransaction}
          getTransactionAmountAbs={getTransactionAmountAbs}
          agendaItems={agendaItems}
          agendaForm={agendaForm}
          setAgendaForm={setAgendaForm}
          addRichAgendaItem={addRichAgendaItem}
          editingItemId={editingItemId}
          groupedAgendaByDate={groupedAgendaByDate}
          toggleTodo={toggleTodo}
          deleteTodo={deleteTodo}
          handleEditClick={handleEditClick}
          formatCategoryName={formatCategoryName}
          showCategoryDropdown={showCategoryDropdown}
          setShowCategoryDropdown={setShowCategoryDropdown}
        />
      </div>
    </PageWrapper>
  );
}
