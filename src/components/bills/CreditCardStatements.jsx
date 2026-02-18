import React from 'react';
import { CreditCard, ExternalLink, TrendingDown, TrendingUp, AlertTriangle, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { format } from 'date-fns';

/**
 * Credit Card Statements section for the Bills page.
 * Shows each CC liability bill with balance, limit, utilization, APR, min payment, and due date.
 * Provides a link to view filtered CC transactions.
 */
export default function CreditCardStatements({ liabilityBills, onViewTransactions }) {
  // Filter only credit card liability bills
  const ccBills = (liabilityBills || []).filter(
    b => b.source === 'plaid_liability' && b.liabilityType === 'credit'
  );

  if (ccBills.length === 0) return null;

  const getUtilization = (balance, limit) => {
    if (!limit || limit <= 0) return null;
    return ((balance / limit) * 100).toFixed(1);
  };

  const getUtilizationColor = (pct) => {
    if (pct === null) return 'text-gray-400';
    if (pct <= 30) return 'text-emerald-600';
    if (pct <= 50) return 'text-amber-500';
    return 'text-red-500';
  };

  const getUtilizationBg = (pct) => {
    if (pct === null) return 'bg-gray-200';
    if (pct <= 30) return 'bg-emerald-500';
    if (pct <= 50) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <Card className="border border-gray-200 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-purple-600" />
            Credit Card Statements
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            className="text-sm gap-1.5"
            onClick={onViewTransactions}
          >
            View All CC Transactions
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {ccBills.map((bill) => {
          const meta = bill.metadata || {};
          const balance = meta.currentBalance || 0;
          const minPayment = meta.minimumPayment || parseFloat(bill.amount) || 0;
          const apr = meta.apr;
          const lastPaymentAmount = meta.lastPaymentAmount || 0;
          const lastPaymentDate = meta.lastPaymentDate;
          const isOverdue = meta.isOverdue || false;
          const dueDate = bill.nextDueDate || bill.dueDate;

          // Try to compute utilization — we may not have the limit from liabilities alone
          // but we know the balance
          const utilPct = null; // limit not available in liability response directly

          return (
            <div
              key={bill.id}
              className="relative rounded-xl border border-gray-100 bg-gradient-to-r from-gray-50 to-white p-4 hover:shadow-md transition-shadow"
            >
              {/* Overdue badge */}
              {isOverdue && (
                <Badge variant="destructive" className="absolute top-3 right-3 text-xs">
                  <AlertTriangle className="h-3 w-3 mr-1" /> Overdue
                </Badge>
              )}

              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                {/* Card icon + name */}
                <div className="flex items-center gap-3 min-w-[180px]">
                  <div className="rounded-lg bg-purple-100 p-2.5">
                    <CreditCard className="h-5 w-5 text-purple-700" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{bill.name}</p>
                    <p className="text-xs text-gray-500">{bill.vendor}</p>
                  </div>
                </div>

                {/* Stats grid */}
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* Balance */}
                  <div className="space-y-0.5">
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-medium">Statement Balance</p>
                    <p className="text-base font-bold text-gray-900">
                      ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>

                  {/* Min Payment */}
                  <div className="space-y-0.5">
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-medium">Min Payment</p>
                    <p className="text-base font-bold text-emerald-700">
                      ${minPayment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>

                  {/* APR */}
                  <div className="space-y-0.5">
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-medium">APR</p>
                    <p className="text-base font-bold text-gray-700">
                      {apr ? `${apr}%` : '—'}
                    </p>
                  </div>

                  {/* Due Date */}
                  <div className="space-y-0.5">
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-medium">Due Date</p>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-gray-400" />
                      <p className="text-sm font-semibold text-gray-800">
                        {dueDate ? format(new Date(dueDate), 'MMM d, yyyy') : '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Last payment info */}
              {lastPaymentAmount > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2 text-xs text-gray-500">
                  <TrendingDown className="h-3.5 w-3.5 text-emerald-500" />
                  Last payment: ${lastPaymentAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  {lastPaymentDate && ` on ${format(new Date(lastPaymentDate), 'MMM d, yyyy')}`}
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
