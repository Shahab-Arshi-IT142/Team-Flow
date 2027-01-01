import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import { getEnvironment } from './config/env.js'

const environment = getEnvironment()
const databaseConnection = await connectDatabase(environment.MONGODB_URI)
const app = createApp(environment, databaseConnection)
const server = app.listen(environment.PORT, environment.HOST, () => {
  console.log(`TeamFlow API listening at http://${environment.HOST}:${environment.PORT}`)
})

let isShuttingDown = false
async function shutdown(signal) {
  if (isShuttingDown) return
  isShuttingDown = true
  console.log(`${signal} received; shutting down.`)

  server.close(async (error) => {
    if (error) {
      console.error(error)
      process.exitCode = 1
    }
    await disconnectDatabase()
  })
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
