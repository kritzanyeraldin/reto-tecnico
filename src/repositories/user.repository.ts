import type { Prisma } from '../../generated/prisma/client.ts'
import { prisma } from '../config/prisma.ts'

type Client = Prisma.TransactionClient | typeof prisma

export class UserRepository {
	findById(id: string, client: Client = prisma) {
		return client.user.findUnique({
			where: { id }
		})
	}
}
