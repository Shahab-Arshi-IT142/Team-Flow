import mongoose from 'mongoose'
import { ROLE_VALUES, ROLES } from '../constants/roles.js'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ROLE_VALUES,
      default: ROLES.MEMBER,
      required: true,
    },
    isActive: { type: Boolean, default: true, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_document, result) {
        delete result.passwordHash
        delete result.__v
        return result
      },
    },
  },
)

userSchema.index({ role: 1, isActive: 1 })

export const User = mongoose.model('User', userSchema)
