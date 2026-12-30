import mongoose from 'mongoose'

const teamReviewSchema = new mongoose.Schema(
  {
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    status: { type: String, enum: ['waiting', 'approved'], default: 'waiting' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    feedback: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: false },
)

const historySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: [
        'created',
        'started',
        'member_completed',
        'member_uncompleted',
        'team_approved',
        'team_rejected',
        'submitted_for_review',
        'project_approved',
        'project_rejected',
        'edited',
      ],
      required: true,
    },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    fromStage: { type: String, enum: ['todo', 'doing', 'review', 'done'] },
    toStage: { type: String, enum: ['todo', 'doing', 'review', 'done'] },
    note: { type: String, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now, required: true },
  },
  { _id: false },
)

const taskSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    teamIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
      required: true,
      validate: {
        validator(teamIds) {
          return teamIds.length > 0
            && new Set(teamIds.map(String)).size === teamIds.length
        },
        message: 'A task must belong to one or more unique teams.',
      },
    },
    assigneeIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      required: true,
      validate: {
        validator(assigneeIds) {
          return assigneeIds.length > 0
            && new Set(assigneeIds.map(String)).size === assigneeIds.length
        },
        message: 'A task must have one or more unique assignees.',
      },
    },
    createdById: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    priority: { type: String, enum: ['critical', 'high', 'medium', 'low'], default: 'medium' },
    dueAt: Date,
    stage: { type: String, enum: ['todo', 'doing', 'review', 'done'], default: 'todo', index: true },
    columnKey: { type: String, required: true, default: 'todo' },
    completedByIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    teamReviews: { type: [teamReviewSchema], default: [] },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true, optimisticConcurrency: true },
)

taskSchema.index({ assigneeIds: 1, stage: 1, priority: 1, dueAt: 1 })
taskSchema.index({ teamIds: 1, stage: 1 })

export const Task = mongoose.model('Task', taskSchema)
