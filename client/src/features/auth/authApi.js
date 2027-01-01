const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:3001/api'
).replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message || code || 'REQUEST_FAILED')
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request(path, token, { method = 'GET', body } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const payload = response.status === 204 ? null : await response.json()

  if (!response.ok) {
    throw new ApiError(response.status, payload?.error?.code, payload?.error?.message)
  }

  return payload
}

export function signIn(email, password) {
  return request('/auth/login', null, {
    method: 'POST',
    body: { email, password },
  }).then((session) => {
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

export async function getAdminUsers(token) {
  const { users } = await request('/admin/users', token)
  return users
}

export async function createAdminUser(token, user) {
  const { user: createdUser } = await request('/admin/users', token, {
    method: 'POST',
    body: user,
  })
  return createdUser
}

export async function updateAdminUser(token, userId, updates) {
  const { user } = await request(`/admin/users/${encodeURIComponent(userId)}`, token, {
    method: 'PATCH',
    body: updates,
  })
  return user
}

export async function getProjects(token) {
  const { projects } = await request('/projects', token)
  return projects
}

export async function getTeams(token) {
  const { teams } = await request('/teams', token)
  return teams
}

export async function updateProject(token, projectId, updates) {
  const { project } = await request(`/projects/${encodeURIComponent(projectId)}`, token, {
    method: 'PATCH',
    body: updates,
  })
  return project
}

export async function updateTeam(token, teamId, updates) {
  const { team } = await request(`/teams/${encodeURIComponent(teamId)}`, token, {
    method: 'PATCH',
    body: updates,
  })
  return team
}
