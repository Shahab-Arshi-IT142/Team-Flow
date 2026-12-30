import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'
import { AppError } from '../utils/AppError.js'

export function createAuthenticate(jwtSecret) {
  return async (request, _response, next) => {
    const [scheme, token] = (request.headers.authorization ?? '').split(' ')
    if (scheme !== 'Bearer' || !token) {
      return next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'Sign in to continue.'))
    }

    try {
      const payload = jwt.verify(token, jwtSecret)
      const user = await User.findOne({ _id: payload.sub, isActive: true })
      if (!user) {
        return next(new AppError(401, 'INVALID_SESSION', 'This session is no longer valid.'))
      }
      request.user = user
      return next()
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
        return next(new AppError(401, 'INVALID_SESSION', 'This session is no longer valid.'))
      }
      return next(error)
    }
  }
}
