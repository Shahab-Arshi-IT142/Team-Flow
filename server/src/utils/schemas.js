import { z } from 'zod'
import { ROLE_VALUES } from '../constants/roles.js'

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid object ID.')
const password = z.string()
  .min(8)
  .max(72)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 bytes.')
const dateInput = z.union([z.iso.datetime(), z.iso.date()]).transform((value) => new Date(value))
const boardColumns = z.array(z.object({
  key: z.string().trim().regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(1).max(60),
  stage: z.enum(['todo', 'doing', 'review', 'done']),
  order: z.number().int().min(0),
}).strict()).min(4).refine((columns) => {
  const keys = new Set(columns.map((column) => column.key))
  const stages = new Set(columns.map((column) => column.stage))
  return keys.size === columns.length
    && ['todo', 'doing', 'review', 'done'].every((stage) => stages.has(stage))
}, 'Board columns need unique keys and at least one column for every workflow stage.')

export const adminUserCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().trim().toLowerCase(),
  initialPassword: password,
  role: z.enum(ROLE_VALUES),
}).strict()

export const adminUserUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.email().trim().toLowerCase().optional(),
  role: z.enum(ROLE_VALUES).optional(),
  isActive: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0)

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(72),
}).strict()

export const projectCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).default(''),
  status: z.enum(['planning', 'active', 'on_hold', 'completed']).optional(),
  startAt: dateInput.optional(),
  dueAt: dateInput.optional(),
  projectManagerId: objectId.optional(),
  columns: boardColumns.optional(),
}).strict().refine((value) => (
  !value.startAt || !value.dueAt || value.dueAt >= value.startAt
), {
  path: ['dueAt'],
  message: 'Project deadline must not be earlier than its start date.',
})

export const projectUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(['planning', 'active', 'on_hold', 'completed']).optional(),
  startAt: dateInput.nullable().optional(),
  dueAt: dateInput.nullable().optional(),
  projectManagerId: objectId.optional(),
  columns: boardColumns.optional(),
}).strict()
  .refine((value) => (
    !(value.startAt instanceof Date)
    || !(value.dueAt instanceof Date)
    || value.dueAt >= value.startAt
  ), {
    path: ['dueAt'],
    message: 'Project deadline must not be earlier than its start date.',
  })
  .refine((value) => Object.keys(value).length > 0)

export const teamCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  managerId: objectId,
  memberIds: z.array(objectId).default([]),
}).strict()

export const teamUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  managerId: objectId.optional(),
  memberIds: z.array(objectId).optional(),
}).strict().refine((value) => Object.keys(value).length > 0)

export const taskCreateSchema = z.object({
  teamIds: z.array(objectId).min(1),
  assigneeIds: z.array(objectId).default([]),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(1).max(5000),
  priority: z.enum(['critical', 'high', 'medium', 'low']).default('medium'),
  dueAt: dateInput.optional(),
  columnKey: z.string().trim().regex(/^[a-z0-9-]+$/).optional(),
}).strict().refine((value) => new Set(value.teamIds).size === value.teamIds.length, {
  path: ['teamIds'],
  message: 'Team IDs must be unique.',
}).refine((value) => new Set(value.assigneeIds).size === value.assigneeIds.length, {
  path: ['assigneeIds'],
  message: 'Assignee IDs must be unique.',
})

export const completionSchema = z.object({
  completed: z.boolean(),
}).strict()

export const teamReviewSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  feedback: z.string().trim().max(1000).optional(),
}).strict()

export const projectReviewSchema = z.discriminatedUnion('decision', [
  z.object({ decision: z.literal('approved') }).strict(),
  z.object({
    decision: z.literal('rejected'),
    feedback: z.string().trim().min(1).max(1000),
    updates: z.object({
      title: z.string().trim().min(2).max(160).optional(),
      description: z.string().trim().min(1).max(5000).optional(),
      priority: z.enum(['critical', 'high', 'medium', 'low']).optional(),
      dueAt: dateInput.nullable().optional(),
    }).strict().refine((value) => Object.keys(value).length > 0),
  }).strict(),
])

export const taskUpdateSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().min(1).max(5000).optional(),
  priority: z.enum(['critical', 'high', 'medium', 'low']).optional(),
  dueAt: dateInput.nullable().optional(),
  columnKey: z.string().trim().regex(/^[a-z0-9-]+$/).optional(),
}).strict().refine((value) => Object.keys(value).length > 0)
