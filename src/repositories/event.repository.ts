import { Prisma, type DomainEvent } from '../../generated/prisma/client.ts'
import { prisma } from '../config/prisma.ts'

type Client = Prisma.TransactionClient | typeof prisma

export type CreateEventInput = {
	type: string
	payload: Prisma.InputJsonValue
	idempotencyKey?: string | null
}

export class EventRepository {
	async createEvent(client: Client, input: CreateEventInput): Promise<DomainEvent> {
		try {
			return await client.domainEvent.create({
				data: {
					type: input.type,
					payload: input.payload,
					idempotencyKey: input.idempotencyKey ?? null
				}
			})
		} catch (error) {
			if (
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === 'P2002' &&
				input.idempotencyKey
			) {
				const existing = await client.domainEvent.findFirstOrThrow({
					where: { type: input.type, idempotencyKey: input.idempotencyKey }
				})
				return existing
			}
			throw error
		}
	}

	fetchPending(now: Date, limit: number, maxRetries: number) {
		return prisma.domainEvent.findMany({
			where: {
				OR: [
					{ status: 'PENDING' },
					{
						status: 'FAILED',
						retryCount: { lt: maxRetries },
						nextRetryAt: { lte: now }
					}
				]
			},
			orderBy: { createdAt: 'asc' },
			take: limit
		})
	}

	markProcessed(id: string) {
		return prisma.domainEvent.update({
			where: { id },
			data: {
				status: 'PROCESSED',
				nextRetryAt: null
			}
		})
	}

	markFailed(id: string, retryCount: number, nextRetryAt: Date) {
		return prisma.domainEvent.update({
			where: { id },
			data: {
				status: 'FAILED',
				retryCount,
				nextRetryAt
			}
		})
	}
}
