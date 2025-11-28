import type { Request, Response, NextFunction } from 'express'
import { responseBuilder } from '../utils/response-builder.ts'

export const healthCheck = (_req: Request, res: Response, _next: NextFunction) => {
	return res.status(200).json(responseBuilder.success('ok', { status: 'ok' }))
}
