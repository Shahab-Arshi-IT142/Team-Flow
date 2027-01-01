import assert from 'node:assert/strict'
import test from 'node:test'
import { requireRoles } from '../src/middleware/authorize.js'
import { ROLE_VALUES, ROLES } from '../src/constants/roles.js'

test('administrator-only middleware denies all other global roles', () => {
  const authorizeAdministrator = requireRoles(ROLES.ADMINISTRATOR)

  let authenticationError
  authorizeAdministrator({}, {}, (nextError) => {
    authenticationError = nextError
  })
  assert.equal(authenticationError?.status, 401)
  assert.equal(authenticationError?.code, 'AUTHENTICATION_REQUIRED')

  for (const role of ROLE_VALUES.filter((value) => value !== ROLES.ADMINISTRATOR)) {
    let error
    authorizeAdministrator({ user: { role } }, {}, (nextError) => {
      error = nextError
    })
    assert.equal(error?.status, 403)
    assert.equal(error?.code, 'ROLE_REQUIRED')
  }

  let error
  let passed = false
  authorizeAdministrator({ user: { role: ROLES.ADMINISTRATOR } }, {}, (nextError) => {
    error = nextError
    passed = !nextError
  })
  assert.equal(error, undefined)
  assert.equal(passed, true)
})
