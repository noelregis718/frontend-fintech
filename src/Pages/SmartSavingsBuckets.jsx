import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Wallet, Target, Zap, Shield, Plus, X, DollarSign, Check, AlertTriangle, Plane, Home, Car, GraduationCap, Umbrella, ChevronDown, Lock, ArrowUp, ArrowDown, Unlock, PiggyBank, Crosshair, Sparkles } from 'lucide-react';
import { useAuth } from '../services/auth/AuthContext';

export default function SmartSavingsBuckets() {
  const { user } = useAuth();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showWithdrawalDropdown, setShowWithdrawalDropdown] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('emergency-fund');
  const [selectedWithdrawal, setSelectedWithdrawal] = useState('goal-based-lock');
  const [buckets, setBuckets] = useState([]);
  const [formData, setFormData] = useState({
    bucketName: 'Fund-1',
    targetAmount: '1000',
    autoContribution: '250',
    description: 'For unexpected expenses...'
  });

  const handleCreateBucket = () => {
    setShowCreateForm(true);
  };

  const handleCloseForm = () => {
    setShowCreateForm(false);
  };

  const handleCategorySelect = (value) => {
    setSelectedCategory(value);
    setShowCategoryDropdown(false);
  };

  const handleWithdrawalSelect = (value) => {
    setSelectedWithdrawal(value);
    setShowWithdrawalDropdown(false);
  };

  const handleFormSubmit = () => {
    const newBucket = {
      id: Date.now(),
      name: formData.bucketName,
      category: getSelectedCategory(),
      targetAmount: parseFloat(formData.targetAmount),
      currentBalance: 0,
      autoContribution: parseFloat(formData.autoContribution),
      withdrawalRestriction: getSelectedWithdrawal(),
      description: formData.description,
      isActive: false
    };
    setBuckets(prev => [...prev, newBucket]);
    setShowCreateForm(false);
  };

  const handleToggleBucket = (bucketId) => {
    setBuckets(prev => prev.map(bucket => 
      bucket.id === bucketId 
        ? { ...bucket, isActive: !bucket.isActive }
        : bucket
    ));
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const categoryOptions = [
    { value: 'general-savings', label: 'General Savings', icon: DollarSign, iconColor: 'text-yellow-600' },
    { value: 'emergency-fund', label: 'Emergency Fund', icon: AlertTriangle, iconColor: 'text-red-500' },
    { value: 'vacation', label: 'Vacation', icon: Plane, iconColor: 'text-blue-500' },
    { value: 'house-down-payment', label: 'House Down Payment', icon: Home, iconColor: 'text-brown-600' },
    { value: 'car-purchase', label: 'Car Purchase', icon: Car, iconColor: 'text-red-500' },
    { value: 'education', label: 'Education', icon: GraduationCap, iconColor: 'text-purple-500' },
    { value: 'retirement', label: 'Retirement', icon: Umbrella, iconColor: 'text-red-500' }
  ];

  const getSelectedCategory = () => {
    return categoryOptions.find(option => option.value === selectedCategory);
  };

  const withdrawalOptions = [
    { value: 'no-restrictions', label: 'No Restrictions' },
    { value: 'time-lock-6months', label: 'Time Lock (6 months)' },
    { value: 'goal-based-lock', label: 'Goal-Based Lock' },
    { value: 'emergency-access-only', label: 'Emergency Access Only' }
  ];

  const getSelectedWithdrawal = () => {
    return withdrawalOptions.find(option => option.value === selectedWithdrawal);
  };

  return (
    <div className="p-6 bg-[#f2ebfa] min-h-screen">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-0"
      >
        <div>
          <h1 className="text-lg font-bold text-gray-900 mb-1">
            Goal Buckets
          </h1>
          <p className="text-gray-600 text-sm mb-0">
            Create and manage savings buckets to reach your financial goals.
          </p>
        </div>
      </motion.div>

      {/* Header Section */}
      <div className="flex justify-end items-start mb-8 mt-6">
        <div className="flex items-center gap-3">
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
            <Badge variant="outline" className="border-green-200 bg-white text-green-700 px-3 py-1 hover:bg-green-50 hover:border-green-300 hover:text-green-800 transition-all duration-200 focus:outline-none focus:ring-0">
              <Shield className="w-3 h-3 mr-1" />
              FDIC Insured
            </Badge>
          </motion.div>
          <Button 
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-4 py-2 rounded-lg"
            onClick={handleCreateBucket}
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Bucket
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Total Saved Card */}
        <motion.div
          whileHover={{ 
            scale: 1.02,
            boxShadow: "0 8px 25px rgba(34, 197, 94, 0.15)"
          }}
          transition={{ 
            duration: 0.2,
            ease: "easeInOut"
          }}
          className="cursor-pointer relative rounded-2xl overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-green-400/85 via-green-300/65 to-white/92 rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-green-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-green-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-green-300/50 shadow-[0_18px_45px_rgba(34,197,94,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
          
          <Card className="relative z-10 p-6 bg-transparent border-0 shadow-none rounded-2xl">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-700 mb-1 font-medium">Total Saved</p>
                <p className="text-2xl font-bold text-gray-900">$0</p>
                <p className="text-sm text-gray-600 mt-1">0 active goals</p>
              </div>
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <PiggyBank className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Total Target Card */}
        <motion.div
          whileHover={{ 
            scale: 1.02,
            boxShadow: "0 8px 25px rgba(147, 51, 234, 0.15)"
          }}
          transition={{ 
            duration: 0.2,
            ease: "easeInOut"
          }}
          className="cursor-pointer relative rounded-2xl overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
          
          <Card className="relative z-10 p-6 bg-transparent border-0 shadow-none rounded-2xl">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-700 mb-1 font-medium">Total Target</p>
                <p className="text-2xl font-bold text-gray-900">$0</p>
                <p className="text-sm text-gray-600 mt-1">0% complete</p>
              </div>
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Crosshair className="w-5 h-5 text-purple-600" />
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Monthly Auto-Save Card */}
        <motion.div
          whileHover={{ 
            scale: 1.02,
            boxShadow: "0 8px 25px rgba(59, 130, 246, 0.15)"
          }}
          transition={{ 
            duration: 0.2,
            ease: "easeInOut"
          }}
          className="cursor-pointer relative rounded-2xl overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-blue-400/85 via-blue-300/65 to-white/92 rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-blue-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-blue-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-blue-300/50 shadow-[0_18px_45px_rgba(59,130,246,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
          
          <Card className="relative z-10 p-6 bg-transparent border-0 shadow-none rounded-2xl">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-700 mb-1 font-medium">Monthly Auto-Save</p>
                <p className="text-2xl font-bold text-gray-900">$0</p>
                <p className="text-sm text-gray-600 mt-1">AI optimized</p>
              </div>
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Create Bucket Form - Inline */}
      {showCreateForm && (
        <div className="mb-8 relative rounded-2xl overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
          
        <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-2xl">
          {/* Form Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200/70">
            <div className="flex items-center gap-3">
              <Wallet className="w-6 h-6 text-purple-600" />
              <h2 className="text-xl font-bold text-gray-900">Create New Savings Bucket</h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCloseForm}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Form Content */}
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Bucket Name */}
              <div className="space-y-2">
                <Label htmlFor="bucketName" className="text-sm font-medium text-gray-700">
                  Bucket Name
                </Label>
                                 <Input
                   id="bucketName"
                   value={formData.bucketName}
                   onChange={(e) => handleInputChange('bucketName', e.target.value)}
                   className="bg-white border-gray-200 focus:border-gray-400 focus:ring-gray-400"
                 />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category" className="text-sm font-medium text-gray-700">
                  Category
                </Label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                    className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:border-gray-400 focus:ring-gray-400"
                  >
                                         <div className="flex items-center gap-2">
                       {getSelectedCategory() && (
                         <>
                           {React.createElement(getSelectedCategory().icon, { 
                             className: `w-4 h-4 ${getSelectedCategory().iconColor}` 
                           })}
                           <span>{getSelectedCategory().label}</span>
                         </>
                       )}
                     </div>
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </button>
                  
                  {showCategoryDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                      {categoryOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleCategorySelect(option.value)}
                          className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${
                            selectedCategory === option.value ? 'bg-yellow-100' : 'bg-white'
                          }`}
                        >
                                                   <div className="flex items-center gap-2">
                           {React.createElement(option.icon, { 
                             className: `w-4 h-4 ${option.iconColor}` 
                           })}
                           <span>{option.label}</span>
                         </div>
                          {selectedCategory === option.value && (
                            <Check className="w-4 h-4 text-black" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Target Amount */}
              <div className="space-y-2">
                <Label htmlFor="targetAmount" className="text-sm font-medium text-gray-700">
                  Target Amount ($)
                </Label>
                                 <Input
                   id="targetAmount"
                   value={formData.targetAmount}
                   onChange={(e) => handleInputChange('targetAmount', e.target.value)}
                   className="bg-white border-gray-200 focus:border-gray-400 focus:ring-gray-400"
                 />
              </div>

              {/* Auto-Contribution */}
              <div className="space-y-2">
                <Label htmlFor="autoContribution" className="text-sm font-medium text-gray-700">
                  Auto-Contribution per Paycheck ($)
                </Label>
                                 <Input
                   id="autoContribution"
                   value={formData.autoContribution}
                   onChange={(e) => handleInputChange('autoContribution', e.target.value)}
                   className="bg-white border-gray-200 focus:border-gray-400 focus:ring-gray-400"
                 />
              </div>

              {/* Withdrawal Restrictions */}
              <div className="space-y-2">
                <Label htmlFor="withdrawalRestrictions" className="text-sm font-medium text-gray-700">
                  Withdrawal Restrictions
                </Label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowWithdrawalDropdown(!showWithdrawalDropdown)}
                    className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:border-gray-400 focus:ring-gray-400"
                  >
                    <span className={selectedWithdrawal === 'no-restrictions' ? 'text-blue-600' : 'text-gray-900'}>
                      {getSelectedWithdrawal()?.label}
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </button>
                  
                  {showWithdrawalDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                      {withdrawalOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleWithdrawalSelect(option.value)}
                          className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${
                            selectedWithdrawal === option.value ? 'bg-blue-50' : 'bg-white'
                          }`}
                        >
                          <span className={selectedWithdrawal === option.value ? 'text-blue-600' : 'text-gray-900'}>
                            {option.label}
                          </span>
                          {selectedWithdrawal === option.value && (
                            <Check className="w-4 h-4 text-black" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-medium text-gray-700">
                  Description (Optional)
                </Label>
                                 <Textarea
                   id="description"
                   value={formData.description}
                   onChange={(e) => handleInputChange('description', e.target.value)}
                   className="bg-white border-gray-200 focus:border-gray-400 focus:ring-gray-400"
                   rows={3}
                 />
              </div>
            </div>

            {/* Form Footer */}
            <div className="flex justify-end gap-3 mt-8 pt-6 border-t">
              <Button
                variant="outline"
                onClick={handleCloseForm}
                className="bg-white hover:bg-gray-50 text-gray-700 border-gray-300"
              >
                Cancel
              </Button>
                             <Button 
                 className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
                 onClick={handleFormSubmit}
               >
                 Create Bucket
               </Button>
            </div>
          </div>
        </Card>
        </div>
      )}

             {/* Buckets Display */}
       {!showCreateForm && buckets.length > 0 && (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
           {buckets.map((bucket) => (
             <div key={bucket.id} className="relative rounded-2xl overflow-hidden">
               <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
               <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
               
             <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-2xl p-6">
               {/* Header */}
               <div className="flex justify-between items-start mb-4">
                 <div className="flex items-center gap-3">
                   {React.createElement(bucket.category.icon, { 
                     className: `w-6 h-6 ${bucket.category.iconColor}` 
                   })}
                   <div>
                     <h3 className="text-lg font-bold text-gray-900">{bucket.name}</h3>
                     <Badge className={`text-xs px-2 py-1 ${
                       bucket.category.value === 'vacation' 
                         ? 'bg-blue-100 text-blue-700 border-blue-200' 
                         : 'bg-red-100 text-red-700 border-red-200'
                     }`}>
                       {bucket.category.label}
                     </Badge>
                   </div>
                 </div>
                                   <div className="flex items-center gap-3">
                    <div className="flex items-center">
                                             <button
                         onClick={() => handleToggleBucket(bucket.id)}
                                                   className={`w-10 h-6 rounded-full transition-colors ${bucket.isActive ? 'bg-blue-500' : 'bg-gray-300'}`}
                       >
                                                   <div className={`w-6 h-6 bg-white rounded-full transition-transform ${bucket.isActive ? 'translate-x-4' : 'translate-x-0'} mt-0 shadow-sm`}></div>
                       </button>
                    </div>
                    {bucket.isActive ? (
                      <Lock className="w-4 h-4 text-gray-600" />
                    ) : (
                      <Unlock className="w-4 h-4 text-green-500" />
                    )}
                  </div>
               </div>

               {/* Progress */}
               <div className="flex items-center gap-3 mb-4">
                 <span className="text-sm text-gray-600">Progress</span>
                 <div className="flex-1 bg-gray-200 rounded-full h-2">
                   <div className="bg-blue-500 h-2 rounded-full" style={{ width: '0%' }}></div>
                 </div>
                 <span className="text-sm text-gray-600">0%</span>
               </div>

               {/* Balance and Target Cards */}
               <div className="grid grid-cols-2 gap-4 mb-4">
                 <div className="bg-gray-100 rounded-lg p-3">
                   <p className="text-sm text-gray-600 mb-1">Current Balance</p>
                   <p className="text-xl font-bold text-gray-900">${bucket.currentBalance}</p>
                 </div>
                 <div className="bg-gray-100 rounded-lg p-3">
                   <p className="text-sm text-gray-600 mb-1">Target</p>
                   <p className="text-xl font-bold text-gray-900">${bucket.targetAmount.toLocaleString()}</p>
                 </div>
               </div>

               {/* Details */}
               <div className="space-y-2 mb-4">
                 <div className="flex justify-between">
                   <span className="text-sm text-gray-600">Remaining</span>
                   <span className="text-sm font-medium text-gray-900">${bucket.targetAmount.toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between">
                   <span className="text-sm text-gray-600">Auto-Save</span>
                   <span className="text-sm font-medium text-green-600">${bucket.autoContribution}/paycheck</span>
                 </div>
               </div>

               {/* Goal-Based Lock Feature */}
               {bucket.withdrawalRestriction.value === 'goal-based-lock' && (
                 <div className="border border-orange-300 rounded-lg p-3 mb-4 bg-orange-50">
                   <div className="flex items-center gap-2">
                     <Shield className="w-4 h-4 text-orange-500" />
                     <span className="text-sm font-medium text-orange-700">Goal-Based Lock</span>
                   </div>
                 </div>
               )}

                               {/* Action Buttons */}
                                 <div className="flex gap-3">
                   <Button className="flex-1 bg-gray-400 hover:bg-gray-500 text-white">
                     <ArrowUp className="w-4 h-4 mr-2" />
                     Add Money
                   </Button>
                   <Button 
                     className={`flex-1 ${
                       bucket.isActive 
                         ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                         : 'bg-gray-400 hover:bg-gray-500 text-white'
                     }`}
                     disabled={bucket.isActive}
                   >
                     <ArrowDown className="w-4 h-4 mr-2" />
                     Withdraw
                   </Button>
                 </div>
             </Card>
             </div>
           ))}
         </div>
       )}

       {/* Empty State - Only show when form is not visible and no buckets */}
       {!showCreateForm && buckets.length === 0 && (
        <div className="relative rounded-2xl overflow-hidden p-12 text-center">
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
          
          <div className="max-w-md mx-auto relative z-10">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              No Savings Buckets Yet
            </h3>
            <p className="text-gray-600 mb-6">
              Create your first savings bucket to start building wealth with AI-powered automation.
            </p>
            <Button 
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-6 py-3 rounded-lg"
              onClick={handleCreateBucket}
            >
              Create Your First Bucket
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
