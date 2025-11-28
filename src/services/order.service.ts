import status from 'http-status'
import { Prisma, $Enums } from '../../generated/prisma/client.ts'
import { prisma } from '../config/prisma.ts'
import { HttpError } from '../errors/HttpError.ts'
import { idempotencyStore } from '../utils/idempotency-store.ts'
import {
	OrderRepository,
	type CreateOrderItemInput
} from '../repositories/order.repository.ts'
import { ProductRepository } from '../repositories/product.repository.ts'
import { UserRepository } from '../repositories/user.repository.ts'
import { PaymentService } from './payment.service.ts'
import { EventRepository } from '../repositories/event.repository.ts'
import { DomainEventTypes } from '../domain/events.ts'

export type CreateOrderDto = {
	userId: string
	items: Array<{ productId: string; quantity: number }>
}

export type PaginatedOrders = {
	data: Awaited<ReturnType<OrderRepository['findUserOrders']>>
	pagination: {
		page: number
		pageSize: number
		total: number
	}
}

export type PaymentWebhookDto = {
	eventId: string
	orderId: string
	status: 'paid' | 'failed'
}

export class OrderService {
	constructor(
		private readonly orderRepository: OrderRepository,
		private readonly productRepository: ProductRepository,
		private readonly userRepository: UserRepository,
		private readonly paymentService: PaymentService,
		private readonly eventRepository: EventRepository
	) {}

	async createOrder(input: CreateOrderDto, idempotencyKey?: string) {
		if (idempotencyKey) {
			const cached =
				idempotencyStore.get<Awaited<ReturnType<OrderRepository['findOrderWithItems']>>>(
					idempotencyKey
				)
			if (cached) return cached
		}

		try {
			const order = await prisma.$transaction(async tx => {
				const user = await this.userRepository.findById(input.userId, tx)
				if (!user) {
					throw new HttpError({
						code: status.NOT_FOUND,
						message: 'User not found'
					})
				}

				const uniqueProductIds = [...new Set(input.items.map(item => item.productId))]
				const products = await this.productRepository.findManyByIds(tx, uniqueProductIds)

				if (products.length !== uniqueProductIds.length) {
					throw new HttpError({
						code: status.NOT_FOUND,
						message: 'One or more products were not found'
					})
				}

				const itemsWithPricing: CreateOrderItemInput[] = input.items.map(item => {
					const product = products.find(p => p.id === item.productId)!
					return {
						productId: item.productId,
						quantity: item.quantity,
						unitPrice: product.price
					}
				})

				await this.productRepository.decrementStockWithCheck(tx, input.items)

				const total = itemsWithPricing.reduce(
					(acc, item) => acc.plus(item.unitPrice.mul(item.quantity)),
					new Prisma.Decimal(0)
				)

				const order = await this.orderRepository.createOrder(tx, {
					userId: input.userId,
					status: $Enums.OrderStatus.CREATED,
					total
				})

				await this.orderRepository.createOrderItems(tx, order.id, itemsWithPricing)

				await this.eventRepository.createEvent(tx, {
					type: DomainEventTypes.ORDER_CREATED,
					payload: {
						orderId: order.id,
						userId: user.id,
						email: user.email,
						total: total.toString(),
						items: input.items
					},
					idempotencyKey: idempotencyKey ?? order.id
				})

				return this.orderRepository.findOrderWithItems(order.id, tx)
			})

			if (idempotencyKey) {
				idempotencyStore.set(idempotencyKey, order)
			}

			return order
		} catch (error) {
			if (error instanceof Error && error.message.startsWith('INSUFFICIENT_STOCK')) {
				throw new HttpError({
					code: status.BAD_REQUEST,
					message: 'Insufficient stock for one or more products'
				})
			}
			throw error
		}
	}

	async getOrderById(orderId: string) {
		const order = await this.orderRepository.findOrderWithItems(orderId)
		if (!order) {
			throw new HttpError({
				code: status.NOT_FOUND,
				message: 'Order not found'
			})
		}
		return order
	}

