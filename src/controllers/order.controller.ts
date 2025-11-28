import { responseBuilder } from '../utils/response-builder.ts'
import { OrderService } from '../services/order.service.ts'
import { OrderRepository } from '../repositories/order.repository.ts'
import { ProductRepository } from '../repositories/product.repository.ts'
import { UserRepository } from '../repositories/user.repository.ts'
import { PaymentService } from '../services/payment.service.ts'
import { EventRepository } from '../repositories/event.repository.ts'
import type { Request, Response, NextFunction } from 'express'

const orderService = new OrderService(
	new OrderRepository(),
	new ProductRepository(),
	new UserRepository(),
	new PaymentService(),
	new EventRepository()
)

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const idempotencyKey = req.header('Idempotency-Key') ?? undefined
		const order = await orderService.createOrder(req.body, idempotencyKey)
		return res
			.status(201)
			.json(responseBuilder.success('Order created successfully', order))
	} catch (error) {
		next(error)
	}
}

export const getOrderById = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const { orderId } = req.params
		const order = await orderService.getOrderById(orderId)
		return res.json(responseBuilder.success('Order retrieved', order))
	} catch (error) {
		next(error)
	}
}

export const getUserOrders = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const { userId } = req.params
		const page = Number(req.query.page ?? 1)
		const pageSize = Number(req.query.pageSize ?? 10)

		const result = await orderService.getUserOrders(userId, page, pageSize)
		return res.json(responseBuilder.success('Orders retrieved', result))
	} catch (error) {
		next(error)
	}
}

export const payOrder = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const { orderId } = req.params
		const order = await orderService.payOrder(orderId)
		return res.json(responseBuilder.success('Payment processed', order))
	} catch (error) {
		next(error)
	}
}

export const handlePaymentWebhook = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const result = await orderService.handlePaymentWebhook(req.body)
		return res.status(202).json(responseBuilder.success('Webhook processed', result))
	} catch (error) {
		next(error)
	}
}
