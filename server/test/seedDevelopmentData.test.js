import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assertSafeSeedEnvironment,
  generatePassword,
  mergeCredentialRows,
  parseCredentialRows,
  renderCredentialTable,
  stableObjectId,
} from '../src/scripts/seed-development-data-utils.js'

test('seed guard requires an explicit development or test environment and local Team-Flow database', () => {
  const development = {
    NODE_ENV: 'development',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/teamflow',
  }
  assert.equal(assertSafeSeedEnvironment(development, 'teamflow'), 'teamflow')
  assert.equal(assertSafeSeedEnvironment({
    NODE_ENV: 'test',
    MONGODB_URI: 'mongodb://localhost:27017/teamflow_test',
  }, 'teamflow_test'), 'teamflow_test')

  assert.throws(() => assertSafeSeedEnvironment({
    MONGODB_URI: development.MONGODB_URI,
  }), /NODE_ENV must be explicitly set/)
  assert.throws(() => assertSafeSeedEnvironment({
    ...development,
    NODE_ENV: 'production',
  }), /NODE_ENV must be explicitly set/)
  assert.throws(() => assertSafeSeedEnvironment({
    ...development,
    MONGODB_URI: 'mongodb://db.example.com:27017/teamflow',
  }), /only the local teamflow/)
  assert.throws(() => assertSafeSeedEnvironment({
    ...development,
    MONGODB_URI: 'mongodb+srv://127.0.0.1/teamflow',
  }), /only the local teamflow/)
  assert.throws(() => assertSafeSeedEnvironment({
    ...development,
    MONGODB_URI: 'mongodb://127.0.0.1:27017/tpms',
  }), /only the local teamflow/)
  assert.throws(() => assertSafeSeedEnvironment(development, 'tpms'), /does not match/)
})

test('seed passwords are unique high-entropy base64url strings', () => {
  const generated = new Set()
  const first = generatePassword(generated)
  const second = generatePassword(generated)

  assert.match(first, /^[A-Za-z0-9_-]{40,}$/)
  assert.match(second, /^[A-Za-z0-9_-]{40,}$/)
  assert.notEqual(first, second)
})

test('credential merging replaces only generated accounts and preserves unrelated credentials', () => {
  const existingRows = [
    { role: 'member', fullName: 'Unrelated User', email: 'other@example.test', password: 'existing-local-password' },
    { role: 'member', fullName: 'Old Seed Name', email: 'member@teamflow.example.test', password: 'retained-local-password' },
  ]
  const generatedRows = [
    { role: 'member', fullName: 'New Seed Name', email: 'member@teamflow.example.test', password: 'retained-local-password' },
    { role: 'administrator', fullName: 'Seed Admin', email: 'admin@teamflow.example.test', password: 'new-local-password' },
  ]
  const merged = mergeCredentialRows(existingRows, generatedRows)

  assert.equal(merged.length, 3)
  assert.equal(merged.find((row) => row.email === 'other@example.test').password, 'existing-local-password')
  assert.equal(merged.find((row) => row.email === 'member@teamflow.example.test').fullName, 'New Seed Name')
  assert.match(renderCredentialTable(merged), /\| Role \| Full Name \| Email \| Password \|/)
})

test('credential parser rejects a malformed existing file rather than overwriting it', () => {
  assert.throws(() => parseCredentialRows('# Existing notes without a credentials table'), /refusing to overwrite/)
  const contents = [
    '<!-- teamflow-test-accounts:start -->',
    '| Role | Full Name | Email | Password |',
    '| --- | --- | --- | --- |',
    '| member | Existing User | existing@example.test | existing-password |',
    '<!-- teamflow-test-accounts:end -->',
  ].join('\n')
  assert.deepEqual(parseCredentialRows(contents), [{
    role: 'member',
    fullName: 'Existing User',
    email: 'existing@example.test',
    password: 'existing-password',
  }])
})

test('seed document IDs remain stable across runs', () => {
  assert.equal(
    stableObjectId('project:customer-portal').toString(),
    stableObjectId('project:customer-portal').toString(),
  )
  assert.notEqual(
    stableObjectId('project:customer-portal').toString(),
    stableObjectId('project:field-operations').toString(),
  )
})
