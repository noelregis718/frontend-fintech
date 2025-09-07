import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, PiggyBank, X, Edit3 } from 'lucide-react';

function SplitRow({ icon, title, desc, percent, amount, color, onClick }) {
  const colorMap = {
    rose: 'bg-rose-100 text-rose-600',
    emerald: 'bg-emerald-100 text-emerald-600',
    indigo: 'bg-indigo-100 text-indigo-600',
    slate: 'bg-slate-100 text-slate-600',
  };
  const badge = colorMap[color || 'slate'];

  return (
    <div 
      onClick={onClick}
      className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-5 py-4 hover:shadow-lg hover:border-purple-300 transition-all duration-300 cursor-pointer group"
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-8 w-8 items-center justify-center rounded-full ${badge}`}>{icon}</span>
        <div>
          <div className="font-semibold text-gray-900">{title}</div>
          <div className="text-xs text-gray-500 mt-1">{desc}</div>
        </div>
      </div>
      <div className="text-right flex items-center gap-3">
        <div>
          <div className="text-sm font-semibold text-gray-900">{percent}</div>
          <div className="text-xs text-gray-500">{amount}</div>
        </div>
        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <Edit3 className="w-4 h-4 text-purple-600" />
        </div>
      </div>
    </div>
  );
}

function EditModal({ isOpen, onClose, category, allocations, onSave, isSaving }) {
  const [tempValues, setTempValues] = useState({
    percent: allocations[category]?.percent || '0',
    amount: allocations[category]?.amount || '0'
  });

  const handleSave = () => {
    onSave(category, tempValues);
    onClose();
  };

  const handleClose = () => {
    setTempValues({
      percent: allocations[category]?.percent || '0',
      amount: allocations[category]?.amount || '0'
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 transform transition-all duration-300 scale-100">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">Edit Allocation</h3>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Percentage Allocation
            </label>
            <div className="relative">
              <input
                type="number"
                value={tempValues.percent}
                onChange={(e) => setTempValues(prev => ({ ...prev, percent: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-lg font-semibold text-center focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200"
                min="0"
                max="100"
                placeholder="0"
              />
              <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-lg font-semibold text-gray-500">%</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Dollar Amount
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-lg font-semibold text-gray-500">$</span>
              <input
                type="number"
                value={tempValues.amount}
                onChange={(e) => setTempValues(prev => ({ ...prev, amount: e.target.value }))}
                className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-xl text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200"
                min="0"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-8">
          <button
            onClick={handleClose}
            className="flex-1 px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingStep6() {
  const navigate = useNavigate();
  
  // Default allocation values
  const defaultAllocations = {
    bills: { percent: '50', amount: '2500' },
    savings: { percent: '30', amount: '1500' },
    discretionary: { percent: '20', amount: '1000' }
  };

  // State for editable allocation values - load from localStorage or use defaults
  const [allocations, setAllocations] = useState(() => {
    try {
      const saved = localStorage.getItem('ankfin_allocations');
      return saved ? JSON.parse(saved) : defaultAllocations;
    } catch (error) {
      console.error('Error loading allocations from localStorage:', error);
      return defaultAllocations;
    }
  });

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Save allocations to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('ankfin_allocations', JSON.stringify(allocations));
    } catch (error) {
      console.error('Error saving allocations to localStorage:', error);
    }
  }, [allocations]);

  const handleBoxClick = (category) => {
    setSelectedCategory(category);
    setIsModalOpen(true);
  };

  const handleSave = (category, values) => {
    setIsSaving(true);
    
    const newAllocations = {
      ...allocations,
      [category]: values
    };
    setAllocations(newAllocations);
    
    // Also save to localStorage immediately
    try {
      localStorage.setItem('ankfin_allocations', JSON.stringify(newAllocations));
      console.log('Allocations saved successfully:', newAllocations);
    } catch (error) {
      console.error('Error saving allocations to localStorage:', error);
    }
    
    // Reset saving state after a brief delay
    setTimeout(() => {
      setIsSaving(false);
    }, 500);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCategory(null);
  };

  // Function to reset allocations to defaults (useful for testing or reset functionality)
  const resetAllocations = () => {
    setAllocations(defaultAllocations);
    try {
      localStorage.setItem('ankfin_allocations', JSON.stringify(defaultAllocations));
    } catch (error) {
      console.error('Error resetting allocations:', error);
    }
  };

  // Function to get saved allocations (can be used by other components)
  const getSavedAllocations = () => {
    try {
      const saved = localStorage.getItem('ankfin_allocations');
      return saved ? JSON.parse(saved) : defaultAllocations;
    } catch (error) {
      console.error('Error getting saved allocations:', error);
      return defaultAllocations;
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Configure Your Split Engine</h1>
            <p className="text-sm text-gray-500 mt-1">Automatic money sorting</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 6 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '85%'}} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10 text-center">
            <p className="text-gray-600 max-w-3xl mx-auto">
              Every paycheck will be automatically divided into bills, savings, and spending buckets.
            </p>

            {/* Center Logo - Custom split engine logo */}
            <div className="flex items-center justify-center mt-8 mb-6">
              <div className="w-20 h-20 flex items-center justify-center">
                <img 
                  src="/789.png" 
                  alt="Split Engine" 
                  className="w-16 h-16 object-contain"
                />
              </div>
            </div>

            <p className="text-gray-600 mb-8">Configure how your paycheck should be automatically divided. You can adjust these anytime.</p>

            <div className="space-y-4 text-left max-w-3xl mx-auto">
              <SplitRow 
                icon={<CreditCard className="w-5 h-5" />}
                title="Bills & Essentials" 
                desc="Rent, utilities, groceries" 
                percent={`${allocations.bills.percent}%`}
                amount={`$${allocations.bills.amount}`}
                color="rose"
                onClick={() => handleBoxClick('bills')}
              />
              <SplitRow 
                icon={<PiggyBank className="w-5 h-5" />}
                title="Savings & Goals" 
                desc="Emergency fund, goals" 
                percent={`${allocations.savings.percent}%`}
                amount={`$${allocations.savings.amount}`}
                color="emerald"
                onClick={() => handleBoxClick('savings')}
              />
              <SplitRow 
                icon="$" 
                title="Discretionary Spending" 
                desc="Entertainment, dining" 
                percent={`${allocations.discretionary.percent}%`}
                amount={`$${allocations.discretionary.amount}`}
                color="indigo"
                onClick={() => handleBoxClick('discretionary')}
              />
            </div>
          </div>
        </div>

        {/* Edit Modal */}
        <EditModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          category={selectedCategory}
          allocations={allocations}
          onSave={handleSave}
          isSaving={isSaving}
        />

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-5')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
              <button onClick={() => navigate('/app')} className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
            </div>
            <button onClick={() => navigate('/onboarding/step-7')} className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all">
              Continue<span className="ml-2">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


