import { z } from 'zod';

export const goalSchema = z.object({
	title: z.string().min(1, 'Title is required'),
	description: z.string().optional(),
	target_amount: z.preprocess((v) => (typeof v === 'string' ? parseFloat(v) : v), z.number().positive('Enter a positive amount')), 
	target_date: z.string().min(1, 'Target date is required'),
	monthly_contribution: z.preprocess((v) => (v === '' ? 0 : typeof v === 'string' ? parseFloat(v) : v), z.number().min(0).optional()),
	category: z.string().min(1),
	priority: z.enum(['high', 'medium', 'low']).default('medium'),
	autoContribute: z.boolean().optional().default(false),
	contributionSource: z.string().optional().default('checking'),
	current_amount: z.preprocess((v) => (v === '' ? 0 : typeof v === 'string' ? parseFloat(v) : v), z.number().min(0).optional().default(0)),
	isActive: z.boolean().optional().default(true)
});


