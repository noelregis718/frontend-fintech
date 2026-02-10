import React, { useState } from 'react';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { BillService } from '../../services/api/billService';
import { billCreateSchema } from '../../validation/billSchema';
import toast from 'react-hot-toast';
import DatePicker from '../ui/date-picker';

export default function BillForm({ onCreated }) {
	const [form, setForm] = useState({ 
		name: '', 
		vendor: '', 
		amount: '', 
		dueDate: '', 
		category: 'utilities', 
		frequency: 'monthly',
		isRecurring: true,
		autopayEnabled: false,
		notificationDaysBefore: 3,
		lateFeeAmount: 0
	});
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const handleSubmit = async (e) => {
		e.preventDefault();
		setError('');
		const parsed = billCreateSchema.safeParse({
			...form,
			amount: parseFloat(form.amount || '0'),
			notificationDaysBefore: parseInt(form.notificationDaysBefore || 3),
			lateFeeAmount: parseFloat(form.lateFeeAmount || 0)
		});
		if (!parsed.success) {
			setError(parsed.error.errors?.[0]?.message || 'Please check the form');
			return;
		}
		setLoading(true);
		try {
			await BillService.createBill(parsed.data);
			toast.success('Bill added');
			onCreated?.();
			setForm({ 
				name: '', 
				vendor: '', 
				amount: '', 
				dueDate: '', 
				category: 'utilities', 
				frequency: 'monthly',
				isRecurring: true,
				autopayEnabled: false,
				notificationDaysBefore: 3,
				lateFeeAmount: 0
			});
		} catch (e) {
			toast.error(e?.response?.data?.message || 'Failed to add bill');
		} finally { setLoading(false); }
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			{error && <p className="text-sm text-red-600">{error}</p>}
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>Name</Label>
					<Input value={form.name} onChange={(e) => setForm(f => ({...f, name: e.target.value}))} required />
				</div>
				<div className="space-y-2">
					<Label>Vendor</Label>
					<Input value={form.vendor} onChange={(e) => setForm(f => ({...f, vendor: e.target.value}))} required />
				</div>
				<div className="space-y-2">
					<Label>Amount</Label>
					<Input type="number" value={form.amount} onChange={(e) => setForm(f => ({...f, amount: e.target.value}))} required />
				</div>
				<div className="space-y-2">
					<Label>Due Date</Label>
					<DatePicker value={form.due_date} onChange={(val) => setForm(f => ({...f, due_date: val}))} placeholder="Select due date" />
				</div>
				<div className="space-y-2">
					<Label>Category</Label>
					<Input value={form.category} onChange={(e) => setForm(f => ({...f, category: e.target.value}))} required />
				</div>
				<div className="space-y-2">
					<Label>Frequency</Label>
					<Input value={form.frequency} onChange={(e) => setForm(f => ({...f, frequency: e.target.value}))} required />
				</div>
			</div>
			<Button type="submit" disabled={loading}>{loading ? 'Saving…' : 'Add Bill'}</Button>
		</form>
	);
}


