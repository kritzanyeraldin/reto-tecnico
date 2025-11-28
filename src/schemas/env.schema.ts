import z from 'zod'

export const envSchema = z.object({
	PORT: z.string().min(1, 'PORT must be a non-empty string').transform(Number),
	DATABASE_URL: z
		.string()
		.min(1)
		.refine(
			val => val.startsWith('postgres://') || val.startsWith('postgresql://'),
			{ message: 'DATABASE_URL must be a valid PostgreSQL connection string' }
		)
})
