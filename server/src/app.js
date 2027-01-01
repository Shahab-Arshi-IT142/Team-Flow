import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { createAuthenticate } from './middleware/authenticate.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import { createAuthRouter } from './routes/auth.routes.js'
import { createProjectsRouter } from './routes/projects.routes.js'
import { createTasksRouter } from './routes/tasks.routes.js'
import { createTeamsRouter } from './routes/teams.routes.js'
import { createUsersRouter } from './routes/users.routes.js'
import { AppError } from './utils/AppError.js'

export function createApp(environment, databaseConnection) {
  const app = express()
  const authenticate = createAuthenticate(environment.JWT_SECRET)

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({
    origin(origin, callback) {
      if (!origin || environment.CLIENT_ORIGINS.includes(origin)) {
        callback(null, true)
        return
      }
      callback(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'This origin is not allowed to access the API.'))
    },
  }))
  app.use(express.json({ limit: '64kb' }))

  app.get('/api/health', (_request, response) => {
    const databaseReady = databaseConnection.readyState === 1
    response.status(databaseReady ? 200 : 503).json({
      status: databaseReady ? 'ok' : 'unavailable',
      database: databaseReady ? 'connected' : 'disconnected',
    })
  })

  app.use('/api/auth', createAuthRouter(environment, authenticate))
  app.use('/api', authenticate)
  app.use('/api/projects', createProjectsRouter())
  app.use('/api/teams', createTeamsRouter())
  app.use('/api', createTasksRouter())
  app.use('/api/users', createUsersRouter())
  app.use(notFound)
  app.use(errorHandler)

  return app
}
