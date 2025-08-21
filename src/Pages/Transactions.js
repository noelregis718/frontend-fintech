import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import Pagination from '../components/common/Pagination';
import SkeletonList from '../components/common/SkeletonList';
import { FixedSizeList as List } from 'react-window';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { CreditCard, ArrowUpRight, ArrowDownRight, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { TransactionService } from '../services/api/transactionService';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTransactions } from '../store/slices/transactionSlice';
import { Input } from '../components/ui/input';
import { useDebounce } from '../hooks/useDebounce';

export default function TransactionsPage() {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 400);
  const dispatch = useDispatch();
  const { items: transactions, loading } = useSelector(s => s.transactions);
  React.useEffect(() => { dispatch(fetchTransactions({ search: debounced })); }, [dispatch, debounced]);

  React.useEffect(() => {
    updateFilters({ search: debounced });
  }, [debounced, updateFilters]);

  const handleDeductibleChange = async (tx, checked) => {
    await TransactionService.updateTransaction(tx.id, { tax_deductible: checked });
    dispatch(fetchTransactions({ search: debounced }));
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
        <div className="flex items-end justify-between gap-4 w-full">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
            <p className="text-gray-600 mt-1">A complete history of your financial activity.</p>
          </div>
          <div className="w-64">
            <Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        
        <Card className="bg-white shadow-sm border-0">
          <CardHeader>
            <div className="flex justify-between items-center">
                <CardTitle>All Transactions</CardTitle>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={() => dispatch(fetchTransactions({ page: 1, search: debounced }))}><Filter className="w-4 h-4 mr-2" /> Filter</Button>
                  <Button variant="outline" onClick={() => dispatch(fetchTransactions({ page: 1, search: debounced }))}>Prev</Button>
                  <Button variant="outline" onClick={() => dispatch(fetchTransactions({ page: 2, search: debounced }))}>Next</Button>
                </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <SkeletonList rows={8} />
            ) : (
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
                <List height={400} itemCount={transactions.length} itemSize={56} width={'100%'}>
                  {({ index, style }) => {
                    const tx = transactions[index];
                    return (
                      <TableRow key={tx.id} style={style}>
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
                    );
                  }}
                </List>
              </TableBody>
            </Table>
            )}
            <div className="mt-4">
              <Pagination
                onPrev={() => dispatch(fetchTransactions({ page: 1, search: debounced }))}
                onNext={() => dispatch(fetchTransactions({ page: 2, search: debounced }))}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
