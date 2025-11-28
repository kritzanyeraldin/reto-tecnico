export class EmailService {
	private sentKeys = new Set<string>()

	private markSent(type: string, to: string, orderId: string): boolean {
		const key = `${type}:${to}:${orderId}`
		if (this.sentKeys.has(key)) return false
		this.sentKeys.add(key)
		return true
	}

	async sendOrderConfirmation(to: string, orderId: string) {
		if (!this.markSent('order_confirmation', to, orderId)) return
		console.log(`[email] Order confirmation sent to ${to} for order ${orderId}`)
	}

	async sendPaymentReceipt(to: string, orderId: string) {
		if (!this.markSent('payment_receipt', to, orderId)) return
		console.log(`[email] Payment receipt sent to ${to} for order ${orderId}`)
	}
}
