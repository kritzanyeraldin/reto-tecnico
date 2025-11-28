import { z } from 'zod'

export const createOrderSchema = z.object({
	userId: z.string().uuid(),
	items: z
		.array(
			z.object({
				productId: z.string().uuid(),
				quantity: z.number().int().positive()
			})
		)
		.min(1)
})

export const orderIdParamSchema = z.object({
	orderId: z.string().uuid()
})

export const userIdParamSchema = z.object({
	userId: z.string().uuid()
})

export const userOrdersQuerySchema = z.object({
	page: z.coerce.number().int().positive().default(1),
	pageSize: z.coerce.number().int().positive().max(50).default(10)
})

export const paymentWebhookSchema = z.object({
	eventId: z.string().min(1),
	orderId: z.string().uuid(),
	status: z.enum(['paid', 'failed'])
})
