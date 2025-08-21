import { z } from 'zod';

export const billCreateSchema = z.object({
	name: z.string().min(1),
	vendor: z.string().min(1),
	amount: z.number().positive(),
	due_date: z.string().min(1),
	category: z.string().min(1),
	frequency: z.string().optional(),
	autopay_enabled: z.boolean().optional(),
});


