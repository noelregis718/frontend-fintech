import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Plus, Minus, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

const SplitTransactionModal = ({ 
  isOpen, 
  onClose, 
  transaction, 
  onSplit, 
  loading = false 
}) => {
  const [splits, setSplits] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [errors, setErrors] = useState({});

  // Initialize splits when modal opens
  useEffect(() => {
    if (isOpen && transaction) {
      // Start with 2 splits by default
      const initialSplits = [
        {
          amount: '',
          description: '',
          category: 'Food & Dining',
          notes: ''
        },
        {
          amount: '',
          description: '',
          category: 'Household',
          notes: ''
        }
      ];
      setSplits(initialSplits);
      setTotalAmount(0);
      setErrors({});
    }
  }, [isOpen, transaction]);

  // Calculate total amount whenever splits change
  useEffect(() => {
    const total = splits.reduce((sum, split) => {
      const amount = parseFloat(split.amount) || 0;
      return sum + amount;
    }, 0);
    setTotalAmount(total);
  }, [splits]);

  const addSplit = () => {
    setSplits([...splits, {
      amount: '',
      description: '',
      category: 'Other',
      notes: ''
    }]);
  };

  const removeSplit = (index) => {
    if (splits.length > 1) {
      const newSplits = splits.filter((_, i) => i !== index);
      setSplits(newSplits);
    }
  };

  const updateSplit = (index, field, value) => {
    const newSplits = [...splits];
    newSplits[index] = { ...newSplits[index], [field]: value };
    setSplits(newSplits);
    
    // Clear error for this field
    if (errors[`${index}-${field}`]) {
      const newErrors = { ...errors };
      delete newErrors[`${index}-${field}`];
      setErrors(newErrors);
    }
  };

  const validateSplits = () => {
    const newErrors = {};
    let isValid = true;

    // Check if we have at least 2 splits
    if (splits.length < 2) {
      newErrors.general = 'You must have at least 2 splits';
      isValid = false;
    }

    // Validate each split
    splits.forEach((split, index) => {
      if (!split.amount || parseFloat(split.amount) <= 0) {
        newErrors[`${index}-amount`] = 'Amount must be greater than 0';
        isValid = false;
      }
      
      if (!split.description.trim()) {
        newErrors[`${index}-description`] = 'Description is required';
        isValid = false;
      }
    });

    // Check if total matches original amount
    const originalAmount = parseFloat(transaction?.amount) || 0;
    if (Math.abs(totalAmount - originalAmount) > 0.01) {
      newErrors.total = `Total split amount ($${totalAmount.toFixed(2)}) must equal original amount ($${originalAmount.toFixed(2)})`;
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateSplits()) {
      toast.error('Please fix the errors before submitting');
      return;
    }

    try {
      const splitData = {
        splits: splits.map(split => ({
          amount: parseFloat(split.amount),
          description: split.description.trim(),
          category: split.category,
          notes: split.notes.trim()
        }))
      };

      await onSplit(transaction.id, splitData);
      onClose();
    } catch (error) {
      console.error('Error splitting transaction:', error);
      toast.error('Failed to split transaction. Please try again.');
    }
  };

  const originalAmount = parseFloat(transaction?.amount) || 0;
  const amountDifference = Math.abs(totalAmount - originalAmount);
  const isAmountValid = amountDifference <= 0.01;

  const categories = [
    'Food & Dining',
    'Transportation',
    'Shopping',
    'Entertainment',
    'Bills & Utilities',
    'Healthcare',
    'Education',
    'Travel',
    'Household',
    'Other'
  ];

  if (!transaction) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[95vh] w-[95vw] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Split Transaction</span>
            <Badge variant="outline" className="text-sm">
              ${originalAmount.toFixed(2)}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 flex-1 overflow-y-auto px-1">
          {/* Original Transaction Info */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-blue-900">{transaction.description}</h4>
                  <p className="text-sm text-blue-700">
                    {transaction.merchant && `${transaction.merchant} • `}
                    {new Date(transaction.date).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-blue-900">
                    ${originalAmount.toFixed(2)}
                  </p>
                  <p className="text-sm text-blue-700 capitalize">{transaction.category}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Split Configuration */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Split Configuration</h3>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addSplit}
                  disabled={splits.length >= 10}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Split
                </Button>
                <span className="text-sm text-gray-500">
                  {splits.length} split{splits.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>

            {/* Total Amount Validation */}
            <div className={`p-3 rounded-lg border ${
              isAmountValid 
                ? 'bg-green-50 border-green-200' 
                : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-center gap-2">
                {isAmountValid ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600" />
                )}
                <span className={`font-medium ${
                  isAmountValid ? 'text-green-800' : 'text-red-800'
                }`}>
                  Total Split Amount: ${totalAmount.toFixed(2)}
                </span>
                <span className="text-sm text-gray-600">
                  (Original: ${originalAmount.toFixed(2)})
                </span>
              </div>
              {!isAmountValid && (
                <p className="text-sm text-red-700 mt-1">
                  Amounts must match exactly
                </p>
              )}
            </div>

            {/* Split Forms */}
            <div className="space-y-4">
              {splits.map((split, index) => (
                <Card key={index} className="border-gray-200">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-medium text-gray-900">
                        Split {index + 1}
                      </h4>
                      {splits.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeSplit(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Minus className="w-4 h-4 mr-1" />
                          Remove
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Amount */}
                      <div className="space-y-2">
                        <Label htmlFor={`amount-${index}`}>Amount *</Label>
                        <Input
                          id={`amount-${index}`}
                          type="number"
                          step="0.01"
                          min="0"
                          value={split.amount}
                          onChange={(e) => updateSplit(index, 'amount', e.target.value)}
                          placeholder="0.00"
                          className={errors[`${index}-amount`] ? 'border-red-500' : ''}
                        />
                        {errors[`${index}-amount`] && (
                          <p className="text-sm text-red-600">{errors[`${index}-amount`]}</p>
                        )}
                      </div>

                      {/* Category */}
                      <div className="space-y-2">
                        <Label htmlFor={`category-${index}`}>Category *</Label>
                        <Select
                          value={split.category}
                          onValueChange={(value) => updateSplit(index, 'category', value)}
                        >
                          <SelectTrigger className={errors[`${index}-category`] ? 'border-red-500' : ''}>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem key={category} value={category}>
                                {category}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors[`${index}-category`] && (
                          <p className="text-sm text-red-600">{errors[`${index}-category`]}</p>
                        )}
                      </div>

                      {/* Description */}
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor={`description-${index}`}>Description *</Label>
                        <Input
                          id={`description-${index}`}
                          value={split.description}
                          onChange={(e) => updateSplit(index, 'description', e.target.value)}
                          placeholder="Enter description for this split"
                          className={errors[`${index}-description`] ? 'border-red-500' : ''}
                        />
                        {errors[`${index}-description`] && (
                          <p className="text-sm text-red-600">{errors[`${index}-description`]}</p>
                        )}
                      </div>

                      {/* Notes */}
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor={`notes-${index}`}>Notes (Optional)</Label>
                        <Textarea
                          id={`notes-${index}`}
                          value={split.notes}
                          onChange={(e) => updateSplit(index, 'notes', e.target.value)}
                          placeholder="Additional notes for this split"
                          rows={2}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* General Errors */}
            {errors.general && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{errors.general}</p>
              </div>
            )}

            {errors.total && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{errors.total}</p>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex gap-2 flex-shrink-0 bg-white border-t pt-4">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading || !isAmountValid || splits.length < 2}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {loading ? 'Splitting...' : 'Split Transaction'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SplitTransactionModal;
