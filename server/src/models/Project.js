import mongoose from 'mongoose'

const columnSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true, match: /^[a-z0-9-]+$/ },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    stage: {
      type: String,
      enum: ['todo', 'doing', 'review', 'done'],
      required: true,
    },
    order: { type: Number, required: true, min: 0 },
  },
  { _id: false },
)

export const DEFAULT_COLUMNS = [
  { key: 'todo', name: 'To do', stage: 'todo', order: 0 },
  { key: 'doing', name: 'In progress', stage: 'doing', order: 1 },
  { key: 'review', name: 'Review', stage: 'review', order: 2 },
  { key: 'done', name: 'Done', stage: 'done', order: 3 },
]

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    status: {
      type: String,
      enum: ['planning', 'active', 'on_hold', 'completed'],
      default: 'active',
      required: true,
    },
    startAt: Date,
    dueAt: {
      type: Date,
      validate: {
        validator(value) {
          return !value || !this.startAt || value >= this.startAt
        },
        message: 'Project deadline must not be earlier than its start date.',
      },
    },
    projectManagerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    columns: {
      type: [columnSchema],
      default: () => DEFAULT_COLUMNS.map((column) => ({ ...column })),
      validate: {
        validator(columns) {
          const keys = new Set(columns.map((column) => column.key))
          const stages = new Set(columns.map((column) => column.stage))
          return keys.size === columns.length
            && ['todo', 'doing', 'review', 'done'].every((stage) => stages.has(stage))
        },
        message: 'A project needs unique column keys and at least one column for every workflow stage.',
      },
    },
  },
  { timestamps: true, optimisticConcurrency: true },
)

projectSchema.index({ projectManagerId: 1, name: 1 })

export const Project = mongoose.model('Project', projectSchema)
