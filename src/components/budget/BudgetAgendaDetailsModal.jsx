import React from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { DatePickerComponent } from "../ui/date-picker";
import ModernDropdown from "../ui/modern-dropdown";
import { Plus, CheckCircle, Edit, Trash2, Calendar, X } from 'lucide-react';

const BudgetAgendaDetailsModal = ({
    isOpen,
    onClose,
    selectedMonth,
    agendaItems,
    agendaForm,
    setAgendaForm,
    categories,
    aiRecommendations,
    addRichAgendaItem,
    editingItemId,
    resetAgendaForm,
    groupedAgendaByDate,
    toggleTodo,
    deleteTodo,
    handleEditClick,
    formatCurrency,
    formatCategoryName
}) => {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-4xl max-h-[85vh] overflow-hidden flex flex-col p-8 rounded-[28px] border-slate-100 shadow-2xl bg-white">
                <DialogHeader className="pb-1 border-b border-gray-100 flex-row items-center justify-between space-y-0">
                    <div>
                        <DialogTitle className="text-3xl font-black text-slate-900 tracking-tight">Agenda Details</DialogTitle>
                        <DialogDescription className="text-slate-400 font-black text-sm tracking-wide mt-0.5 uppercase">
                            {format(selectedMonth, 'MMMM yyyy')} • {agendaItems.length} Transactions
                        </DialogDescription>
                    </div>
                </DialogHeader>

                <div className="bg-white p-6 rounded-[24px] border border-slate-200 mt-6 shadow-sm relative z-20">
                    <div className="grid grid-cols-12 gap-3 items-end">
                        <div className="col-span-3">
                            <label className="text-sm font-black text-slate-500 mb-2 block px-1">Scheduled Date</label>
                            <DatePickerComponent
                                value={agendaForm.date}
                                onChange={date => setAgendaForm({ ...agendaForm, date: format(date, 'yyyy-MM-dd') })}
                                triggerClassName="w-full h-11 text-sm font-black bg-white border-slate-200 rounded-lg shadow-sm"
                            />
                        </div>
                        <div className="col-span-3">
                            <label className="text-sm font-black text-slate-500 mb-2 block px-1">Budget Group</label>
                            <ModernDropdown
                                options={[
                                    ...categories.map(cat => ({ value: cat.name || cat.category || 'Uncategorized', label: cat.name || cat.category || 'Uncategorized' })),
                                    ...(aiRecommendations?.categories?.map(c => ({ value: c.name, label: c.name })) || [])
                                ]}
                                value={agendaForm.category}
                                onChange={val => setAgendaForm({ ...agendaForm, category: val })}
                                placeholder="Category"
                                triggerClassName="w-full h-11 rounded-lg border-slate-200 bg-white text-sm font-black shadow-sm"
                            />
                        </div>
                        <div className="col-span-4">
                            <label className="text-sm font-black text-slate-500 mb-2 block px-1">Transaction Description</label>
                            <input
                                type="text"
                                value={agendaForm.text}
                                onChange={e => setAgendaForm({ ...agendaForm, text: e.target.value })}
                                className="w-full h-11 text-sm font-black bg-white border-slate-200 rounded-lg px-4 shadow-sm placeholder:text-slate-300"
                                placeholder="Enter description..."
                            />
                        </div>
                        <div className="col-span-2 flex gap-2">
                            <div className="flex-1">
                                <label className="text-sm font-black text-slate-500 mb-2 block px-1">Amount</label>
                                <input
                                    type="number"
                                    value={agendaForm.amount}
                                    onChange={e => setAgendaForm({ ...agendaForm, amount: e.target.value })}
                                    className="w-full h-11 text-sm font-black bg-white border-slate-200 rounded-lg px-2 shadow-sm text-center"
                                    placeholder="$ 0"
                                />
                            </div>
                            <div className="flex flex-col justify-end">
                                <Button onClick={addRichAgendaItem} className="h-11 w-11 shrink-0 rounded-xl bg-white border-2 border-slate-200 shadow-sm hover:bg-slate-50">
                                    {editingItemId ? <CheckCircle className="w-5 h-5 text-green-600" /> : <Plus className="w-5 h-5 text-slate-600" />}
                                </Button>
                            </div>
                            {editingItemId && (
                                <div className="flex flex-col justify-end">
                                    <Button onClick={resetAgendaForm} variant="ghost" className="h-11 px-2 hover:bg-red-50 hover:text-red-500"><X className="w-4 h-4" /></Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto mt-6 pr-2 custom-scrollbar">
                    {groupedAgendaByDate.length > 0 ? (
                        groupedAgendaByDate.map((group) => (
                            <div key={group.date} className="space-y-3 mb-6">
                                <div className="flex items-center gap-4 mb-2">
                                    <span className="text-sm font-black text-slate-400 tracking-tight">{group.formattedDate}</span>
                                    <div className="h-px flex-1 bg-slate-100" />
                                </div>
                                {group.items.map((item, idx) => (
                                    <motion.div key={item.id || idx} className="group flex items-center justify-between p-4 bg-white hover:bg-slate-50 rounded-xl border border-slate-100 transition-all">
                                        <div className="flex items-center gap-5">
                                            <div className="flex flex-col">
                                                <span className="text-sm font-black text-slate-900">{item.text}</span>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[10px] font-black text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">{formatCategoryName(item.category)}</span>
                                                    <span className="text-[10px] text-slate-400 font-black">{format(new Date(item.date || item.dueDate), 'hh:mm a')}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <div className="text-right">
                                                <div className="text-sm font-black text-slate-900">{formatCurrency(Math.abs(Number(item.amount) || 0))}</div>
                                                <div className="text-[10px] font-black text-slate-400">Scheduled</div>
                                            </div>
                                            <button onClick={() => handleEditClick(item)} className="p-2 text-slate-300 hover:text-indigo-500 rounded-lg opacity-0 group-hover:opacity-100 transition-all"><Edit className="w-4 h-4" /></button>
                                            <button onClick={() => deleteTodo(item.id)} className="p-2 text-slate-300 hover:text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        ))
                    ) : (
                        <div className="flex flex-col items-center justify-center h-[300px] text-center">
                            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4"><Calendar className="w-6 h-6 text-slate-300" /></div>
                            <p className="text-lg font-black text-slate-900 mb-1">No items found</p>
                        </div>
                    )}
                </div>

                <div className="mt-6 pt-0 flex justify-end">
                    <Button onClick={onClose} className="px-6 h-10 rounded-lg bg-white text-slate-900 font-black border border-slate-200 shadow-sm hover:bg-slate-50">Close Details</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default BudgetAgendaDetailsModal;
