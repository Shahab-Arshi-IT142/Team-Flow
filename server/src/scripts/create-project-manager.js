import bcrypt from 'bcryptjs'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { getEnvironment } from '../config/env.js'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { User } from '../models/User.js'

const prompts = createInterface({ input: stdin, output: stdout })

function promptPassword() {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this command from an interactive terminal to enter the manager password securely.')
  }

  stdout.write('Project manager password: ')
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

  if (await User.exists({ role: 'project_manager' })) {
    throw new Error('A project manager already exists. Create additional users through the application.')
  }

  const name = (await prompts.question('Project manager name: ')).trim()
  const email = (await prompts.question('Project manager email: ')).trim().toLowerCase()
  prompts.close()
  const password = await promptPassword()
  if (!name || !email || Buffer.byteLength(password, 'utf8') < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Provide a name, valid email, and a password between 8 and 72 bytes.')
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const manager = await User.create({ name, email, passwordHash, role: 'project_manager' })
  console.log(`Created initial project manager: ${manager.email}`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  prompts.close()
  await disconnectDatabase()
}
