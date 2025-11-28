type IdempotencyRecord<T> = {
	result: T
	createdAt: Date
}

export class IdempotencyStore {
	private store = new Map<string, IdempotencyRecord<unknown>>()

	get<T>(key: string): T | null {
		const record = this.store.get(key)
		return (record?.result as T) ?? null
	}

	set<T>(key: string, result: T): void {
		this.store.set(key, { result, createdAt: new Date() })
	}
}

export const idempotencyStore = new IdempotencyStore()
