const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:3001/api'
).replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(status, code) {
    super(code || 'REQUEST_FAILED')
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request(path, token, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const payload = await response.json()

  if (!response.ok) {
    throw new ApiError(response.status, payload.error?.code)
  }

  return payload
}

export function signIn(email, password) {
  return request('/auth/login', null, { email, password }).then((session) => {
    if (
      typeof session.token !== 'string'
      || !session.user
      || typeof session.user.name !== 'string'
      || typeof session.user.email !== 'string'
    ) {
      throw new ApiError(502, 'INVALID_AUTH_RESPONSE')
    }
    return session
  })
}

export async function getCurrentUser(token) {
  const { user } = await request('/auth/me', token)
  if (!user || typeof user.name !== 'string' || typeof user.email !== 'string') {
    throw new ApiError(502, 'INVALID_USER_RESPONSE')
  }
  return user
}
