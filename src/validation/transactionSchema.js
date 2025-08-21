import { z } from 'zod';

export const transactionCreateSchema = z.object({
	amount: z.number(),
	description: z.string().min(1),
	category: z.string().min(1),
	date: z.string().min(1),
	type: z.enum(['income', 'expense', 'transfer']).default('expense'),
	account: z.string().optional(),
	is_recurring: z.boolean().optional(),
	tax_deductible: z.boolean().optional(),
});


