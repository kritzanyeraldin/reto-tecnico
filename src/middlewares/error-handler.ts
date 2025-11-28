import type { ErrorRequestHandler } from 'express'
import { HttpError } from '../errors/HttpError.ts'
import status from 'http-status'
import { z } from 'zod'
import { responseBuilder } from '../utils/response-builder.ts'
import { commonMessages } from '../messages/index.ts'

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
	if (err instanceof HttpError) {
		const response = responseBuilder.error(err.message, err.errors)
		return res.status(err.code).json(response)
	}

	if (err instanceof z.ZodError) {
		const errors = err.issues.map(issue => ({
			field: issue.path.join('.'),
			message: issue.message
		}))
		const response = responseBuilder.error(
			commonMessages.VALIDATION_ERROR,
			errors
		)
		return res.status(status.BAD_REQUEST).json(response)
	}

	const response = responseBuilder.error(commonMessages.INTERNAL_SERVER_ERROR, err)
	return res.status(status.INTERNAL_SERVER_ERROR).json(response)
}
