import { z } from 'zod';

export const userProfileSchema = z.object({
	full_name: z.string().min(1),
	email: z.string().email(),
	phone: z.string().optional(),
	date_of_birth: z.string().optional(),
	avatar_url: z.string().url().optional(),
});


