import { setTimeout as delay } from 'timers/promises'
import { DomainEventTypes, type DomainEventType } from '../domain/events.ts'
import { EventRepository } from '../repositories/event.repository.ts'
import { EmailService } from '../services/email.service.ts'
import type { DomainEvent } from '../../generated/prisma/client.ts'

const POLL_INTERVAL_MS = 1000
const BATCH_SIZE = 10
const MAX_RETRIES = 5
const BACKOFF_BASE_MS = 1000

const eventRepository = new EventRepository()
const emailService = new EmailService()

type EventHandler = (event: DomainEvent) => Promise<void>

const handlers: Record<DomainEventType, EventHandler> = {
	[DomainEventTypes.ORDER_CREATED]: async event => {
		const payload = event.payload as {
			orderId: string
			email: string
		}
		await emailService.sendOrderConfirmation(payload.email, payload.orderId)
	},
	[DomainEventTypes.PAYMENT_SUCCEEDED]: async event => {
		const payload = event.payload as {
			orderId: string
			email: string
		}
		await emailService.sendPaymentReceipt(payload.email, payload.orderId)
	}
}

async function processEvent(event: DomainEvent) {
	const handler = handlers[event.type as DomainEventType]
	if (!handler) {
		await eventRepository.markProcessed(event.id)
		return
	}

	try {
		await handler(event)
		await eventRepository.markProcessed(event.id)
	} catch (error) {
		const retryCount = event.retryCount + 1
		const backoffMs = BACKOFF_BASE_MS * Math.pow(2, retryCount - 1)
		const nextRetryAt = new Date(Date.now() + backoffMs)
		await eventRepository.markFailed(event.id, retryCount, nextRetryAt)
	}
}

async function poll() {
	const events = await eventRepository.fetchPending(new Date(), BATCH_SIZE, MAX_RETRIES)
	for (const event of events) {
		await processEvent(event)
	}
}

async function main() {
	while (true) {
		await poll()
		await delay(POLL_INTERVAL_MS)
	}
}

main().catch(error => {
	console.error('[worker] Fatal error', error)
	process.exit(1)
})
