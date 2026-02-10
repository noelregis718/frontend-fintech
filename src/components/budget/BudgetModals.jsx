import React from 'react';
import BudgetAdjustmentModal from './BudgetAdjustmentModal';
import BudgetGraphModal from './BudgetGraphModal';
import BudgetComparisonModal from './BudgetComparisonModal';
import BudgetCategoryBreakdownModal from './BudgetCategoryBreakdownModal';
import BudgetStatusModal from './BudgetStatusModal';
import BudgetGoalModal from './BudgetGoalModal';
import BudgetAIModals from './BudgetAIModals';
import BudgetAgendaDetailsModal from './BudgetAgendaDetailsModal';
import BudgetSummaryModal from './BudgetSummaryModal';

const BudgetModals = ({
    // Modal states
    showBudgetModal, setShowBudgetModal,
    showGraphModal, setShowGraphModal,
    showTopSpendingModal, setShowTopSpendingModal,
    showCategoryBreakdownModal, setShowCategoryBreakdownModal,
    showBudgetStatusModal, setShowBudgetStatusModal,
    showAgendaModal, setShowAgendaModal,
    showSummaryModal, setShowSummaryModal,
    showGoalForm, setShowGoalForm,

    // Data and Handlers
    totalBudget,
    budget,
    categories,
    handleSaveBudget,
    handleDeleteBudget,
    handleCategoryAdded,
    handleCategoryDeleted,
    timePeriod,
    lineGraphData,
    yAxisDomain,
    yAxisTicks,
    formatCurrency,
    periodSpending,
    categorySpendingData,
    budgetStatusSummary,
    budgetCategoriesData,
    selectedMonth,
    transactions,
    isTransferTransaction,
    isDebitTransaction,
    getTransactionAmountAbs,

    // AI related
    aiRecommendations,
    showAIModal, setShowAIModal,
    showAIConfig, setShowAIConfig,
    aiConfig, setAiConfig,
    handleGenerateAIBudget,
    isAIGenerating,
    setEditingRecommendation,
    setIsEditRecModalOpen,
    saveBudget,
    isEditRecModalOpen,
    editingRecommendation,
    handleSaveRecommendation,

    // Agenda related
    agendaItems,
    agendaForm, setAgendaForm,
    addRichAgendaItem,
    editingItemId,
    resetAgendaForm,
    groupedAgendaByDate,
    toggleTodo,
    deleteTodo,
    handleEditClick,
    formatCategoryName,

    // User/Auth
    user,

    // Goal Related
    goalFormData, setGoalFormData,
    handleGoalSubmit,
    goalFormError,
    goalCategories,
    showCategoryDropdown, setShowCategoryDropdown,
    showPriorityDropdown, setShowPriorityDropdown,
    resetGoalForm
}) => {
    return (
        <>
            <BudgetAdjustmentModal
                isOpen={showBudgetModal}
                onClose={() => setShowBudgetModal(false)}
                currentBudget={totalBudget}
                onSaveBudget={handleSaveBudget}
                onDeleteBudget={handleDeleteBudget}
                budgetId={budget?.id || null}
                onAddCategory={handleCategoryAdded}
                onDeleteCategory={handleCategoryDeleted}
            />

            <BudgetGraphModal
                isOpen={showGraphModal}
                onClose={() => setShowGraphModal(false)}
                timePeriod={timePeriod}
                lineGraphData={lineGraphData}
                totalBudget={totalBudget}
                yAxisDomain={yAxisDomain}
                yAxisTicks={yAxisTicks}
                formatCurrency={formatCurrency}
                periodSpending={periodSpending}
            />

            <BudgetComparisonModal
                isOpen={showTopSpendingModal}
                onClose={() => setShowTopSpendingModal(false)}
                categories={categories}
                categorySpendingData={categorySpendingData}
            />

            <BudgetCategoryBreakdownModal
                isOpen={showCategoryBreakdownModal}
                onClose={() => setShowCategoryBreakdownModal(false)}
                categorySpendingData={categorySpendingData}
            />

            <BudgetStatusModal
                isOpen={showBudgetStatusModal}
                onClose={() => setShowBudgetStatusModal(false)}
                budgetStatusSummary={budgetStatusSummary}
                budgetCategoriesData={budgetCategoriesData}
                formatCurrency={formatCurrency}
                selectedMonth={selectedMonth}
                transactions={transactions}
                isTransferTransaction={isTransferTransaction}
                isDebitTransaction={isDebitTransaction}
                getTransactionAmountAbs={getTransactionAmountAbs}
            />

            <BudgetGoalModal
                isOpen={showGoalForm}
                onClose={() => setShowGoalForm(false)}
                goalFormData={goalFormData}
                setGoalFormData={setGoalFormData}
                handleGoalSubmit={handleGoalSubmit}
                goalFormError={goalFormError}
                goalCategories={goalCategories}
                showCategoryDropdown={showCategoryDropdown}
                setShowCategoryDropdown={setShowCategoryDropdown}
                showPriorityDropdown={showPriorityDropdown}
                setShowPriorityDropdown={setShowPriorityDropdown}
                resetGoalForm={resetGoalForm}
            />

            <BudgetAIModals
                showAIModal={showAIModal}
                setShowAIModal={setShowAIModal}
                aiRecommendations={aiRecommendations}
                showAIConfig={showAIConfig}
                setShowAIConfig={setShowAIConfig}
                aiConfig={aiConfig}
                setAiConfig={setAiConfig}
                handleGenerateAIBudget={handleGenerateAIBudget}
                isAIGenerating={isAIGenerating}
                formatCurrency={formatCurrency}
                setEditingRecommendation={setEditingRecommendation}
                setIsEditRecModalOpen={setIsEditRecModalOpen}
                saveBudget={saveBudget}
                isEditRecModalOpen={isEditRecModalOpen}
                editingRecommendation={editingRecommendation}
                handleSaveRecommendation={handleSaveRecommendation}
            />

            <BudgetAgendaDetailsModal
                isOpen={showAgendaModal}
                onClose={() => setShowAgendaModal(false)}
                selectedMonth={selectedMonth}
                agendaItems={agendaItems}
                agendaForm={agendaForm}
                setAgendaForm={setAgendaForm}
                categories={categories}
                aiRecommendations={aiRecommendations}
                addRichAgendaItem={addRichAgendaItem}
                editingItemId={editingItemId}
                resetAgendaForm={resetAgendaForm}
                groupedAgendaByDate={groupedAgendaByDate}
                toggleTodo={toggleTodo}
                deleteTodo={deleteTodo}
                handleEditClick={handleEditClick}
                formatCurrency={formatCurrency}
                formatCategoryName={formatCategoryName}
            />

            <BudgetSummaryModal
                isOpen={showSummaryModal}
                onClose={() => setShowSummaryModal(false)}
                userId={user?.id}
            />
        </>
    );
};

export default BudgetModals;
