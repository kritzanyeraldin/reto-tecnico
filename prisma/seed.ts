import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Prisma } from '../generated/prisma/client.ts'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
	throw new Error('DATABASE_URL is not set in environment variables')
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
	const users = [
		{
			name: 'Ada Lovelace',
			email: 'ada.lovelace@example.com'
		},
		{
			name: 'Alan Turing',
			email: 'alan.turing@example.com'
		},
		{
			name: 'Grace Hopper',
			email: 'grace.hopper@example.com'
		}
	]

	await prisma.user.createMany({
		data: users,
		skipDuplicates: true
	})

	const products = [
		{
			name: 'Wireless Mechanical Keyboard',
			price: new Prisma.Decimal('129.99'),
			stock: 35
		},
		{
			name: 'Noise-Cancelling Headphones',
			price: new Prisma.Decimal('249.50'),
			stock: 20
		},
		{
			name: '4K USB-C Monitor',
			price: new Prisma.Decimal('389.00'),
			stock: 12
		},
		{
			name: 'Ergonomic Office Chair',
			price: new Prisma.Decimal('279.95'),
			stock: 18
		},
		{
			name: 'Laptop Stand with Cooling',
			price: new Prisma.Decimal('64.90'),
			stock: 50
		}
	]

	await prisma.product.createMany({
		data: products,
		skipDuplicates: true
	})
}

main()
	.then(async () => {
		console.log('Seed data inserted successfully')
	})
	.catch(async error => {
		console.error('Error seeding database:', error)
		process.exitCode = 1
	})
	.finally(async () => {
		await prisma.$disconnect()
	})
