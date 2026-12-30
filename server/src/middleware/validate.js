import { AppError } from '../utils/AppError.js'

export function validateBody(schema) {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body)
    if (!result.success) {
      return next(new AppError(
        400,
        'VALIDATION_ERROR',
        'Request data is invalid.',
        result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      ))
    }
    request.body = result.data
    return next()
  }
}

export function validateObjectId(parameter = 'id') {
  return (request, _response, next) => {
    if (!/^[a-f\d]{24}$/i.test(request.params[parameter] ?? '')) {
      return next(new AppError(400, 'INVALID_ID', 'The requested ID is invalid.'))
    }
    return next()
  }
}
