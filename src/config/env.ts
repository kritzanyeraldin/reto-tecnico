import { envSchema } from '../schemas/env.schema.ts'
import dotenv from 'dotenv'

dotenv.config()
const parsedEnv = envSchema.safeParse(process.env)

if (!parsedEnv.success) {
	console.error('Invalid environment variables:')
	parsedEnv.error.issues.forEach(error => {
		console.error(`- ${error.path.join('.')}: ${error.message}`)
	})

	process.exit(1)
}

export const env = parsedEnv.data
