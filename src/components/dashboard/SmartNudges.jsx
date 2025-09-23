import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import apiClient from '../../services/api/apiClient';
import { TransactionService } from '../../services/api/transactionService';
import toast from 'react-hot-toast';
import { 
  Gift, 
  Star, 
  Zap,
  DollarSign,
  Calendar,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  Info,
  X
} from "lucide-react";

export default function SmartNudges() {
  const [txLoading, setTxLoading] = React.useState(false);
  const [txError, setTxError] = React.useState(null);
  const [transactions, setTransactions] = React.useState([]);
  const [showAll, setShowAll] = React.useState(false);
  const [showCreate, setShowCreate] = React.useState(false);
  const [createLoading, setCreateLoading] = React.useState(false);
  const [analytics, setAnalytics] = React.useState(null);
  // Popup-specific state
  const [popupPeriod, setPopupPeriod] = React.useState('week');
  const [popupAnalytics, setPopupAnalytics] = React.useState(null);
  const [popupSpending, setPopupSpending] = React.useState(null);
  const [popupDuplicates, setPopupDuplicates] = React.useState(null);
  const [bulkCategory, setBulkCategory] = React.useState('Clothes');
  const [bulkLoading, setBulkLoading] = React.useState(false);
  const [aiLoading, setAiLoading] = React.useState(false);
  const [popupSelected, setPopupSelected] = React.useState(null);
  const [popupSelectedLoading, setPopupSelectedLoading] = React.useState(false);
  const [showEditModal, setShowEditModal] = React.useState(false);
  const [popupEditLoading, setPopupEditLoading] = React.useState(false);
  const [popupEditForm, setPopupEditForm] = React.useState({ amount: '', description: '', merchant: '', category: '' });
  const [popupTxLoading, setPopupTxLoading] = React.useState(false);
  const [popupTransactions, setPopupTransactions] = React.useState([]);

  const fetchAnalytics = React.useCallback(async () => {
    try {
      const res = await TransactionService.getAnalytics('month');
      const data = res?.data || res; // support { success, data }
      setAnalytics(data || null);
    } catch (e) {
      // keep silent in UI; analytics is optional
      setAnalytics(null);
    }
  }, []);
  const loadTransactionDetails = React.useCallback(async (id) => {
    if (!id) return;
    try {
      setPopupSelectedLoading(true);
      const res = await TransactionService.getTransactionById(id);
      const data = res?.data?.data || res?.data || res;
      setPopupSelected(data || null);
      if (data) {
        setPopupEditForm({ amount: Number(data.amount || 0), description: data.description || '', merchant: data.merchant || '', category: data.category || '' });
        setShowEditModal(true);
      }
    } catch (e) {
      setPopupSelected(null);
    } finally {
      setPopupSelectedLoading(false);
    }
  }, []);

  const computeRange = (period) => {
    const now = new Date();
    let start;
    if (period === 'week') {
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (period === 'quarter') {
      start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    } else if (period === 'year') {
      start = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    } else {
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    return { start: start.toISOString(), end: now.toISOString() };
  };

  const fetchPopupData = React.useCallback(async (period = 'week') => {
    setPopupPeriod(period);
    try {
      // Try analytics endpoint; if it fails, fallback to computing from transactions
      let data = null;
      try {
        const res = await TransactionService.getAnalytics(period);
        data = res?.data || res;
        setPopupAnalytics(data || null);
      } catch {
        setPopupAnalytics(null);
      }
      // Spending by category (uses explicit date range from image params)
      try {
        const rangeForSpending = data?.dateRange || computeRange(period);
        // Endpoint expects period to be 'month' (per Swagger). We'll always send 'month'
        // and control the actual range via start/end to avoid validation errors.
        const sres = await TransactionService.getSpendingByCategory({
          period: 'month',
          startDate: rangeForSpending.start,
          endDate: rangeForSpending.end,
        });
        const sbc = sres?.data || sres || {};
        const normalized = {
          ...sbc,
          totalSpending: sbc.totalSpending ?? 0,
          period: {
            start: rangeForSpending.start,
            end: rangeForSpending.end,
            type: period,
          },
          categories: Array.isArray(sbc.categories) ? sbc.categories : [],
          summary: sbc.summary || { transactionCount: 0, averageTransaction: 0, topCategory: null }
        };
        setPopupSpending(normalized);
      } catch {
        setPopupSpending(null);
      }
      const range = data?.dateRange || computeRange(period);
      const start = range?.start;
      const end = range?.end;
      setPopupTxLoading(true);
      try {
        const qs = start && end ? `?limit=100&offset=0&startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}&sortBy=date&sortOrder=desc` : `?limit=100&offset=0`;
        const txRes = await apiClient.get(`/transactions${qs}`);
        const list = txRes?.data?.data?.transactions || txRes?.data?.transactions || [];
        setPopupTransactions(Array.isArray(list) ? list : []);
        // If analytics missing, compute simple stats from transactions
        if (!data) {
          const totals = (Array.isArray(list) ? list : []).reduce((acc, t) => {
            const amt = Number(t.amount) || 0;
            const type = (t.type || '').toLowerCase();
            if (type === 'income' || type === 'credit') acc.totalIncome += amt;
            else if (type === 'expense' || type === 'debit') acc.totalExpenses += amt;
            acc.totalTransactions += 1;
            return acc;
          }, { totalTransactions: 0, totalIncome: 0, totalExpenses: 0 });
          const net = totals.totalIncome - totals.totalExpenses;
          setPopupAnalytics({ period, dateRange: range, statistics: { ...totals, netCashFlow: net, avgTransaction: totals.totalTransactions ? ( (totals.totalIncome + totals.totalExpenses) / totals.totalTransactions) : 0, aiCategorized: 0, aiCategorizedPercentage: 0 } });
        }
      } finally {
        setPopupTxLoading(false);
      }
      // Load duplicates with default options
      try {
        const dres = await TransactionService.getDuplicates({ days: 3, amountTolerance: 0.01 });
        setPopupDuplicates(dres?.data || dres);
      } catch {
        setPopupDuplicates(null);
      }
    } catch (e) {
      setPopupAnalytics(null);
      setPopupTransactions([]);
    }
  }, []);
  const [createForm, setCreateForm] = React.useState({
    amount: 10,
    description: 'T-Shirt',
    merchant: 'Walmart',
    category: 'Clothes',
    type: 'credit',
    date: new Date().toISOString().slice(0,10)
  });

  const fetchTransactions = React.useCallback(async () => {
    setTxLoading(true);
    setTxError(null);
    try {
      // Prefer sorting by date; backend rejects unknown sortBy values
      let endpoint = '/transactions?limit=50&offset=0&sortBy=date&sortOrder=desc';
      let res;
      try {
        res = await apiClient.get(endpoint);
      } catch (err) {
        // Fallback to a minimal query if server validation fails
        endpoint = '/transactions?limit=50&offset=0';
        res = await apiClient.get(endpoint);
      }
      const list = res?.data?.data?.transactions || res?.data?.transactions || [];
      setTransactions(Array.isArray(list) ? list : []);
    } catch (err) {
      setTxError(err?.response?.data?.message || err?.message || 'Failed to load transactions');
      setTransactions([]);
    } finally {
      setTxLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchTransactions();
    fetchAnalytics();
  }, [fetchTransactions, fetchAnalytics]);

  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-600" />
            <span className="text-base font-bold text-gray-800 whitespace-nowrap">Transactions</span>
          </div>
          <div className="flex items-center">
            <button onClick={() => { setShowAll(true); fetchPopupData('week'); }} title="Know more"
              className="text-xs text-gray-600 hover:text-indigo-600 focus:outline-none inline-flex items-center gap-1">
              <Info className="w-4 h-4" /> Know More
            </button>
            <span className="mx-2 text-gray-300">|</span>
            <button onClick={() => setShowCreate(true)} title="Add transaction"
              className="text-xs text-gray-600 hover:text-indigo-600 focus:outline-none inline-flex items-center gap-1">
              + Add
            </button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Analytics summary */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Total Transactions</p>
              <p className="text-sm font-semibold text-gray-900">{analytics.statistics?.totalTransactions ?? 0}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-3">
              <p className="text-xs text-emerald-700">Total Income</p>
              <p className="text-sm font-semibold text-emerald-700">${(analytics.statistics?.totalIncome ?? 0).toLocaleString()}</p>
            </div>
            <div className="rounded-lg bg-rose-50 p-3">
              <p className="text-xs text-rose-700">Total Expenses</p>
              <p className="text-sm font-semibold text-rose-700">${(analytics.statistics?.totalExpenses ?? 0).toLocaleString()}</p>
            </div>
            <div className="rounded-lg bg-indigo-50 p-3">
              <p className="text-xs text-indigo-700">Net Cash Flow</p>
              <p className="text-sm font-semibold text-indigo-700">${(analytics.statistics?.netCashFlow ?? 0).toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Keep container height similar to previous nudges box for layout consistency */}
        <div className="mt-2 min-h-[280px]">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-900">Recent transactions</p>
            <div className="flex items-center gap-3">
              <button onClick={fetchTransactions} className="text-xs text-indigo-600 hover:underline focus:outline-none">Refresh</button>
            </div>
          </div>

          {txLoading ? (
            <div className="flex items-center gap-2 text-gray-600">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading...
            </div>
          ) : txError ? (
            <p className="text-sm text-red-600">{txError}</p>
          ) : transactions.length === 0 ? (
            <div className="flex items-center gap-2 text-gray-500">
              <FileText className="w-4 h-4" /> No transactions found.
            </div>
          ) : (
            <ul className="divide-y divide-gray-200 rounded-md border border-gray-200 overflow-hidden">
              {transactions.slice(0, 6).map((tx) => {
                const isCredit = (tx.type || '').toLowerCase() === 'credit';
                const amount = Number(tx.amount) || 0;
                return (
                  <li key={tx.id || `${tx.date}-${tx.description}`} className="p-3 bg-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                          {isCredit ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 line-clamp-1">{tx.description || tx.merchant || 'Transaction'}</p>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Calendar className="w-3 h-3" />
                            <span>{tx.date ? new Date(tx.date).toLocaleDateString() : '—'}</span>
                            {tx.category && <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">{tx.category}</span>}
                          </div>
                        </div>
                      </div>
                      <div className={`flex items-center gap-1 text-sm font-semibold ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                        <DollarSign className="w-4 h-4" />
                        <span>{amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Popup without dark overlay */}
        {showAll && (
          <div className="fixed z-50 top-16 left-1/2 -translate-x-1/2 w-[92vw] max-w-3xl bg-white border border-gray-200 rounded-xl shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-semibold text-gray-900">All Transactions</h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-md bg-gray-100 p-0.5">
                  <button onClick={() => fetchPopupData('week')} className={`px-2 py-1 text-xs rounded ${popupPeriod==='week' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600'}`}>Week</button>
                  <button onClick={() => fetchPopupData('month')} className={`px-2 py-1 text-xs rounded ${popupPeriod==='month' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600'}`}>Month</button>
                  <button onClick={() => fetchPopupData('quarter')} className={`px-2 py-1 text-xs rounded ${popupPeriod==='quarter' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600'}`}>Quarter</button>
                  <button onClick={() => fetchPopupData('year')} className={`px-2 py-1 text-xs rounded ${popupPeriod==='year' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600'}`}>Year</button>
                </div>
                <button onClick={() => setShowAll(false)} className="p-1 text-gray-500 hover:text-gray-700 focus:outline-none">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {(popupAnalytics || popupSpending) && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 border-b border-gray-200">
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Total Transactions</p>
                  <p className="text-sm font-semibold text-gray-900">{popupAnalytics?.statistics?.totalTransactions ?? 0}</p>
                </div>
                <div className="rounded-lg bg-emerald-50 p-3">
                  <p className="text-xs text-emerald-700">Total Income</p>
                  <p className="text-sm font-semibold text-emerald-700">${(popupAnalytics?.statistics?.totalIncome ?? 0).toLocaleString()}</p>
                </div>
                <div className="rounded-lg bg-rose-50 p-3">
                  <p className="text-xs text-rose-700">Total Expenses</p>
                  <p className="text-sm font-semibold text-rose-700">${(popupAnalytics?.statistics?.totalExpenses ?? 0).toLocaleString()}</p>
                </div>
                <div className="rounded-lg bg-indigo-50 p-3">
                  <p className="text-xs text-indigo-700">Net Cash Flow</p>
                  <p className="text-sm font-semibold text-indigo-700">${(popupAnalytics?.statistics?.netCashFlow ?? 0).toLocaleString()}</p>
                </div>
              </div>
            )}
            {popupSpending && (
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-900">Spending by Category</p>
                  <span className="text-xs text-gray-600">Total: ${ (popupSpending.totalSpending ?? 0).toLocaleString() }</span>
                </div>
                {Array.isArray(popupSpending.categories) && popupSpending.categories.length > 0 ? (
                  <ul className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                    {popupSpending.categories.map((c, i) => (
                      <li key={i} className="flex items-center justify-between bg-gray-50 rounded-md p-2">
                        <span className="text-sm text-gray-700">{c.category || 'Uncategorized'}</span>
                        <span className="text-sm font-semibold text-gray-900">${(c.amount ?? 0).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-gray-500">No category data for this period.</p>
                )}
              </div>
            )}
            {popupDuplicates && Array.isArray(popupDuplicates.duplicates) && (
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-900">Potential Duplicates</p>
                  <span className="text-xs text-gray-600">Count: {popupDuplicates.count ?? popupDuplicates.duplicates.length}</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="text"
                    value={bulkCategory}
                    onChange={(e) => setBulkCategory(e.target.value)}
                    className="border border-gray-300 rounded-md px-2 py-1 text-xs"
                    placeholder="Category"
                  />
                  <button
                    disabled={bulkLoading}
                    onClick={async () => {
                      try {
                        setBulkLoading(true);
                        const ids = popupDuplicates.duplicates.flatMap(g => [g.original?.id, ...(g.duplicates?.map(d => d.id) || [])]).filter(Boolean);
                        const res = await TransactionService.bulkCategorize(ids, bulkCategory || 'general');
                        const count = res?.data?.count ?? res?.count ?? ids.length;
                        // Refresh transactions after bulk action
                        await fetchPopupData(popupPeriod);
                        // eslint-disable-next-line no-alert
                        alert(`Categorized ${count} transactions to "${bulkCategory}"`);
                      } catch (err) {
                        // eslint-disable-next-line no-alert
                        alert(err?.response?.data?.message || 'Bulk categorize failed');
                      } finally {
                        setBulkLoading(false);
                      }
                    }}
                    className="ml-auto text-xs px-2 py-1 rounded bg-indigo-600 text-white disabled:opacity-60"
                  >
                    {bulkLoading ? 'Applying…' : 'Apply category to duplicates'}
                  </button>
                  <button
                    disabled={aiLoading}
                    onClick={async () => {
                      try {
                        setAiLoading(true);
                        const res = await TransactionService.aiCategorize({ limit: 50, forceRecategorize: false });
                        // eslint-disable-next-line no-alert
                        alert(`AI categorized: processed ${res?.data?.processed ?? 0}, successful ${res?.data?.successful ?? 0}, failed ${res?.data?.failed ?? 0}`);
                        await fetchPopupData(popupPeriod);
                      } catch (err) {
                        // eslint-disable-next-line no-alert
                        alert(err?.response?.data?.message || 'AI categorize failed');
                      } finally {
                        setAiLoading(false);
                      }
                    }}
                    className="text-xs px-2 py-1 rounded bg-slate-600 text-white disabled:opacity-60"
                  >
                    {aiLoading ? 'AI categorizing…' : 'AI Categorize'}
                  </button>
                </div>

                <ul className="mt-2 divide-y divide-gray-200 rounded-md border border-gray-200 overflow-hidden">
                  {popupDuplicates.duplicates.map((group, idx) => (
                    <li key={idx} className="p-3 bg-white">
                      <div className="text-sm text-gray-700 mb-2">
                        <span className="font-semibold">Original:</span> {group.original?.description} • ${Number(group.original?.amount || 0).toLocaleString()} • {group.original?.merchant || '—'}
                        <span className="ml-2 text-xs text-gray-500">Confidence: {group.confidence ?? 0}%</span>
                      </div>
                      {Array.isArray(group.duplicates) && group.duplicates.length > 0 ? (
                        <ul className="pl-3 list-disc text-sm text-gray-600">
                          {group.duplicates.map((d) => (
                            <li key={d.id}>
                              {d.description} • ${Number(d.amount || 0).toLocaleString()} • {d.merchant || '—'} • {d.date ? new Date(d.date).toLocaleDateString() : '—'}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-gray-500">No duplicates listed</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="max-h-[70vh] overflow-auto" onLoad={() => fetchPopupData(popupPeriod)}>
              {popupTxLoading ? (
                <div className="p-4 flex items-center gap-2 text-gray-600">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading...
                </div>
              ) : popupTransactions.length === 0 ? (
                <div className="p-4 flex items-center gap-2 text-gray-500">
                  <FileText className="w-4 h-4" /> No transactions found.
                </div>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {popupTransactions.map((tx) => {
                    const isCredit = (tx.type || '').toLowerCase() === 'credit';
                    const amount = Number(tx.amount) || 0;
                    return (
                      <li key={tx.id || `${tx.date}-${tx.description}`} className="p-3 bg-white">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                              {isCredit ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
          </div>
          <div>
                              <p className="text-sm font-medium text-gray-900 line-clamp-1">{tx.description || tx.merchant || 'Transaction'}</p>
                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <Calendar className="w-3 h-3" />
                                <span>{tx.date ? new Date(tx.date).toLocaleDateString() : '—'}</span>
                                {tx.category && <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">{tx.category}</span>}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button onClick={() => loadTransactionDetails(tx.id)} className="text-xs px-2 py-1 rounded border border-gray-300 hover:bg-gray-50">View</button>
                            <button
                              onClick={async () => {
                                if (!tx.id) return;
                                const ok = window.confirm('Delete this transaction? This cannot be undone.');
                                if (!ok) return;
                                try {
                                  await TransactionService.deleteTransaction(tx.id);
                                  toast.success('Transaction deleted successfully');
                                  await fetchPopupData(popupPeriod);
                                } catch (err) {
                                  toast.error(err?.response?.data?.message || 'Failed to delete');
                                }
                              }}
                              className="text-xs px-2 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50"
                            >
                              Delete
                            </button>
                            <div className={`flex items-center gap-1 text-sm font-semibold ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                              <DollarSign className="w-4 h-4" />
                              <span>{amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {popupSelected && (
              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold text-gray-900">Transaction Details</p>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setShowEditModal(true)} className="text-xs text-indigo-600 hover:underline">Edit</button>
                    <button onClick={() => setPopupSelected(null)} className="text-xs text-gray-600 hover:underline">Close</button>
                  </div>
                </div>
                {popupSelectedLoading ? (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading details…
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-gray-500">Description:</span> <span className="font-medium text-gray-900">{popupSelected.description || '—'}</span></div>
                    <div><span className="text-gray-500">Amount:</span> <span className="font-medium text-gray-900">${Number(popupSelected.amount || 0).toLocaleString()}</span></div>
                    <div><span className="text-gray-500">Category:</span> <span className="font-medium text-gray-900">{popupSelected.category || '—'}</span></div>
                    <div><span className="text-gray-500">Type:</span> <span className="font-medium text-gray-900">{popupSelected.type || '—'}</span></div>
                    <div><span className="text-gray-500">Merchant:</span> <span className="font-medium text-gray-900">{popupSelected.merchant || '—'}</span></div>
                    <div><span className="text-gray-500">Date:</span> <span className="font-medium text-gray-900">{popupSelected.date ? new Date(popupSelected.date).toLocaleString() : '—'}</span></div>
                    <div className="col-span-2"><span className="text-gray-500">Status:</span> <span className="font-medium text-gray-900">{popupSelected.status || '—'}</span></div>
                  </div>
                )}
              </div>
            )}

            {showEditModal && (
              <div className="fixed z-50 top-24 left-1/2 -translate-x-1/2 w-[92vw] max-w-xl bg-white border border-gray-200 rounded-xl shadow-2xl">
                <div className="flex items-center justify-between p-4 border-b border-gray-200">
                  <h3 className="text-sm font-semibold text-gray-900">Edit Transaction</h3>
                  <button onClick={() => setShowEditModal(false)} className="p-1 text-gray-500 hover:text-gray-700 focus:outline-none">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {popupSelectedLoading ? (
                  <div className="p-4 flex items-center gap-2 text-gray-600">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading…
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!popupSelected?.id) return;
                      try {
                        setPopupEditLoading(true);
                        const payload = {
                          amount: popupEditForm.amount,
                          description: popupEditForm.description,
                          merchant: popupEditForm.merchant,
                          category: popupEditForm.category
                        };
                        const res = await TransactionService.updateTransaction(popupSelected.id, payload);
                        const data = res?.data?.data || res?.data || res;
                        toast.success('Transaction updated');
                        setPopupSelected(data || popupSelected);
                        setShowEditModal(false);
                        await fetchPopupData(popupPeriod);
                      } catch (err) {
                        toast.error(err?.response?.data?.message || 'Failed to update');
                      } finally {
                        setPopupEditLoading(false);
                      }
                    }}
                    className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    <label className="text-sm text-gray-700">
                      Amount
                      <input type="number" step="0.01" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                        value={popupEditForm.amount}
                        onChange={(e)=>setPopupEditForm({ ...popupEditForm, amount: parseFloat(e.target.value || '0') })} />
                    </label>
                    <label className="text-sm text-gray-700">
                      Category
                      <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                        value={popupEditForm.category}
                        onChange={(e)=>setPopupEditForm({ ...popupEditForm, category: e.target.value })} />
                    </label>
                    <label className="text-sm text-gray-700 md:col-span-2">
                      Description
                      <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                        value={popupEditForm.description}
                        onChange={(e)=>setPopupEditForm({ ...popupEditForm, description: e.target.value })} />
                    </label>
                    <label className="text-sm text-gray-700">
                      Merchant
                      <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                        value={popupEditForm.merchant}
                        onChange={(e)=>setPopupEditForm({ ...popupEditForm, merchant: e.target.value })} />
                    </label>
                    <div className="md:col-span-2 flex items-center justify-end gap-2">
                      <button type="button" onClick={() => setShowEditModal(false)} className="text-sm text-gray-600 hover:underline">Cancel</button>
                      <button disabled={popupEditLoading} type="submit" className="px-3 py-1.5 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-60">{popupEditLoading ? 'Saving…' : 'Save changes'}</button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {/* Add Transaction popup (no dark overlay) */}
        {showCreate && (
          <div className="fixed z-50 top-24 left-1/2 -translate-x-1/2 w-[92vw] max-w-xl bg-white border border-gray-200 rounded-xl shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900">Create Transaction</h3>
              <button onClick={() => setShowCreate(false)} className="p-1 text-gray-500 hover:text-gray-700 focus:outline-none">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setCreateLoading(true);
                try {
                  const payload = {
                    amount: createForm.amount,
                    description: createForm.description,
                    merchant: createForm.merchant,
                    category: createForm.category,
                    type: createForm.type,
                    date: createForm.date,
                    // optional flags the backend may expect
                    isRecurring: false,
                    taxDeductible: false,
                    tags: []
                  };
                  const res = await TransactionService.createTransaction(payload);
                  if (res?.data?.success) {
                    toast.success('Transaction created');
                  } else {
                    toast.success('Transaction created');
                  }
                  setShowCreate(false);
                  fetchTransactions();
                } catch (err) {
                  toast.error(err?.response?.data?.message || 'Failed to create transaction');
                } finally {
                  setCreateLoading(false);
                }
              }}
              className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              <label className="text-sm text-gray-700">
                Amount
                <input type="number" step="0.01" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.amount}
                  onChange={(e) => setCreateForm({ ...createForm, amount: parseFloat(e.target.value || '0') })}
                  required />
              </label>
              <label className="text-sm text-gray-700">
                Date
                <input type="date" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.date}
                  onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                  required />
              </label>
              <label className="text-sm text-gray-700 md:col-span-2">
                Description
                <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  required />
              </label>
              <label className="text-sm text-gray-700">
                Merchant
                <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.merchant}
                  onChange={(e) => setCreateForm({ ...createForm, merchant: e.target.value })}
                />
              </label>
              <label className="text-sm text-gray-700">
                Category
                <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                  required />
              </label>
              <label className="text-sm text-gray-700">
                Type
                <select className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.type}
                  onChange={(e) => setCreateForm({ ...createForm, type: e.target.value })}
                >
                  <option value="credit">credit</option>
                  <option value="debit">debit</option>
                  <option value="expense">expense</option>
                  <option value="income">income</option>
                </select>
              </label>

              <div className="md:col-span-2 flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="text-sm text-gray-600 hover:underline">Cancel</button>
                <button disabled={createLoading} type="submit" className="px-3 py-1.5 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-60">
                  {createLoading ? 'Saving…' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
