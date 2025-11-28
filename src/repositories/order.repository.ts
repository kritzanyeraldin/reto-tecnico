import type { Prisma, $Enums } from '../../generated/prisma/client.ts'
import { prisma } from '../config/prisma.ts'

export type CreateOrderItemInput = {
	productId: string
	quantity: number
	unitPrice: Prisma.Decimal
}

type Client = Prisma.TransactionClient | typeof prisma

export class OrderRepository {
	createOrder(
		tx: Prisma.TransactionClient,
		data: { userId: string; status: $Enums.OrderStatus; total: Prisma.Decimal }
	) {
		return tx.order.create({ data })
	}

	createOrderItems(tx: Prisma.TransactionClient, orderId: string, items: CreateOrderItemInput[]) {
		return tx.orderItem.createMany({
			data: items.map(item => ({
				orderId,
				productId: item.productId,
				quantity: item.quantity,
				unitPrice: item.unitPrice
			}))
		})
	}

	findOrderWithItems(orderId: string, client: Client = prisma) {
		return client.order.findUnique({
			where: { id: orderId },
			include: { items: true, user: true }
		})
	}

	findUserOrders(userId: string, skip: number, take: number) {
		return prisma.order.findMany({
			where: { userId },
			include: { items: true },
			orderBy: { createdAt: 'desc' },
			skip,
			take
		})
	}

	countUserOrders(userId: string) {
		return prisma.order.count({
			where: { userId }
		})
	}

	updateStatus(
		orderId: string,
		status: $Enums.OrderStatus,
		tx?: Prisma.TransactionClient
	) {
		const client = tx ?? prisma
		return client.order.update({
			where: { id: orderId },
			data: { status },
			include: { items: true, user: true }
		})
	}
}
