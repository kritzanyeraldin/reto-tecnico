export const DomainEventTypes = {
	ORDER_CREATED: 'order_created',
	PAYMENT_SUCCEEDED: 'payment_succeeded'
} as const

export type DomainEventType =
	(typeof DomainEventTypes)[keyof typeof DomainEventTypes]
