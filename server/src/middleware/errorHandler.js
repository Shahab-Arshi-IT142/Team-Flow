import mongoose from 'mongoose'
import { AppError } from '../utils/AppError.js'

export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return

  if (error?.type === 'entity.parse.failed') {
    response.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Request body must contain valid JSON.' },
    })
    return
  }

  if (error?.type === 'entity.too.large') {
    response.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds the allowed size.' },
    })
    return
  }

  if (error instanceof mongoose.Error.VersionError) {
    response.status(409).json({
      error: {
        code: 'CONCURRENT_UPDATE',
        message: 'This record changed in another request. Reload it and try again.',
      },
    })
    return
  }

  if (error?.code === 11000) {
    response.status(409).json({
      error: { code: 'ALREADY_EXISTS', message: 'A record with this value already exists.' },
    })
    return
  }

  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    response.status(400).json({
      error: { code: 'INVALID_DATA', message: 'The submitted data is invalid.' },
    })
    return
  }

  if (error instanceof AppError) {
    response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    })
    return
  }

  console.error(error)
  response.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' },
  })
}
