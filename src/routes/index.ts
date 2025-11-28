import type { Express } from 'express'
import { ordersRouter } from './orders.routes.ts'
import { healthRouter } from './health.routes.ts'

export const registerRoutes = (app: Express) => {
	app.use('/health', healthRouter)
	app.use('/api', ordersRouter)
}
