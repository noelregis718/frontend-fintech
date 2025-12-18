import { z } from 'zod';

export const billCreateSchema = z.object({
	name: z.string().min(1, 'Bill name is required'),
	vendor: z.string().min(1, 'Vendor is required'),
	amount: z.number().positive('Amount must be greater than 0'),
	dueDate: z.string().min(1, 'Due date is required'),
	category: z.string().min(1, 'Category is required'),
	frequency: z.string().optional().default('monthly'),
	isRecurring: z.boolean().optional().default(true),
	autopayEnabled: z.boolean().optional().default(false),
	notificationDaysBefore: z.number().optional().default(3),
	lateFeeAmount: z.number().optional().default(0)
});


