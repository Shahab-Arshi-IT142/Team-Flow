import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) })

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).optional(),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/teamflow'),
  JWT_SECRET: z.string()
    .min(32, 'JWT_SECRET must be at least 32 characters')
    .refine((secret) => !secret.startsWith('replace-with-'), 'Set a private JWT_SECRET before starting the server'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  CLIENT_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
})

export function getEnvironment() {
  const result = environmentSchema.safeParse(process.env)
  if (!result.success) {
    const details = result.error.issues
      .map(({ path, message }) => `${path.join('.')}: ${message}`)
      .join('; ')
    throw new Error(`Invalid server environment: ${details}`)
  }

  return {
    ...result.data,
    CLIENT_ORIGINS: result.data.CLIENT_ORIGINS.split(',').map((origin) => origin.trim()),
  }
}
