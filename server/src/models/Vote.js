import mongoose from 'mongoose';

const voteSchema = new mongoose.Schema(
  {
    voter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Voter',
      required: true,
      index: true,
    },
    voterName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    nominee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Nominee',
      required: true,
      index: true,
    },
    votedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

// Enforces strictly ONE vote per voter per category at the database level
voteSchema.index({ voter: 1, category: 1 }, { unique: true });
voteSchema.index({ category: 1, nominee: 1 });

export const Vote = mongoose.model('Vote', voteSchema);
