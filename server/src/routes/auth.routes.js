import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { rateLimit } from 'express-rate-limit'
import { User } from '../models/User.js'
import { validateBody } from '../middleware/validate.js'
import { loginSchema, registerSchema } from '../utils/schemas.js'
import { AppError } from '../utils/AppError.js'

export function createAuthRouter(environment, authenticate) {
  const router = Router()
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: { code: 'TOO_MANY_ATTEMPTS', message: 'Too many authentication attempts. Try again later.' },
    },
  })

  function createSession(user) {
    const token = jwt.sign(
      { sub: user.id },
      environment.JWT_SECRET,
      { expiresIn: environment.JWT_EXPIRES_IN },
    )
    return { token, user: user.toJSON() }
  }

  router.post('/register', authLimiter, validateBody(registerSchema), async (request, response) => {
    const passwordHash = await bcrypt.hash(request.body.password, 12)
    const user = await User.create({
      name: request.body.name,
      email: request.body.email,
      passwordHash,
    })
    response.status(201).json(createSession(user))
  })

  router.post('/login', authLimiter, validateBody(loginSchema), async (request, response) => {
    const user = await User.findOne({ email: request.body.email })
      .select('+passwordHash')
    const passwordMatches = user
      ? await bcrypt.compare(request.body.password, user.passwordHash)
      : false

    if (!user || !user.isActive || !passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
    }
    response.json(createSession(user))
  })

  router.get('/me', authenticate, (request, response) => {
    response.json({ user: request.user.toJSON() })
  })

  return router
}
