import React, { useState } from 'react';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import DatePicker from '../../components/ui/date-picker';
import { TransactionService } from '../../services/api/transactionService';
import { transactionCreateSchema } from '../../validation/transactionSchema';
import toast from 'react-hot-toast';

export default function TransactionForm({ onCreated }) {
	const [form, setForm] = useState({ description: '', amount: '', category: 'other', type: 'expense', date: new Date().toISOString().slice(0,10) });
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const handleSubmit = async (e) => {
		e.preventDefault();
		setError('');
		const parsed = transactionCreateSchema.safeParse({
			description: form.description,
			amount: parseFloat(form.amount || '0'),
			category: form.category,
			date: form.date,
			type: form.type,
		});
		if (!parsed.success) {
			setError(parsed.error.errors?.[0]?.message || 'Please check the form');
			return;
		}
		setLoading(true);
		try {
			await TransactionService.createTransaction(parsed.data);
			toast.success('Transaction added');
			onCreated?.();
			setForm({ description: '', amount: '', category: 'other', type: 'expense', date: new Date().toISOString().slice(0,10) });
		} catch (e) {
			toast.error(e?.response?.data?.message || 'Failed to add transaction');
		} finally { setLoading(false); }
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			{error && <p className="text-sm text-red-600">{error}</p>}
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>Description</Label>
					<Input value={form.description} onChange={(e) => setForm(f => ({...f, description: e.target.value}))} required />
				</div>
				<div className="space-y-2">
					<Label>Amount</Label>
					<Input type="number" value={form.amount} onChange={(e) => setForm(f => ({...f, amount: e.target.value}))} required />
				</div>
				<div className="space-y-2">
					<Label>Category</Label>
					<Input value={form.category} onChange={(e) => setForm(f => ({...f, category: e.target.value}))} required />
				</div>
                <div className="space-y-2">
                    <Label>Type</Label>
                    <Select value={form.type} onValueChange={(v) => setForm(f => ({...f, type: v}))}>
                        <SelectTrigger className="h-10 rounded-md border-gray-300"><SelectValue placeholder="Type" /></SelectTrigger>
                        <SelectContent>
                            {['income','expense','transfer'].map(t => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
                        </SelectContent>
                    </Select>
                </div>
				<div className="space-y-2">
					<Label>Date</Label>
                    <DatePicker value={form.date} onChange={(val)=> setForm(f => ({...f, date: val}))} />
				</div>
			</div>
			<Button type="submit" disabled={loading}>{loading ? 'Saving…' : 'Save Transaction'}</Button>
		</form>
	);
}
