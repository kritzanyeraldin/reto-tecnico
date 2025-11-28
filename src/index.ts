import express from 'express'
import { env } from './config/env.ts'
import { registerRoutes } from './routes/index.ts'
import { errorHandler } from './middlewares/error-handler.ts'

const app = express()
app.use(express.json())

registerRoutes(app)

app.use(errorHandler)

app.listen(env.PORT, () => {
	console.log(`Server is running on port ${env.PORT}`)
})
