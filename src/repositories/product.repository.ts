import type { Prisma } from '../../generated/prisma/client.ts'
import { prisma } from '../config/prisma.ts'

type Client = Prisma.TransactionClient | typeof prisma

export class ProductRepository {
	findManyByIds(client: Client, ids: string[]) {
		return client.product.findMany({
			where: { id: { in: ids } }
		})
	}

	async decrementStockWithCheck(
		tx: Prisma.TransactionClient,
		items: Array<{ productId: string; quantity: number }>
	) {
		for (const item of items) {
			const result = await tx.product.updateMany({
				where: { id: item.productId, stock: { gte: item.quantity } },
				data: { stock: { decrement: item.quantity } }
			})

			if (result.count === 0) {
				throw new Error(`INSUFFICIENT_STOCK:${item.productId}`)
			}
		}
	}
}
