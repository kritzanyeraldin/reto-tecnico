export type HttpErrorParams = {
  code: number;
  message: string;
  errors?: unknown;
};

export class HttpError extends Error {
  public readonly code: number;
  public readonly errors?: unknown;

	constructor({ code, message, errors }: HttpErrorParams) {
		super(message)
		this.code = code
		this.errors = errors
		this.message = message
		this.stack = undefined
	}
}
