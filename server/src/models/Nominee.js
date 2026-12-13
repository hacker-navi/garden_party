import mongoose from 'mongoose';

const nomineeSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Nominee full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [120, 'Full name cannot exceed 120 characters'],
    },
    photoUrl: {
      type: String,
      required: [true, 'Nominee profile photo is required'],
      trim: true,
    },
    photoPublicId: {
      type: String,
      default: '',
    },
    isGlobal: {
      type: Boolean,
      default: false,
      index: true,
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        index: true,
      },
    ],
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
  },
  { timestamps: true }
);

export const Nominee = mongoose.model('Nominee', nomineeSchema);
