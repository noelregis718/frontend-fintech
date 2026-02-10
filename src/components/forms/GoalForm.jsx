import React, { useState } from 'react';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Checkbox } from '../../components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { SavingsGoalService } from '../../services/api/savingsGoalService';
import { goalSchema } from '../../validation/goalSchema';
import toast from 'react-hot-toast';
import DatePicker from '../ui/date-picker';

export default function GoalForm({ onCreated, editingGoal = null, onUpdated }) {
	const [form, setForm] = useState({ 
		title: '', 
		description: '', 
		target_amount: '', 
		current_amount: '', 
		target_date: '', 
		monthly_contribution: '', 
		category: 'general', 
		priority: 'medium',
		autoContribute: false,
		contributionSource: 'checking',
		isActive: true
	});
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	// Initialize form with editing goal data
	React.useEffect(() => {
		if (editingGoal) {
			setForm({
				title: editingGoal.title || editingGoal.name || '',
				description: editingGoal.description || '',
				target_amount: editingGoal.target_amount || editingGoal.targetAmount || '',
				current_amount: editingGoal.current_amount || editingGoal.currentAmount || '',
				target_date: editingGoal.target_date || editingGoal.targetDate || '',
				monthly_contribution: editingGoal.monthly_contribution || editingGoal.monthlyContribution || '',
				category: editingGoal.category || 'general',
				priority: editingGoal.priority || 'medium',
				autoContribute: editingGoal.autoContribute || false,
				contributionSource: editingGoal.contributionSource || 'checking',
				isActive: editingGoal.isActive !== undefined ? editingGoal.isActive : (editingGoal.is_active !== undefined ? editingGoal.is_active : true)
			});
		}
	}, [editingGoal]);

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
			if (editingGoal) {
				// Update existing goal
				await SavingsGoalService.updateGoal(editingGoal.id, parsed.data);
				toast.success('Goal updated successfully');
				onUpdated?.();
			} else {
				// Create new goal
				await SavingsGoalService.createGoal(parsed.data);
				toast.success('Goal created successfully');
				onCreated?.();
			}
			
			// Reset form
			setForm({ 
				title: '', 
				description: '', 
				target_amount: '', 
				current_amount: '', 
				target_date: '', 
				monthly_contribution: '', 
				category: 'general', 
				priority: 'medium',
				autoContribute: false,
				contributionSource: 'checking',
				isActive: true
			});
		} catch (e) {
			const action = editingGoal ? 'update' : 'create';
			toast.error(e?.response?.data?.message || `Failed to ${action} goal`);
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
					<Label>Current Amount</Label>
					<Input type="number" value={form.current_amount} onChange={(e) => setForm(f => ({...f, current_amount: e.target.value}))} />
				</div>
				<div className="space-y-2">
					<Label>Target Date</Label>
					<DatePicker value={form.target_date} onChange={(val) => setForm(f => ({...f, target_date: val}))} placeholder="Select target date" />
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
					<Select value={form.priority} onValueChange={(value) => setForm(f => ({...f, priority: value}))}>
						<SelectTrigger>
							<SelectValue placeholder="Select priority" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="low">Low</SelectItem>
							<SelectItem value="medium">Medium</SelectItem>
							<SelectItem value="high">High</SelectItem>
						</SelectContent>
					</Select>
				</div>
				<div className="space-y-2 md:col-span-2">
					<div className="flex items-center space-x-2">
						<Checkbox 
							id="autoContribute" 
							checked={form.autoContribute}
							onCheckedChange={(checked) => setForm(f => ({...f, autoContribute: checked}))}
						/>
						<Label htmlFor="autoContribute">Enable automatic contributions</Label>
					</div>
				</div>
				{form.autoContribute && (
					<div className="space-y-2">
						<Label>Contribution Source</Label>
						<Select value={form.contributionSource} onValueChange={(value) => setForm(f => ({...f, contributionSource: value}))}>
							<SelectTrigger>
								<SelectValue placeholder="Select source" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="checking">Checking Account</SelectItem>
								<SelectItem value="savings">Savings Account</SelectItem>
								<SelectItem value="investment">Investment Account</SelectItem>
							</SelectContent>
						</Select>
					</div>
				)}
				<div className="space-y-2 md:col-span-2">
					<div className="flex items-center space-x-2">
						<Checkbox 
							id="isActive" 
							checked={form.isActive}
							onCheckedChange={(checked) => setForm(f => ({...f, isActive: checked}))}
						/>
						<Label htmlFor="isActive">Goal is active</Label>
					</div>
				</div>
			</div>
			<Button type="submit" disabled={loading}>
				{loading ? 'Saving…' : editingGoal ? 'Update Goal' : 'Create Goal'}
			</Button>
		</form>
	);
}
