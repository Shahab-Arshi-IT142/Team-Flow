import { randomBytes, createHash, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import mongoose from 'mongoose'

const credentialHeaders = ['role', 'full name', 'email', 'password']
const startMarker = '<!-- teamflow-test-accounts:start -->'
const endMarker = '<!-- teamflow-test-accounts:end -->'

function tableCells(line) {
  const trimmed = line.trim()
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null
  return trimmed.slice(1, -1).split('|').map((cell) => cell.trim())
}

function findCredentialTable(lines, startIndex, endIndex) {
  for (let index = startIndex; index < endIndex; index += 1) {
    const header = tableCells(lines[index])
    if (!header || header.map((cell) => cell.toLowerCase()).join('|') !== credentialHeaders.join('|')) {
      continue
    }

    const rows = []
    for (let rowIndex = index + 2; rowIndex < endIndex; rowIndex += 1) {
      const cells = tableCells(lines[rowIndex])
      if (!cells) break
      if (cells.length !== credentialHeaders.length) {
        throw new Error('The local credential table contains a malformed row.')
      }
      rows.push({
        role: cells[0],
        fullName: cells[1],
        email: cells[2].toLowerCase(),
        password: cells[3],
      })
    }
    return rows
  }

  return null
}

export function assertSafeSeedEnvironment(environment, actualDatabaseName) {
  if (!['development', 'test'].includes(environment.NODE_ENV)) {
    throw new Error('Refusing to seed: NODE_ENV must be explicitly set to development or test.')
  }

  let databaseUrl
  try {
    databaseUrl = new URL(environment.MONGODB_URI)
  } catch {
    throw new Error('Refusing to seed: MONGODB_URI is not a valid MongoDB URL.')
  }

  const localHosts = new Set(['localhost', '127.0.0.1', '[::1]'])
  const databaseName = decodeURIComponent(databaseUrl.pathname.replace(/^\/+/, ''))
  if (
    databaseUrl.protocol !== 'mongodb:'
    || !localHosts.has(databaseUrl.hostname)
    || !['teamflow', 'teamflow_test'].includes(databaseName)
  ) {
    throw new Error('Refusing to seed: only the local teamflow or teamflow_test database is allowed.')
  }

  if (actualDatabaseName && actualDatabaseName !== databaseName) {
    throw new Error('Refusing to seed: the connected database does not match MONGODB_URI.')
  }

  return databaseName
}

export function stableObjectId(key) {
  const digest = createHash('sha256').update(`teamflow-development-seed:${key}`).digest('hex')
  return new mongoose.Types.ObjectId(digest.slice(0, 24))
}

export function generatePassword(existingPasswords = new Set()) {
  let password
  do {
    password = randomBytes(32).toString('base64url')
  } while (existingPasswords.has(password))
  existingPasswords.add(password)
  return password
}

export function parseCredentialRows(markdown) {
  const lines = markdown.split(/\r?\n/)
  const startIndex = lines.indexOf(startMarker)
  const endIndex = lines.indexOf(endMarker)

  if ((startIndex === -1) !== (endIndex === -1) || endIndex <= startIndex) {
    if (startIndex !== -1 || endIndex !== -1) {
      throw new Error('The local credential file has an incomplete managed section.')
    }
  }

  const rows = findCredentialTable(
    lines,
    startIndex === -1 ? 0 : startIndex + 1,
    endIndex === -1 ? lines.length : endIndex,
  )
  if (!rows) {
    throw new Error('The existing local credential file has no supported account table; refusing to overwrite it.')
  }
  return rows
}

export function mergeCredentialRows(existingRows, generatedRows) {
  const generatedEmails = new Set(generatedRows.map((row) => row.email.toLowerCase()))
  const unrelatedRows = existingRows.filter((row) => !generatedEmails.has(row.email.toLowerCase()))
  const merged = [...unrelatedRows, ...generatedRows]
  const emails = merged.map((row) => row.email.toLowerCase())
  if (new Set(emails).size !== emails.length) {
    throw new Error('The local credential file contains duplicate email addresses.')
  }
  return merged
}

export function renderCredentialTable(rows) {
  const header = '| Role | Full Name | Email | Password |'
  const separator = '| --- | --- | --- | --- |'
  const lines = rows.map(({ role, fullName, email, password }) => {
    for (const value of [role, fullName, email, password]) {
      if (!value || value.includes('|') || /[\r\n]/.test(value)) {
        throw new Error('Credential fields must be non-empty single-line table values.')
      }
    }
    return `| ${role} | ${fullName} | ${email} | ${password} |`
  })
  return [startMarker, header, separator, ...lines, endMarker].join('\n')
}

export function writeCredentialsFile(filePath, contents) {
  mkdirSync(path.dirname(filePath), { recursive: true })
  const temporaryPath = `${filePath}.${randomUUID()}.tmp`
  try {
    writeFileSync(temporaryPath, contents, { flag: 'wx', mode: 0o600 })
    renameSync(temporaryPath, filePath)
  } catch (error) {
    try {
      rmSync(temporaryPath, { force: true })
    } catch {
      // Preserve the original write/rename error.
    }
    throw error
  }
}
