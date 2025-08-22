import React, { useState, useEffect } from 'react';
import { TransactionService } from '../services/api/transactionService';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ShieldCheck, Download, DollarSign, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

export default function TaxesPage() {
  const [deductibleTx, setDeductibleTx] = useState([]);
  const [timeframe, setTimeframe] = useState('year');

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    const res = await TransactionService.getTransactions({ tax_deductible: true, limit: 100 });
    setDeductibleTx(res?.data || []);
  };

  const totalDeductions = deductibleTx.reduce((sum, tx) => sum + tx.amount, 0);

  const chartData = deductibleTx.reduce((acc, tx) => {
    const category = tx.category;
    const existing = acc.find(item => item.name === category);
    if (existing) {
      existing.amount += tx.amount;
    } else {
      acc.push({ name: category, amount: tx.amount });
    }
    return acc;
  }, []);

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-2">
            <ShieldCheck className="w-8 h-8 text-indigo-600" />
            <h1 className="text-3xl font-bold text-gray-900">Tax Center</h1>
          </div>
          <p className="text-gray-600">Track and manage potential tax deductions effortlessly.</p>
        </motion.div>
        
        <div className="grid md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 bg-white shadow-sm border-0">
                <CardHeader>
                    <CardTitle>Deductions by Category</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                            <XAxis type="number" hide />
                            <YAxis type="category" dataKey="name" width={100} tickLine={false} axisLine={false} tick={{fill: '#6b7280'}}/>
                            <Tooltip cursor={{fill: '#f1f5f9'}} formatter={(value) => `$${value.toFixed(2)}`}/>
                            <Bar dataKey="amount" fill="#4f46e5" radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="bg-white shadow-sm border-0">
                <CardHeader>
                    <CardTitle>Total Deductions</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center h-72">
                    <div className="p-4 bg-green-100 rounded-full mb-4">
                        <DollarSign className="w-12 h-12 text-green-600" />
                    </div>
                    <p className="text-4xl font-bold text-gray-900">${totalDeductions.toFixed(2)}</p>
                    <p className="text-gray-500">Tracked for 2024</p>
                    <Button variant="outline" className="mt-6">
                        <Download className="w-4 h-4 mr-2" />
                        Export Report
                    </Button>
                </CardContent>
            </Card>
        </div>

        <Card className="bg-white shadow-sm border-0">
          <CardHeader>
            <CardTitle>Deductible Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {deductibleTx.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg"><FileText className="w-4 h-4 text-blue-600"/></div>
                    <div>
                      <p className="font-medium">{tx.description}</p>
                      <Badge variant="secondary" className="capitalize">{tx.category}</Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-800">${tx.amount.toFixed(2)}</p>
                    <p className="text-sm text-gray-500">{format(new Date(tx.date), 'MMM d, yyyy')}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
