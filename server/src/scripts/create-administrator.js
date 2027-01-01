import bcrypt from 'bcryptjs'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { getEnvironment } from '../config/env.js'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { User } from '../models/User.js'
import { ROLES } from '../constants/roles.js'
import { adminUserCreateSchema } from '../utils/schemas.js'

const prompts = createInterface({ input: stdin, output: stdout })

function promptPassword() {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this command from an interactive terminal to enter the administrator password securely.')
  }

  stdout.write('Administrator password: ')
  stdin.setRawMode(true)
  stdin.resume()

  return new Promise((resolve, reject) => {
    let password = ''
    const finish = (error) => {
      stdin.removeListener('data', handleInput)
      stdin.setRawMode(false)
      stdout.write('\n')
      if (error) reject(error)
      else resolve(password)
    }
    const handleInput = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          finish(new Error('Password entry was cancelled.'))
          return
        }
        if (character === '\r' || character === '\n') {
          finish()
          return
        }
        if (character === '\u007f' || character === '\b') {
          password = Array.from(password).slice(0, -1).join('')
        } else {
          password += character
        }
      }
    }
    stdin.on('data', handleInput)
  })
}

try {
  const environment = getEnvironment()
  await connectDatabase(environment.MONGODB_URI)

  if (await User.exists({})) {
    throw new Error('Administrator bootstrap is only allowed before any user account exists.')
  }

  const name = (await prompts.question('Administrator name: ')).trim()
  const email = (await prompts.question('Administrator email: ')).trim()
  prompts.close()
  const password = await promptPassword()
  const result = adminUserCreateSchema.safeParse({
    name,
    email,
    initialPassword: password,
    role: ROLES.ADMINISTRATOR,
  })
  if (!result.success) {
    throw new Error('Provide a valid name, email, and password between 8 and 72 bytes.')
  }

  const passwordHash = await bcrypt.hash(result.data.initialPassword, 12)
  const administrator = await User.create({
    name: result.data.name,
    email: result.data.email,
    passwordHash,
    role: ROLES.ADMINISTRATOR,
  })
  console.log(`Created initial administrator: ${administrator.email}`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  prompts.close()
  await disconnectDatabase()
}
