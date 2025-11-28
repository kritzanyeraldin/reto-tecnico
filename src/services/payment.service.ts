import { setTimeout as delay } from 'timers/promises'
import { Prisma } from '../../generated/prisma/client.ts'

export type PaymentResult = {
	status: 'paid' | 'failed'
}

export class PaymentService {
	async processPayment(amount: Prisma.Decimal): Promise<PaymentResult> {
		await delay(400)

		const success =
			Number(amount.toFixed(0)) % 5 !== 0 || Math.random() > 0.2

		return { status: success ? 'paid' : 'failed' }
	}
}