	async getUserOrders(userId: string, page: number, pageSize: number): Promise<PaginatedOrders> {
		const user = await this.userRepository.findById(userId)
		if (!user) {
			throw new HttpError({
				code: status.NOT_FOUND,
				message: 'User not found'
			})
		}

		const skip = (page - 1) * pageSize
		const [orders, total] = await Promise.all([
			this.orderRepository.findUserOrders(userId, skip, pageSize),
			this.orderRepository.countUserOrders(userId)
		])

		return {
			data: orders,
			pagination: {
				page,
				pageSize,
				total
			}
		}
	}

	async payOrder(orderId: string) {
		return prisma.$transaction(async tx => {
			const order = await this.orderRepository.findOrderWithItems(orderId, tx)
			if (!order) {
				throw new HttpError({
					code: status.NOT_FOUND,
					message: 'Order not found'
				})
			}

			if (order.status === $Enums.OrderStatus.PAID) {
				return order
			}

			if (
				order.status === $Enums.OrderStatus.CANCELLED ||
				order.status === $Enums.OrderStatus.SHIPPED
			) {
				throw new HttpError({
					code: status.BAD_REQUEST,
					message: `Order cannot be paid in status ${order.status}`
				})
			}

			try {
				const paymentResult = await this.paymentService.processPayment(order.total)

				const nextStatus =
					paymentResult.status === 'paid'
						? $Enums.OrderStatus.PAID
						: $Enums.OrderStatus.FAILED

				const updated = await tx.order.update({
					where: { id: orderId },
					data: { status: nextStatus },
					include: { items: true, user: true }
				})

				if (nextStatus === $Enums.OrderStatus.PAID) {
					await this.eventRepository.createEvent(tx, {
						type: DomainEventTypes.PAYMENT_SUCCEEDED,
						payload: {
							orderId: updated.id,
							userId: updated.userId,
							email: updated.user.email
						},
						idempotencyKey: `payment:${updated.id}`
					})
				}

				return updated
			} catch (error) {
				const failed = await tx.order.update({
					where: { id: orderId },
					data: { status: $Enums.OrderStatus.FAILED },
					include: { items: true, user: true }
				})
				return failed
			}
		})
	}

	async handlePaymentWebhook(input: PaymentWebhookDto) {
		const cacheKey = `payment-webhook:${input.eventId}`
		const cached =
			idempotencyStore.get<Awaited<ReturnType<OrderRepository['findOrderWithItems']>>>(cacheKey)
		if (cached) return cached

		const updated = await prisma.$transaction(async tx => {
			const order = await this.orderRepository.findOrderWithItems(input.orderId, tx)
			if (!order) {
				throw new HttpError({
					code: status.NOT_FOUND,
					message: 'Order not found'
				})
			}

			if (order.status === $Enums.OrderStatus.PAID && input.status === 'failed') {
				return order
			}

			if (
				order.status === $Enums.OrderStatus.CANCELLED ||
				order.status === $Enums.OrderStatus.SHIPPED
			) {
				throw new HttpError({
					code: status.BAD_REQUEST,
					message: `Order cannot change state in status ${order.status}`
				})
			}

			const nextStatus =
				input.status === 'paid' ? $Enums.OrderStatus.PAID : $Enums.OrderStatus.FAILED

			const updatedOrder = await tx.order.update({
				where: { id: order.id },
				data: { status: nextStatus },
				include: { items: true, user: true }
			})

			if (nextStatus === $Enums.OrderStatus.PAID) {
				await this.eventRepository.createEvent(tx, {
					type: DomainEventTypes.PAYMENT_SUCCEEDED,
					payload: {
						orderId: updatedOrder.id,
						userId: updatedOrder.userId,
						email: updatedOrder.user.email
					},
					idempotencyKey: `payment:${updatedOrder.id}`
				})
			}

			return updatedOrder
		})

		idempotencyStore.set(cacheKey, updated)
		return updated
	}
}
