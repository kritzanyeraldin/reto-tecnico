import { Router } from 'express'
import {
	createOrder,
	getOrderById,
	getUserOrders,
	payOrder,
	handlePaymentWebhook
} from '../controllers/order.controller.ts'
import { validateRequest } from '../middlewares/validate-request.ts'
import {
	createOrderSchema,
	orderIdParamSchema,
	userIdParamSchema,
	userOrdersQuerySchema,
	paymentWebhookSchema
} from '../schemas/order.schema.ts'

const router = Router()

router.post(
	'/orders',
	validateRequest({ body: createOrderSchema }),
	createOrder
)

router.get(
	'/orders/:orderId',
	validateRequest({ params: orderIdParamSchema }),
	getOrderById
)

router.get(
	'/users/:userId/orders',
	validateRequest({ params: userIdParamSchema, query: userOrdersQuerySchema }),
	getUserOrders
)

router.post(
	'/orders/:orderId/pay',
	validateRequest({ params: orderIdParamSchema }),
	payOrder
)

router.post(
	'/webhooks/payments',
	validateRequest({ body: paymentWebhookSchema }),
	handlePaymentWebhook
)

export const ordersRouter = router
