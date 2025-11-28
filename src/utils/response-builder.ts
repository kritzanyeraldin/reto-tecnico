export type SuccessResponse<T = unknown> = {
	message: string
	data: T 
}

export type ErrorResponse = {
	message: string
	errors: unknown
}

export const responseBuilder = {
	success<T>(message = 'OK', data: T): SuccessResponse<T> {
		return {
			message,
			data
		}
	},
	error(message = 'ERROR', errors: unknown): ErrorResponse{
		return {
			message,
			errors
		}
	}
}
