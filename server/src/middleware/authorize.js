import { AppError } from '../utils/AppError.js'

export function requireRoles(...roles) {
  const allowedRoles = new Set(roles)

  return (request, _response, next) => {
    if (!request.user) {
      return next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'Sign in to continue.'))
    }
    if (!allowedRoles.has(request.user.role)) {
      return next(new AppError(403, 'ROLE_REQUIRED', 'You do not have permission to perform this action.'))
    }
    return next()
  }
}
