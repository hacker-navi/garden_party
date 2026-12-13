import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    showPublicResults: {
      type: Boolean,
      default: false,
    },
    votingOpen: {
      type: Boolean,
      default: true,
    },
    eventTitle: {
      type: String,
      default: 'The Grand Awards Night',
      trim: true,
    },
    eventSubtitle: {
      type: String,
      default: 'Celebrate excellence, style, and unforgettable talent. Cast your official ballot below.',
      trim: true,
    },
  },
  { timestamps: true }
);

export const Settings = mongoose.model('Settings', settingsSchema);
