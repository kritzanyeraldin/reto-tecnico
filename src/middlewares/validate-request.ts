import type { NextFunction, Request, Response } from 'express'
import type { ZodTypeAny, ZodError } from 'zod'

type Schemas = {
	body?: ZodTypeAny
	params?: ZodTypeAny
	query?: ZodTypeAny
}

export const validateRequest =
	(schemas: Schemas) => (req: Request, _res: Response, next: NextFunction) => {
		try {
			if (schemas.body) {
				const parsedBody = schemas.body.parse(req.body)
				req.body = parsedBody as typeof req.body
			}
			if (schemas.params) {
				const parsedParams = schemas.params.parse(req.params)
				Object.assign(
					req.params as unknown as Record<string, unknown>,
					parsedParams as Record<string, unknown>
				)
			}
			if (schemas.query) {
				const parsedQuery = schemas.query.parse(req.query)
				Object.assign(
					req.query as unknown as Record<string, unknown>,
					parsedQuery as Record<string, unknown>
				)
			}
			next()
		} catch (err) {
			next(err as ZodError)
		}
	}
