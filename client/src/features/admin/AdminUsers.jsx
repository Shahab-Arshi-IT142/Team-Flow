import { useCallback, useEffect, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import {
  createAdminUser,
  getAdminUsers,
  getProjects,
  getTeams,
  updateAdminUser,
  updateProject,
  updateTeam,
} from '../auth/authApi.js'

const ROLES = ['member', 'team_manager', 'project_manager', 'administrator']

function idOf(value) {
  if (typeof value === 'object' && value !== null) return value.id ?? value._id
  return value
}

function emptyUserDraft() {
  return { name: '', email: '', initialPassword: '', role: 'member' }
}

async function fetchAdminData(token) {
  return Promise.all([
    getAdminUsers(token),
    getProjects(token),
    getTeams(token),
  ])
}

function AdminUsers({ token, copy }) {
  const [users, setUsers] = useState([])
  const [projects, setProjects] = useState([])
  const [teams, setTeams] = useState([])
  const [userDrafts, setUserDrafts] = useState({})
  const [projectManagers, setProjectManagers] = useState({})
  const [teamAssignments, setTeamAssignments] = useState({})
  const [createDraft, setCreateDraft] = useState(emptyUserDraft)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const applyAdminData = useCallback(([nextUsers, nextProjects, nextTeams]) => {
    setUsers(nextUsers)
    setProjects(nextProjects)
    setTeams(nextTeams)
    setProjectManagers(Object.fromEntries(
      nextProjects.map((project) => [idOf(project), idOf(project.projectManagerId)]),
    ))
    setTeamAssignments(Object.fromEntries(
      nextTeams.map((team) => [
        idOf(team),
        {
          managerId: idOf(team.managerId),
          memberIds: (team.memberIds ?? []).map(idOf),
        },
      ]),
    ))
  }, [])

  const loadData = useCallback(async () => {
    try {
      applyAdminData(await fetchAdminData(token))
      setError('')
    } catch (requestError) {
      setError(requestError.message || copy.adminRequestFailed)
    } finally {
      setIsLoading(false)
    }
  }, [applyAdminData, copy.adminRequestFailed, token])

  useEffect(() => {
    let isActive = true
    fetchAdminData(token)
      .then((data) => {
        if (!isActive) return
        applyAdminData(data)
        setError('')
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message || copy.adminRequestFailed)
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [applyAdminData, copy.adminRequestFailed, token])

  async function handleCreateUser(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)
    try {
      await createAdminUser(token, createDraft)
      setCreateDraft(emptyUserDraft())
      await loadData()
    } catch (requestError) {
      setError(requestError.message || copy.adminRequestFailed)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveUser(user) {
    const userId = idOf(user)
    setError('')
    setIsSaving(true)
    try {
      const updated = await updateAdminUser(token, userId, userDrafts[userId] ?? {
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      })
      setUsers((current) => current.map((item) => idOf(item) === userId ? updated : item))
      setUserDrafts((current) => {
        const next = { ...current }
        delete next[userId]
        return next
      })
    } catch (requestError) {
      setError(requestError.message || copy.adminRequestFailed)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveProject(project) {
    const projectId = idOf(project)
    setError('')
    setIsSaving(true)
    try {
      await updateProject(token, projectId, {
        projectManagerId: projectManagers[projectId],
      })
      await loadData()
    } catch (requestError) {
      setError(requestError.message || copy.adminRequestFailed)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveTeam(team) {
    const teamId = idOf(team)
    setError('')
    setIsSaving(true)
    try {
      await updateTeam(token, teamId, teamAssignments[teamId])
      await loadData()
    } catch (requestError) {
      setError(requestError.message || copy.adminRequestFailed)
    } finally {
      setIsSaving(false)
    }
  }

  const activeProjectManagers = users.filter((user) =>
    user.isActive && user.role === 'project_manager',
  )
  const activeTeamManagers = users.filter((user) =>
    user.isActive && user.role === 'team_manager',
  )
  const activeTeamMembers = users.filter((user) =>
    user.isActive && ['member', 'team_manager'].includes(user.role),
  )

  return (
    <section className="mx-auto max-w-6xl space-y-8 px-5 py-8 md:px-8 md:py-10">
      <header>
        <p className="mb-2 text-sm text-base-content/55">{copy.workspace}</p>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{copy.adminUsers}</h1>
        <p className="mt-2 text-sm text-base-content/65">{copy.adminUsersDescription}</p>
      </header>

      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {isLoading ? (
        <p className="text-sm text-base-content/65" role="status">{copy.adminLoading}</p>
      ) : (
        <>
          <section className="rounded-box border border-base-300 bg-base-100 p-5">
            <h2 className="text-lg font-bold">{copy.adminCreateUser}</h2>
            <form className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5" onSubmit={handleCreateUser}>
              <label className="form-control gap-1">
                <span className="label-text">{copy.loginName}</span>
                <input
                  className="input input-bordered w-full"
                  autoComplete="off"
                  required
                  minLength={2}
                  maxLength={100}
                  value={createDraft.name}
                  onChange={(event) => setCreateDraft({ ...createDraft, name: event.target.value })}
                />
              </label>
              <label className="form-control gap-1">
                <span className="label-text">{copy.loginEmail}</span>
                <input
                  className="input input-bordered w-full"
                  type="email"
                  autoComplete="off"
                  required
                  value={createDraft.email}
                  onChange={(event) => setCreateDraft({ ...createDraft, email: event.target.value })}
                />
              </label>
              <label className="form-control gap-1">
                <span className="label-text">{copy.adminInitialPassword}</span>
                <input
                  className="input input-bordered w-full"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={createDraft.initialPassword}
                  onChange={(event) => setCreateDraft({ ...createDraft, initialPassword: event.target.value })}
                />
              </label>
              <label className="form-control gap-1">
                <span className="label-text">{copy.adminPrimaryRole}</span>
                <select
                  className="select select-bordered w-full"
                  value={createDraft.role}
                  onChange={(event) => setCreateDraft({ ...createDraft, role: event.target.value })}
                >
                  {ROLES.map((role) => <option key={role} value={role}>{copy[`role_${role}`]}</option>)}
                </select>
              </label>
              <div className="flex items-end">
                <Button variant="primary" type="submit" className="w-full" disabled={isSaving}>
                  {isSaving ? copy.adminSaving : copy.adminCreateUser}
                </Button>
              </div>
            </form>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-bold">{copy.adminManageUsers}</h2>
            <div className="grid gap-3">
              {users.map((user) => {
                const userId = idOf(user)
                const draft = userDrafts[userId] ?? {
                  name: user.name,
                  email: user.email,
                  role: user.role,
                  isActive: user.isActive,
                }
                return (
                  <form
                    className="grid gap-3 rounded-box border border-base-300 bg-base-100 p-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.5fr_1.2fr_auto_auto]"
                    key={userId}
                    onSubmit={(event) => {
                      event.preventDefault()
                      handleSaveUser(user)
                    }}
                  >
                    <label className="form-control gap-1">
                      <span className="label-text">{copy.loginName}</span>
                      <input
                        className="input input-bordered input-sm w-full"
                        required
                        value={draft.name}
                        onChange={(event) => setUserDrafts((current) => ({
                          ...current,
                          [userId]: { ...draft, name: event.target.value },
                        }))}
                      />
                    </label>
                    <label className="form-control gap-1">
                      <span className="label-text">{copy.loginEmail}</span>
                      <input
                        className="input input-bordered input-sm w-full"
                        type="email"
                        required
                        value={draft.email}
                        onChange={(event) => setUserDrafts((current) => ({
                          ...current,
                          [userId]: { ...draft, email: event.target.value },
                        }))}
                      />
                    </label>
                    <label className="form-control gap-1">
                      <span className="label-text">{copy.adminPrimaryRole}</span>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={draft.role}
                        onChange={(event) => setUserDrafts((current) => ({
                          ...current,
                          [userId]: { ...draft, role: event.target.value },
                        }))}
                      >
                        {ROLES.map((role) => <option key={role} value={role}>{copy[`role_${role}`]}</option>)}
                      </select>
                    </label>
                    <label className="flex items-center gap-2 self-end pb-2 text-sm">
                      <input
                        className="checkbox checkbox-sm"
                        type="checkbox"
                        checked={draft.isActive}
                        onChange={(event) => setUserDrafts((current) => ({
                          ...current,
                          [userId]: { ...draft, isActive: event.target.checked },
                        }))}
                      />
                      {copy.adminActive}
                    </label>
                    <div className="flex items-end">
                      <Button type="submit" disabled={isSaving}>
                        {copy.adminSave}
                      </Button>
                    </div>
                  </form>
                )
              })}
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-bold">{copy.adminProjectAssignments}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {projects.map((project) => {
                const projectId = idOf(project)
                return (
                  <div className="flex flex-wrap items-end gap-3 rounded-box border border-base-300 bg-base-100 p-4" key={projectId}>
                    <div className="min-w-0 flex-1">
                      <p className="mb-1 text-sm font-semibold">{project.name}</p>
                      <label className="form-control gap-1">
                        <span className="label-text">{copy.role_project_manager}</span>
                        <select
                          className="select select-bordered select-sm w-full"
                          value={projectManagers[projectId] ?? ''}
                          onChange={(event) => setProjectManagers((current) => ({
                            ...current,
                            [projectId]: event.target.value,
                          }))}
                          required
                        >
                          {activeProjectManagers.map((manager) => (
                            <option key={idOf(manager)} value={idOf(manager)}>{manager.name}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <Button type="button" disabled={isSaving} onClick={() => handleSaveProject(project)}>
                      {copy.adminSave}
                    </Button>
                  </div>
                )
              })}
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-bold">{copy.adminTeamAssignments}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {teams.map((team) => {
                const teamId = idOf(team)
                const assignment = teamAssignments[teamId] ?? { managerId: '', memberIds: [] }
                return (
                  <div className="space-y-3 rounded-box border border-base-300 bg-base-100 p-4" key={teamId}>
                    <h3 className="font-semibold">{team.name}</h3>
                    <label className="form-control gap-1">
                      <span className="label-text">{copy.role_team_manager}</span>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={assignment.managerId ?? ''}
                        onChange={(event) => setTeamAssignments((current) => ({
                          ...current,
                          [teamId]: { ...assignment, managerId: event.target.value },
                        }))}
                        required
                      >
                        {activeTeamManagers.map((manager) => (
                          <option key={idOf(manager)} value={idOf(manager)}>{manager.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="form-control gap-1">
                      <span className="label-text">{copy.adminTeamMembers}</span>
                      <select
                        className="select select-bordered min-h-28 w-full"
                        multiple
                        value={assignment.memberIds}
                        onChange={(event) => setTeamAssignments((current) => ({
                          ...current,
                          [teamId]: {
                            ...assignment,
                            memberIds: [...event.target.selectedOptions].map((option) => option.value),
                          },
                        }))}
                      >
                        {activeTeamMembers.map((member) => (
                          <option key={idOf(member)} value={idOf(member)}>{member.name} ({copy[`role_${member.role}`]})</option>
                        ))}
                      </select>
                    </label>
                    <Button type="button" disabled={isSaving} onClick={() => handleSaveTeam(team)}>
                      {copy.adminSave}
                    </Button>
                  </div>
                )
              })}
            </div>
          </section>
        </>
      )}
    </section>
  )
}

export default AdminUsers
