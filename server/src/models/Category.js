import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Category title is required'],
      trim: true,
      minlength: [2, 'Category title must be at least 2 characters'],
      maxlength: [100, 'Category title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Category description cannot exceed 500 characters'],
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

categorySchema.index({ title: 1 });

export const Category = mongoose.model('Category', categorySchema);
