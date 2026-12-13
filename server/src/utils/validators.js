import mongoose from 'mongoose';

export function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

export function sanitizeText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function validateNonEmptyText(value, fieldLabel, minLen = 2, maxLen = 120) {
  const cleaned = sanitizeText(value, maxLen + 10);
  if (!cleaned || cleaned.length < minLen) {
    return { valid: false, error: `${fieldLabel} must be at least ${minLen} characters` };
  }
  if (cleaned.length > maxLen) {
    return { valid: false, error: `${fieldLabel} cannot exceed ${maxLen} characters` };
  }
  return { valid: true, value: cleaned };
}
