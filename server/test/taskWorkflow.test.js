import assert from 'node:assert/strict'
import test from 'node:test'
import {
  areAllTeamReviewsApproved,
  areAssigneesComplete,
  getDefaultAssigneeIds,
  getTeamAssigneeIds,
} from '../src/services/taskWorkflow.js'
import {
  projectCreateSchema,
  projectReviewSchema,
  adminUserCreateSchema,
  taskCreateSchema,
} from '../src/utils/schemas.js'
import { ROLE_VALUES } from '../src/constants/roles.js'

test('each selected team needs every one of its task assignees to finish', () => {
  const team = {
    managerId: 'manager-1',
    memberIds: ['member-1', 'member-2'],
  }
  const assignees = ['manager-1', 'member-1', 'other-team-member']
  const teamAssignees = getTeamAssigneeIds(team, assignees)

  assert.deepEqual(teamAssignees, ['manager-1', 'member-1'])
  assert.equal(areAssigneesComplete(teamAssignees, ['member-1']), false)
  assert.equal(areAssigneesComplete(teamAssignees, ['manager-1', 'member-1']), true)
})

test('tasks default to all team members, or the manager for an empty team', () => {
  const teams = [
    { managerId: 'manager-1', memberIds: ['member-1', 'member-2'] },
    { managerId: 'manager-2', memberIds: [] },
  ]
  assert.deepEqual(
    getDefaultAssigneeIds(teams),
    ['member-1', 'member-2', 'manager-2'],
  )
})

test('a task advances only after each assigned team manager approves', () => {
  assert.equal(areAllTeamReviewsApproved([]), false)
  assert.equal(areAllTeamReviewsApproved([{ status: 'approved' }, { status: 'waiting' }]), false)
  assert.equal(areAllTeamReviewsApproved([{ status: 'approved' }, { status: 'approved' }]), true)
})

test('administrator account creation requires an explicit supported primary role', () => {
  for (const role of ROLE_VALUES) {
    const result = adminUserCreateSchema.safeParse({
      name: 'New User',
      email: 'new@example.com',
      initialPassword: 'safe-password',
      role,
    })
    assert.equal(result.success, true)
  }

  assert.equal(adminUserCreateSchema.safeParse({
    name: 'New User',
    email: 'new@example.com',
    initialPassword: 'safe-password',
  }).success, false)
  assert.equal(adminUserCreateSchema.safeParse({
    name: 'New User',
    email: 'new@example.com',
    initialPassword: 'safe-password',
    role: 'owner',
  }).success, false)
  assert.equal(adminUserCreateSchema.safeParse({
    name: 'New User',
    email: 'new@example.com',
    password: 'safe-password',
    role: 'member',
  }).success, false)
})

test('project rejection requires feedback and at least one manager edit', () => {
  const invalid = projectReviewSchema.safeParse({
    decision: 'rejected',
    feedback: 'Please fix this.',
    updates: {},
  })
  const valid = projectReviewSchema.safeParse({
    decision: 'rejected',
    feedback: 'Please fix the title.',
    updates: { title: 'Updated task title' },
  })

  assert.equal(invalid.success, false)
  assert.equal(valid.success, true)
})

test('task creation rejects duplicate team and assignee assignments', () => {
  const result = taskCreateSchema.safeParse({
    teamIds: ['aaaaaaaaaaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaaaaaaaaaa'],
    assigneeIds: ['bbbbbbbbbbbbbbbbbbbbbbbb'],
    title: 'Implement a task',
    description: 'Task description',
  })
  assert.equal(result.success, false)
})

test('project boards allow custom columns but retain every workflow stage', () => {
  const columns = [
    { key: 'todo', name: 'Todo', stage: 'todo', order: 0 },
    { key: 'design', name: 'Design', stage: 'doing', order: 1 },
    { key: 'development', name: 'Development', stage: 'doing', order: 2 },
    { key: 'review', name: 'Review', stage: 'review', order: 3 },
    { key: 'done', name: 'Done', stage: 'done', order: 4 },
  ]
  const valid = projectCreateSchema.safeParse({ name: 'Product', columns })
  const missingStage = projectCreateSchema.safeParse({
    name: 'Product',
    columns: columns.filter((column) => column.stage !== 'review'),
  })
  const duplicateKey = projectCreateSchema.safeParse({
    name: 'Product',
    columns: columns.map((column, index) => index === 2 ? { ...column, key: 'design' } : column),
  })

  assert.equal(valid.success, true)
  assert.equal(missingStage.success, false)
  assert.equal(duplicateKey.success, false)
})

test('project dates require a deadline on or after the start date', () => {
  const valid = projectCreateSchema.safeParse({
    name: 'Product',
    startAt: '2026-01-01',
    dueAt: '2026-02-01',
  })
  const invalid = projectCreateSchema.safeParse({
    name: 'Product',
    startAt: '2026-02-01',
    dueAt: '2026-01-01',
  })

  assert.equal(valid.success, true)
  assert.equal(invalid.success, false)
})
