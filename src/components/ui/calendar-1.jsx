import React, { useState } from "react";
import { DatePicker, parseDate } from "@ark-ui/react/date-picker";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
} from "./dialog";
import { Card, CardContent } from "./card";
import {
  getTransactionAmountAbs,
  isCreditTransaction,
  isDebitTransaction,
  isTransferTransaction,
} from "../../utils/transactionClassification";

export default function BasicDatePicker({ onDateSelect, forecastData, transactions = [] }) {
  const [selectedDate, setSelectedDate] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleDateClick = (date) => {
    setSelectedDate(date);
    setIsModalOpen(true);
    if (onDateSelect) {
      onDateSelect(date);
    }
  };

  const getDateDetails = (date) => {
    if (!date) return null;

    // Handle different date formats from @ark-ui/react
    let dateObj = null;
    if (date instanceof Date) {
      dateObj = date;
    } else if (typeof date === 'string') {
      dateObj = new Date(date);
    } else if (date && typeof date === 'object') {
      // Handle @ark-ui/react DateValue object structure (has year, month, day properties)
      if (date.year !== undefined && date.month !== undefined && date.day !== undefined) {
        dateObj = new Date(date.year, date.month - 1, date.day);
      } else if (date.toDate) {
        // If it has a toDate method
        dateObj = date.toDate();
      } else {
        // Try to convert it directly
        dateObj = new Date(date);
      }
    }

    if (!dateObj || isNaN(dateObj.getTime())) {
      return null;
    }

    // Get the date string in YYYY-MM-DD format
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // 1) Try to find forecast data for this date - check multiple possible structures
    const forecasts =
      forecastData?.forecasts?.base?.dailyForecast ||
      forecastData?.forecasts?.base?.forecast ||
      forecastData?.dailyForecast ||
      forecastData?.forecast ||
      [];

    if (forecastData) {
      const dayData = forecasts.find((f) => {
        if (!f) return false;
        const forecastDate = f.date || f.day || f.label || f.period;
        if (!forecastDate) return false;

        const forecastDateObj = new Date(forecastDate);
        if (isNaN(forecastDateObj.getTime())) return false;

        const forecastDateStr = forecastDateObj.toISOString().split("T")[0];
        return forecastDateStr === dateStr;
      });

      if (dayData) {
        const income = Number(dayData.income || dayData.inflow || 0);
        const expenses = Number(dayData.expenses || dayData.outflow || 0);
        const netCashFlow =
          Number(dayData.netCashFlow || dayData.net) || income - expenses;

        return {
          date: dateStr,
          income,
          expenses,
          netCashFlow,
          balance: Number(dayData.balance || 0),
          transactions: dayData.transactions || [],
        };
      }
    }

    // 2) If no forecast day data, derive income/expenses from Plaid transactions for that exact date.
    const dayTransactions = (transactions || []).filter((tx) => {
      const rawDate = tx.date || tx.posted_at || tx.created_at || tx.createdAt;
      const d = new Date(rawDate);
      if (Number.isNaN(d.getTime())) return false;

      // Compare using local calendar date (year, month, day) to avoid timezone shifts
      const txYear = d.getFullYear();
      const txMonth = String(d.getMonth() + 1).padStart(2, "0");
      const txDay = String(d.getDate()).padStart(2, "0");
      const txDateStr = `${txYear}-${txMonth}-${txDay}`;

      return txDateStr === dateStr && !isTransferTransaction(tx);
    });

    let incomeFromTx = 0;
    let expensesFromTx = 0;

    dayTransactions.forEach((tx) => {
      const amount = getTransactionAmountAbs(tx);
      if (!Number.isFinite(amount) || amount === 0) return;
      if (isCreditTransaction(tx)) {
        incomeFromTx += amount;
      } else if (isDebitTransaction(tx)) {
        expensesFromTx += amount;
      }
    });

    if (incomeFromTx > 0 || expensesFromTx > 0) {
      return {
        date: dateStr,
        income: incomeFromTx,
        expenses: expensesFromTx,
        netCashFlow: incomeFromTx - expensesFromTx,
        balance: 0,
        transactions: dayTransactions,
      };
    }

    // 3) Fallback: create basic details with summary data if available
    const summary =
      forecastData?.forecasts?.base?.summary || forecastData?.summary || {};
    return {
      date: dateStr,
      income: 0,
      expenses: 0,
      netCashFlow: 0,
      balance: 0,
      transactions: [],
      note:
        "No specific forecast or transaction data for this date. Showing general summary.",
      summary: summary,
    };
  };

  const formatCurrency = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
    const num = Number(value);
    const sign = num < 0 ? "-" : "";
    return `${sign}$${Math.abs(num).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (date) => {
    if (!date) return "";
    
    // Handle different date formats
    let dateObj = null;
    if (date instanceof Date) {
      dateObj = date;
    } else if (typeof date === 'string') {
      dateObj = new Date(date);
    } else if (date && typeof date === 'object') {
      // Handle @ark-ui/react DateValue object structure
      if (date.year !== undefined && date.month !== undefined && date.day !== undefined) {
        dateObj = new Date(date.year, date.month - 1, date.day);
      } else if (date.toDate) {
        dateObj = date.toDate();
      } else {
        dateObj = new Date(date);
      }
    }
    
    if (!dateObj || isNaN(dateObj.getTime())) {
      return "";
    }
    
    return dateObj.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const dateDetails = selectedDate ? getDateDetails(selectedDate) : null;

  return (
    <>
      <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-[24px]">
        <CardContent className="px-6 py-6">
          <DatePicker.Root
            inline
            defaultValue={[parseDate(new Date())]}
            timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
          >
            <DatePicker.Content className="bg-transparent border-0 shadow-none rounded-[20px] p-4 w-full">
              <DatePicker.View view="day">
                <DatePicker.Context>
                  {(api) => (
                    <>
                      <DatePicker.ViewControl className="flex items-center justify-between mb-2">
                        <DatePicker.PrevTrigger className="p-1 hover:bg-purple-50 rounded-md transition-colors text-slate-700">
                          <ChevronLeftIcon className="w-3 h-3" />
                        </DatePicker.PrevTrigger>
                        <DatePicker.ViewTrigger className="text-xs font-medium text-slate-800 hover:bg-purple-50 px-2 py-1 rounded-md transition-colors">
                          <DatePicker.RangeText />
                        </DatePicker.ViewTrigger>
                        <DatePicker.NextTrigger className="p-1 hover:bg-purple-50 rounded-md transition-colors text-slate-700">
                          <ChevronRightIcon className="w-3 h-3" />
                        </DatePicker.NextTrigger>
                      </DatePicker.ViewControl>
                  <DatePicker.Table className="w-full border-separate border-spacing-y-0.5">
                    <DatePicker.TableHead>
                      <DatePicker.TableRow>
                        {api.weekDays.map((weekDay, id) => (
                          <DatePicker.TableHeader
                            key={id}
                            className="text-[10px] font-medium text-slate-600 h-5 text-center"
                          >
                            {weekDay.narrow}
                          </DatePicker.TableHeader>
                        ))}
                      </DatePicker.TableRow>
                    </DatePicker.TableHead>
                    <DatePicker.TableBody>
                      {api.weeks.map((week, id) => (
                        <DatePicker.TableRow key={id}>
                          {week.map((day, id) => {
                            // Check if this day is in the current month being viewed
                            // Default to showing the date unless we can confirm it's outside the current month
                            let isCurrentMonth = true;
                            
                            if (day) {
                              // First check the outsideRange property if available
                              if (day.outsideRange !== undefined) {
                                isCurrentMonth = !day.outsideRange;
                              } else if (day.value) {
                                // Try to verify by comparing months
                                try {
                                  // Get the day's date
                                  let dayDate = null;
                                  if (day.value instanceof Date) {
                                    dayDate = day.value;
                                  } else if (day.value.year !== undefined && day.value.month !== undefined && day.value.day !== undefined) {
                                    // Handle DateValue object from @ark-ui/react
                                    dayDate = new Date(day.value.year, day.value.month - 1, day.value.day);
                                  } else if (typeof day.value === 'string') {
                                    dayDate = new Date(day.value);
                                  }
                                  
                                  // Get the current month being viewed from the API
                                  const viewDate = api.focusedValue || api.visibleRange?.start || new Date();
                                  let currentViewDate = null;
                                  if (viewDate instanceof Date) {
                                    currentViewDate = viewDate;
                                  } else if (viewDate.year !== undefined && viewDate.month !== undefined) {
                                    currentViewDate = new Date(viewDate.year, viewDate.month - 1, 1);
                                  } else {
                                    currentViewDate = new Date(viewDate);
                                  }
                                  
                                  // Compare months and years - only hide if clearly different
                                  if (dayDate && currentViewDate && !isNaN(dayDate.getTime()) && !isNaN(currentViewDate.getTime())) {
                                    const dayMonth = dayDate.getMonth();
                                    const dayYear = dayDate.getFullYear();
                                    const viewMonth = currentViewDate.getMonth();
                                    const viewYear = currentViewDate.getFullYear();
                                    
                                    isCurrentMonth = dayMonth === viewMonth && dayYear === viewYear;
                                  }
                                } catch (e) {
                                  // If parsing fails, default to showing it
                                  isCurrentMonth = true;
                                }
                              }
                            }
                            
                            return (
                              <DatePicker.TableCell
                                key={id}
                                value={day}
                                className="p-0"
                              >
                                {isCurrentMonth ? (
                                  <DatePicker.TableCellTrigger
                                    onClick={(e) => {
                                      e.preventDefault();
                                      const dateValue = day.value || day;
                                      handleDateClick(dateValue);
                                    }}
                                    className="relative w-full h-7 text-[11px] bg-white text-black hover:bg-purple-50 transition-colors cursor-pointer data-selected:bg-purple-600 data-selected:text-white rounded-lg flex items-center justify-center font-medium data-today:after:content-[''] data-today:after:absolute data-today:after:bottom-0.5 data-today:after:w-1 data-today:after:h-1 data-today:after:bg-slate-800 data-today:after:rounded-full data-selected:data-today:after:bg-white"
                                  >
                                    {day.day}
                                  </DatePicker.TableCellTrigger>
                                ) : (
                                  <div className="relative w-full h-7 flex items-center justify-center">
                                    {/* Empty cell - date from previous/next month is hidden */}
                                  </div>
                                )}
                              </DatePicker.TableCell>
                            );
                          })}
                        </DatePicker.TableRow>
                      ))}
                    </DatePicker.TableBody>
                  </DatePicker.Table>
                </>
              )}
            </DatePicker.Context>
          </DatePicker.View>
          <DatePicker.View view="month">
            <DatePicker.Context>
              {(api) => (
                <>
                  <DatePicker.ViewControl className="flex items-center justify-between mb-4">
                    <DatePicker.PrevTrigger className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors text-gray-700 dark:text-gray-300">
                      <ChevronLeftIcon className="w-4 h-4" />
                    </DatePicker.PrevTrigger>
                    <DatePicker.ViewTrigger className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 px-2 py-1 rounded-md transition-colors">
                      <DatePicker.RangeText />
                    </DatePicker.ViewTrigger>
                    <DatePicker.NextTrigger className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors text-gray-700 dark:text-gray-300">
                      <ChevronRightIcon className="w-4 h-4" />
                    </DatePicker.NextTrigger>
                  </DatePicker.ViewControl>
                  <DatePicker.Table className="w-full border-separate border-spacing-y-0.5">
                    <DatePicker.TableBody>
                      {api
                        .getMonthsGrid({ columns: 4, format: "short" })
                        .map((months, id) => (
                          <DatePicker.TableRow key={id}>
                            {months.map((month, id) => (
                              <DatePicker.TableCell key={id} value={month.value}>
                                <DatePicker.TableCellTrigger className="w-16 h-10 text-sm text-gray-900 dark:text-gray-100 hover:bg-gray-100 hover:rounded-lg dark:hover:bg-gray-700 rounded-lg transition-colors data-selected:bg-gray-900 data-selected:text-white data-selected:rounded-lg dark:data-selected:bg-gray-200 dark:data-selected:text-gray-900 flex items-center justify-center font-medium">
                                  {month.label}
                                </DatePicker.TableCellTrigger>
                              </DatePicker.TableCell>
                            ))}
                          </DatePicker.TableRow>
                        ))}
                    </DatePicker.TableBody>
                  </DatePicker.Table>
                </>
              )}
            </DatePicker.Context>
          </DatePicker.View>
          <DatePicker.View view="year">
            <DatePicker.Context>
              {(api) => (
                <>
                  <DatePicker.ViewControl className="flex items-center justify-between mb-4">
                    <DatePicker.PrevTrigger className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors text-gray-700 dark:text-gray-300">
                      <ChevronLeftIcon className="w-4 h-4" />
                    </DatePicker.PrevTrigger>
                    <DatePicker.ViewTrigger className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 px-2 py-1 rounded-md transition-colors">
                      <DatePicker.RangeText />
                    </DatePicker.ViewTrigger>
                    <DatePicker.NextTrigger className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors text-gray-700 dark:text-gray-300">
                      <ChevronRightIcon className="w-4 h-4" />
                    </DatePicker.NextTrigger>
                  </DatePicker.ViewControl>
                  <DatePicker.Table className="w-full border-separate border-spacing-y-0.5">
                    <DatePicker.TableBody>
                      {api.getYearsGrid({ columns: 4 }).map((years, id) => (
                        <DatePicker.TableRow key={id}>
                          {years.map((year, id) => (
                            <DatePicker.TableCell key={id} value={year.value}>
                              <DatePicker.TableCellTrigger className="w-16 h-10 text-sm text-gray-900 dark:text-gray-100 hover:bg-gray-100 hover:rounded-lg dark:hover:bg-gray-700 rounded-lg transition-colors data-selected:bg-gray-900 data-selected:text-white data-selected:rounded-lg dark:data-selected:bg-gray-200 dark:data-selected:text-gray-900 flex items-center justify-center font-medium">
                                {year.label}
                              </DatePicker.TableCellTrigger>
                            </DatePicker.TableCell>
                          ))}
                        </DatePicker.TableRow>
                      ))}
                    </DatePicker.TableBody>
                  </DatePicker.Table>
                </>
              )}
            </DatePicker.Context>
              </DatePicker.View>
            </DatePicker.Content>
          </DatePicker.Root>
        </CardContent>
      </Card>

      {/* Date Details Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Date Details - {formatDate(selectedDate)}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {dateDetails ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                    <div className="text-xs text-green-600 font-medium uppercase mb-1">Income</div>
                    <div className="text-lg font-bold text-green-700">{formatCurrency(dateDetails.income)}</div>
                  </div>
                  <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                    <div className="text-xs text-red-600 font-medium uppercase mb-1">Expenses</div>
                    <div className="text-lg font-bold text-red-700">{formatCurrency(dateDetails.expenses)}</div>
                  </div>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="text-xs text-blue-600 font-medium uppercase mb-1">Net Cash Flow</div>
                  <div className={`text-lg font-bold ${dateDetails.netCashFlow >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
                    {formatCurrency(dateDetails.netCashFlow)}
                  </div>
                </div>
                {dateDetails.balance > 0 && (
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="text-xs text-gray-600 font-medium uppercase mb-1">Projected Balance</div>
                    <div className="text-lg font-bold text-gray-700">{formatCurrency(dateDetails.balance)}</div>
                  </div>
                )}
                {dateDetails.transactions && dateDetails.transactions.length > 0 && (
                  <div>
                    <div className="text-xs text-gray-600 font-medium uppercase mb-2">Transactions</div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {dateDetails.transactions.map((tx, idx) => (
                        <div key={idx} className="p-2 bg-gray-50 rounded border border-gray-200 text-sm">
                          <div className="font-medium text-gray-900">{tx.description || tx.merchantName || 'Transaction'}</div>
                          <div className="text-gray-600">{formatCurrency(tx.amount)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {(!dateDetails || (dateDetails.income === 0 && dateDetails.expenses === 0 && !dateDetails.note)) && (
                  <div className="text-center py-4 text-gray-500 text-sm">
                    No forecast data available for this date
                  </div>
                )}
                {dateDetails?.note && (
                  <div className="text-center py-2 text-gray-600 text-sm italic">
                    {dateDetails.note}
                  </div>
                )}
                {dateDetails?.summary && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="text-xs text-gray-600 font-medium uppercase mb-2">Period Summary</div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <div className="text-gray-600">Total Income</div>
                        <div className="font-semibold text-green-700">{formatCurrency(dateDetails.summary.totalIncome || 0)}</div>
                      </div>
                      <div>
                        <div className="text-gray-600">Total Expenses</div>
                        <div className="font-semibold text-red-700">{formatCurrency(dateDetails.summary.totalExpenses || 0)}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4 text-gray-500 text-sm">
                Loading date details...
              </div>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}

