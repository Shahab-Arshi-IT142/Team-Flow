import mongoose from 'mongoose'

export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
  })
  return mongoose.connection
}

export async function disconnectDatabase() {
  await mongoose.disconnect()
}
