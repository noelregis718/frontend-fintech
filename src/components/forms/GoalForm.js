import React, { useState } from 'react';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { SavingsGoalService } from '../../services/api/savingsGoalService';
import { goalSchema } from '../../validation/goalSchema';
import toast from 'react-hot-toast';

export default function GoalForm({ onCreated }) {
	const [form, setForm] = useState({ title: '', description: '', target_amount: '', target_date: '', monthly_contribution: '', category: 'general', priority: 'medium' });
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const handleSubmit = async (e) => {
		e.preventDefault();
		setError('');
		const parsed = goalSchema.safeParse({
			...form,
			target_amount: form.target_amount,
			monthly_contribution: form.monthly_contribution,
		});
		if (!parsed.success) {
			setError(parsed.error.errors?.[0]?.message || 'Please check the form');
			return;
		}
		setLoading(true);
		try {
			await SavingsGoalService.createGoal(parsed.data);
			toast.success('Goal created');
			onCreated?.();
			setForm({ title: '', description: '', target_amount: '', target_date: '', monthly_contribution: '', category: 'general', priority: 'medium' });
		} catch (e) {
			toast.error(e?.response?.data?.message || 'Failed to create goal');
		} finally { setLoading(false); }
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			{error && <p className="text-sm text-red-600">{error}</p>}
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>Title</Label>
					<Input value={form.title} onChange={(e) => setForm(f => ({...f, title: e.target.value}))} required />
				</div>
				<div className="space-y-2 md:col-span-2">
					<Label>Description</Label>
					<Input value={form.description} onChange={(e) => setForm(f => ({...f, description: e.target.value}))} />
				</div>
				<div className="space-y-2">
					<Label>Target Amount</Label>
					<Input type="number" value={form.target_amount} onChange={(e) => setForm(f => ({...f, target_amount: e.target.value}))} required />
				</div>
				<div className="space-y-2">
					<Label>Target Date</Label>
					<Input type="date" value={form.target_date} onChange={(e) => setForm(f => ({...f, target_date: e.target.value}))} required />
				</div>
				<div className="space-y-2">
					<Label>Monthly Contribution</Label>
					<Input type="number" value={form.monthly_contribution} onChange={(e) => setForm(f => ({...f, monthly_contribution: e.target.value}))} />
				</div>
				<div className="space-y-2">
					<Label>Category</Label>
					<Input value={form.category} onChange={(e) => setForm(f => ({...f, category: e.target.value}))} required />
				</div>
				<div className="space-y-2">
					<Label>Priority</Label>
					<Input value={form.priority} onChange={(e) => setForm(f => ({...f, priority: e.target.value}))} />
				</div>
			</div>
			<Button type="submit" disabled={loading}>{loading ? 'Saving…' : 'Create Goal'}</Button>
		</form>
	);
}
