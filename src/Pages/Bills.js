import React, { useState, useEffect } from "react";
import { Bill, Transaction } from "../entities";
import { InvokeLLM } from "../integrations/Core";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Switch } from "../components/ui/switch";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { 
  Receipt, 
  Zap, 
  Calendar, 
  DollarSign, 
  CheckCircle, 
  Clock,
  AlertTriangle,
  Brain,
  CreditCard,
  Plus,
  Settings,
  ChevronDown
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, addDays } from "date-fns";

export default function Bills() {
  const [bills, setBills] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showFrequencyDropdown, setShowFrequencyDropdown] = useState(false);
  const [formData, setFormData] = useState({
    name: "Electric Bill",
    vendor: "ConEd",
    amount: "89.99",
    due_date: "",
    category: "utilities",
    frequency: "monthly"
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Set bills to empty array to show empty state - only user-created bills will appear
      setBills([]);
      const transactionsData = await Transaction.list('-date', 100);
      setTransactions(transactionsData);
    } catch (error) {
      console.error("Error loading bills data:", error);
    }
  };

  const scanForBills = async () => {
    setIsScanning(true);
    try {
      // AI Bill Detection from transactions
      const result = await InvokeLLM({
        prompt: `Analyze these recent transactions to detect recurring bills:
        ${JSON.stringify(transactions.slice(0, 20))}
        
        Identify recurring payments that look like bills (utilities, subscriptions, rent, etc.).
        Look for patterns in amounts, vendor names, and frequency.
        
        Return detected bills with confidence scores.`,
        response_json_schema: {
          type: "object",
          properties: {
            detected_bills: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  vendor: { type: "string" },
                  amount: { type: "number" },
                  category: { type: "string" },
                  frequency: { type: "string" },
                  confidence: { type: "number" },
                  last_payment_date: { type: "string" }
                }
              }
            }
          }
        }
      });

      // Create detected bills
      for (const detectedBill of result.detected_bills || []) {
        const nextDueDate = addDays(new Date(detectedBill.last_payment_date), 30);
        
        await Bill.create({
          ...detectedBill,
          due_date: format(nextDueDate, 'yyyy-MM-dd'),
          ai_detected: true,
          confidence_score: detectedBill.confidence,
          status: 'pending'
        });
      }

      loadData();
    } catch (error) {
      console.error("Error scanning for bills:", error);
    } finally {
      setIsScanning(false);
    }
  };

  const toggleAutopay = async (billId, enabled) => {
    try {
      console.log('Toggling autopay for bill:', billId, 'to:', enabled);
      
      // Update the bill in local state immediately for better UX
      setBills(prevBills => {
        const updatedBills = prevBills.map(bill => 
          bill.id === billId ? { ...bill, autopay_enabled: enabled } : bill
        );
        console.log('Updated bills state after toggle:', updatedBills);
        return updatedBills;
      });
      
      // Then update in database
      await Bill.update(billId, { autopay_enabled: enabled });
      console.log('Database update completed for bill:', billId);
    } catch (error) {
      console.error("Error updating autopay:", error);
      // Revert the local state change if database update fails
      setBills(prevBills => 
        prevBills.map(bill => 
          bill.id === billId ? { ...bill, autopay_enabled: !enabled } : bill
        )
      );
    }
  };

  // Simple test function to manually toggle autopay
  const testToggle = (billId) => {
    const bill = bills.find(b => b.id === billId);
    if (bill) {
      const newValue = !bill.autopay_enabled;
      console.log('Test toggle for bill:', billId, 'from:', bill.autopay_enabled, 'to:', newValue);
      toggleAutopay(billId, newValue);
    }
  };

  const markAsPaid = async (billId) => {
    try {
      await Bill.update(billId, { 
        status: 'paid',
        last_paid_date: format(new Date(), 'yyyy-MM-dd')
      });
      // Update the bill in local state instead of calling loadData
      setBills(prevBills => 
        prevBills.map(bill => 
          bill.id === billId ? { ...bill, status: 'paid' } : bill
        )
      );
    } catch (error) {
      console.error("Error marking bill as paid:", error);
    }
  };

  const handleAddBill = async (e) => {
    e.preventDefault();
    try {
      const newBill = await Bill.create({
        ...formData,
        amount: parseFloat(formData.amount),
        status: 'pending',
        ai_detected: false,
        autopay_enabled: false // Initialize autopay as disabled
      });
      
      console.log('Created bill:', newBill);
      
      // Ensure the new bill has the autopay_enabled property set
      const billWithAutopay = {
        ...newBill,
        autopay_enabled: false
      };
      
      console.log('Bill with autopay:', billWithAutopay);
      
      // Add the new bill directly to the state
      setBills(prevBills => {
        const updatedBills = [...prevBills, billWithAutopay];
        console.log('Updated bills state:', updatedBills);
        return updatedBills;
      });
      
      setFormData({
        name: "",
        vendor: "",
        amount: "",
        due_date: "",
        category: "utilities",
        frequency: "monthly"
      });
      setShowAddForm(false);
    } catch (error) {
      console.error("Error adding bill:", error);
    }
  };

  const upcomingBills = bills.filter(bill => new Date(bill.due_date) >= new Date() && new Date(bill.due_date) <= addDays(new Date(), 7) && bill.status !== 'paid');
  const totalUpcoming = upcomingBills.reduce((sum, bill) => sum + bill.amount, 0);
  const autopayBills = bills.filter(bill => bill.autopay_enabled).length;

  const categoryColors = {
    utilities: "from-yellow-500 to-orange-500",
    internet: "from-blue-500 to-cyan-500",
    phone: "from-purple-500 to-pink-500",
    insurance: "from-green-500 to-emerald-500",
    rent: "from-red-500 to-pink-500",
    credit_card: "from-indigo-500 to-purple-500",
    subscription: "from-cyan-500 to-blue-500",
    loan: "from-orange-500 to-red-500",
    other: "from-gray-500 to-gray-600"
  };

  const categoryOptions = [
    { value: "utilities", label: "Utilities" },
    { value: "internet", label: "Internet" },
    { value: "phone", label: "Phone" },
    { value: "insurance", label: "Insurance" },
    { value: "rent", label: "Rent" },
    { value: "credit_card", label: "Credit Card" },
    { value: "subscription", label: "Subscription" },
    { value: "loan", label: "Loan" },
    { value: "other", label: "Other" }
  ];

  const frequencyOptions = [
    { value: "weekly", label: "Weekly" },
    { value: "bi_weekly", label: "Bi-weekly" },
    { value: "monthly", label: "Monthly" },
    { value: "quarterly", label: "Quarterly" },
    { value: "annually", label: "Annually" }
  ];

  const handleCategorySelect = (value) => {
    setFormData({...formData, category: value});
    setShowCategoryDropdown(false);
  };

  const handleFrequencySelect = (value) => {
    setFormData({...formData, frequency: value});
    setShowFrequencyDropdown(false);
  };

  const getSelectedCategory = () => {
    return categoryOptions.find(option => option.value === formData.category);
  };

  const getSelectedFrequency = () => {
    return frequencyOptions.find(option => option.value === formData.frequency);
  };

  return (
    <div className="min-h-screen p-6 space-y-6 bg-slate-50">
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Bills & Auto-Pay</h1>
            <p className="text-gray-600 mt-1">AI-powered bill detection and optimal payment scheduling.</p>
          </div>
          <div className="flex gap-3">
            <Button 
              onClick={scanForBills}
              disabled={isScanning}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {isScanning ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600 mr-2" />
                  Scanning...
                </>
              ) : (
                <>
                  <Brain className="w-4 h-4 mr-2" />
                  AI Bill Scan
                </>
              )}
            </Button>
            <Button 
              onClick={() => setShowAddForm(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Bill
            </Button>
          </div>
        </motion.div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Due in 7 Days</p>
                    <p className="text-3xl font-bold text-gray-800">$0</p>
                    <p className="text-sm text-gray-500">0 bills</p>
                  </div>
                  <div className="p-3 bg-orange-100 text-orange-600 rounded-lg">
                    <Calendar className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">On Autopay</p>
                    <p className="text-3xl font-bold text-gray-800">0</p>
                    <p className="text-sm text-green-600">AI optimized</p>
                  </div>
                  <div className="p-3 bg-green-100 text-green-600 rounded-lg">
                    <Zap className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Monthly Total</p>
                    <p className="text-3xl font-bold text-gray-800">$0</p>
                    <p className="text-sm text-gray-500">All recurring</p>
                  </div>
                  <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
                    <Receipt className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Add Bill Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="border-0 shadow-lg bg-white">
                <CardHeader>
                  <CardTitle>Add New Bill</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddBill} className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Bill Name</Label>
                                             <Input
                         id="name"
                         value={formData.name}
                         onChange={(e) => setFormData({...formData, name: e.target.value})}
                         placeholder="Electric Bill"
                         className="bg-gray-100 border-gray-200 focus:border-gray-400 focus:ring-gray-400"
                         required
                       />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="vendor">Vendor</Label>
                                             <Input
                         id="vendor"
                         value={formData.vendor}
                         onChange={(e) => setFormData({...formData, vendor: e.target.value})}
                         placeholder="ConEd"
                         className="bg-gray-100 border-gray-200 focus:border-gray-400 focus:ring-gray-400"
                         required
                       />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="amount">Amount</Label>
                                             <Input
                         id="amount"
                         type="number"
                         value={formData.amount}
                         onChange={(e) => setFormData({...formData, amount: e.target.value})}
                         placeholder="89.99"
                         className="bg-gray-100 border-gray-200 focus:border-gray-400 focus:ring-gray-400"
                         required
                       />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="due_date">Due Date</Label>
                                             <Input
                         id="due_date"
                         type="date"
                         value={formData.due_date}
                         onChange={(e) => setFormData({...formData, due_date: e.target.value})}
                         className="bg-gray-100 border-gray-200 focus:border-gray-400 focus:ring-gray-400"
                         required
                       />
                    </div>

                                         <div className="space-y-2">
                       <Label htmlFor="category">Category</Label>
                       <div className="relative">
                         <button
                           type="button"
                           onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                           className="w-full flex items-center justify-between px-3 py-2 bg-gray-100 border border-gray-200 rounded-md text-left text-sm focus:outline-none focus:border-gray-400 focus:ring-1 focus:ring-gray-400"
                         >
                           <span className="text-gray-900">{getSelectedCategory()?.label}</span>
                           <ChevronDown className="w-4 h-4 text-gray-500" />
                         </button>
                         
                         {showCategoryDropdown && (
                           <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                             {categoryOptions.map((option) => (
                               <button
                                 key={option.value}
                                 type="button"
                                 onClick={() => handleCategorySelect(option.value)}
                                 className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 ${
                                   formData.category === option.value ? 'bg-gray-100 text-gray-900' : 'text-gray-700'
                                 }`}
                               >
                                 {option.label}
                               </button>
                             ))}
                           </div>
                         )}
                       </div>
                     </div>

                                         <div className="space-y-2">
                       <Label htmlFor="frequency">Frequency</Label>
                       <div className="relative">
                         <button
                           type="button"
                           onClick={() => setShowFrequencyDropdown(!showFrequencyDropdown)}
                           className="w-full flex items-center justify-between px-3 py-2 bg-gray-100 border border-gray-200 rounded-md text-left text-sm focus:outline-none focus:border-gray-400 focus:ring-1 focus:ring-gray-400"
                         >
                           <span className="text-gray-900">{getSelectedFrequency()?.label}</span>
                           <ChevronDown className="w-4 h-4 text-gray-500" />
                         </button>
                         
                         {showFrequencyDropdown && (
                           <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                             {frequencyOptions.map((option) => (
                               <button
                                 key={option.value}
                                 type="button"
                                 onClick={() => handleFrequencySelect(option.value)}
                                 className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 ${
                                   formData.frequency === option.value ? 'bg-gray-100 text-gray-900' : 'text-gray-700'
                                 }`}
                               >
                                 {option.label}
                               </button>
                             ))}
                           </div>
                         )}
                       </div>
                     </div>

                    <div className="md:col-span-2 lg:col-span-3 flex gap-3 justify-end">
                      <Button type="button" onClick={() => setShowAddForm(false)} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                        Cancel
                      </Button>
                      <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                        Add Bill
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bills List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="border-0 shadow-sm bg-white">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Receipt className="w-6 h-6 text-gray-700" />
                  <span className="text-xl font-bold text-gray-800">Your Bills ({bills.length})</span>
                </div>
                <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-800 hover:bg-slate-100">
                  <Settings className="w-5 h-5" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <AnimatePresence>
                {bills.map((bill, index) => (
                                     <motion.div
                     key={bill.id}
                     initial={{ opacity: 0, y: 20 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, y: -20 }}
                     transition={{ delay: index * 0.05 }}
                     className={`group p-4 rounded-lg border transition-all duration-200 ${
                       bill.status === 'paid' 
                         ? 'bg-green-50 border-green-200 hover:bg-green-100' 
                         : 'hover:bg-slate-50'
                     }`}
                   >
                                         <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                       <div className="flex items-center gap-4 flex-1">
                          <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                           <DollarSign className="w-5 h-5" />
                         </div>
                         
                         <div className="space-y-1">
                           <div className="flex items-center gap-2">
                             <h4 className="font-semibold text-gray-800">{bill.name}</h4>
                           </div>
                           
                           <div className="flex items-center gap-4 text-sm text-gray-500">
                             <span>{bill.vendor}</span>
                             <span className="flex items-center gap-1.5">
                               <Calendar className="w-3 h-3" />
                               Due {format(new Date(bill.due_date), "MMM d, yyyy")}
                             </span>
                           </div>
                         </div>
                       </div>

                       <div className="flex items-center gap-4 sm:gap-6 w-full sm:w-auto">
                                                   <div className="text-left sm:text-right flex-1">
                            <p className="font-bold text-gray-800 text-lg">
                              ${bill.amount?.toLocaleString()}
                            </p>
                            <Badge 
                              variant="secondary" 
                              className={`text-xs capitalize ${
                                bill.status === 'paid' 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
                              {bill.status === 'paid' ? 'Paid' : 'Pending'}
                            </Badge>
                          </div>

                                                   <div className="flex items-center gap-2">
                            <Switch
                              id={`autopay-${bill.id}`}
                              checked={Boolean(bill.autopay_enabled)}
                              onCheckedChange={(checked) => {
                                console.log('Switch clicked for bill:', bill.id, 'new value:', checked);
                                toggleAutopay(bill.id, checked);
                              }}
                              className="data-[state=checked]:bg-blue-500 data-[state=unchecked]:bg-gray-300 [&>span]:bg-white"
                            />
                            <Label htmlFor={`autopay-${bill.id}`} className="text-sm text-gray-600">Autopay</Label>
                            <button 
                              onClick={() => testToggle(bill.id)}
                              className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded"
                            >
                              Test
                            </button>
                          </div>
                           
                         {bill.status !== 'paid' && (
                           <Button
                             size="sm"
                             onClick={() => markAsPaid(bill.id)}
                             className="bg-yellow-500 hover:bg-yellow-600 text-black"
                           >
                             Mark Paid
                           </Button>
                         )}
                       </div>
                     </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {bills.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg bg-white">
                  <Receipt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-700 mb-2">No Bills Found</h3>
                  <p className="text-gray-500 mb-6">
                    Add bills manually or let our AI detect them from your transactions.
                  </p>
                  <Button 
                    onClick={scanForBills}
                    className="bg-violet-600 hover:bg-violet-700 text-white"
                  >
                    <Brain className="w-4 h-4 mr-2" />
                    Start AI Bill Scan
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
