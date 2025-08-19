import React, { useState, useEffect } from 'react';
import { Transaction } from '../entities';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { CreditCard, ArrowUpRight, ArrowDownRight, Filter } from 'lucide-react';
import { format } from 'date-fns';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  
  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    const data = await Transaction.list('-date');
    setTransactions(data);
  };

  const handleDeductibleChange = async (tx, checked) => {
    await Transaction.update(tx.id, { tax_deductible: checked });
    // Optimistically update UI
    setTransactions(prev => prev.map(t => t.id === tx.id ? { ...t, tax_deductible: checked } : t));
  };

  const categoryColors = {
    food: "bg-orange-100 text-orange-800",
    transport: "bg-blue-100 text-blue-800",
    entertainment: "bg-purple-100 text-purple-800",
    bills: "bg-red-100 text-red-800",
    shopping: "bg-pink-100 text-pink-800",
    health: "bg-green-100 text-green-800",
    education: "bg-yellow-100 text-yellow-800",
    income: "bg-emerald-100 text-emerald-800",
    other: "bg-gray-100 text-gray-800"
  };

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
          <p className="text-gray-600 mt-1">A complete history of your financial activity.</p>
        </div>
        
        <Card className="bg-white shadow-sm border-0">
          <CardHeader>
            <div className="flex justify-between items-center">
                <CardTitle>All Transactions</CardTitle>
                <Button variant="outline"><Filter className="w-4 h-4 mr-2" /> Filter</Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-center">Tax Deductible</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map(tx => (
                  <TableRow key={tx.id}>
                    <TableCell>{format(new Date(tx.date), 'MMM d, yyyy')}</TableCell>
                    <TableCell className="font-medium">{tx.description}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={`${categoryColors[tx.category] || categoryColors.other} capitalize`}>
                        {tx.category}
                      </Badge>
                    </TableCell>
                    <TableCell className={`text-right font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-gray-800'}`}>
                      {tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Checkbox 
                        checked={tx.tax_deductible}
                        onCheckedChange={(checked) => handleDeductibleChange(tx, checked)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
