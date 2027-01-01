import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import { createApp } from '../src/app.js'

const environment = {
  JWT_SECRET: 'a-local-test-secret-that-is-at-least-32-characters',
  JWT_EXPIRES_IN: '1d',
  CLIENT_ORIGINS: ['http://localhost:5173'],
}

async function withServer(databaseReadyState, run) {
  const app = createApp(environment, { readyState: databaseReadyState })
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address()

  try {
    await run(`http://127.0.0.1:${port}`)
  } finally {
    server.close()
    await once(server, 'close')
  }
}

test('health endpoint reports MongoDB readiness', async () => {
  await withServer(1, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { status: 'ok', database: 'connected' })
  })

  await withServer(0, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`)
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), { status: 'unavailable', database: 'disconnected' })
  })
})

test('protected API routes require a bearer token', async () => {
  await withServer(1, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/projects`)
    assert.equal(response.status, 401)
    assert.equal((await response.json()).error.code, 'AUTHENTICATION_REQUIRED')
  })
})

test('public registration is unavailable and administrator user APIs require authentication', async () => {
  await withServer(1, async (baseUrl) => {
    const registration = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Public User',
        email: 'public@example.com',
        password: 'safe-password',
      }),
    })
    assert.equal(registration.status, 401)
    assert.equal((await registration.json()).error.code, 'AUTHENTICATION_REQUIRED')

    const listUsers = await fetch(`${baseUrl}/api/admin/users`)
    assert.equal(listUsers.status, 401)

    const createUser = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'New User',
        email: 'new@example.com',
        initialPassword: 'safe-password',
        role: 'administrator',
      }),
    })
    assert.equal(createUser.status, 401)
  })
})

test('invalid JSON receives a client error response', async () => {
  await withServer(1, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{',
    })
    assert.equal(response.status, 400)
    assert.equal((await response.json()).error.code, 'INVALID_JSON')
  })
})
