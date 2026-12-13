import mongoose from 'mongoose';

const voterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Voter name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    normalizedName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    voterCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sessionKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    lastActiveAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const Voter = mongoose.model('Voter', voterSchema);
