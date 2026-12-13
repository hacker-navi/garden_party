import crypto from 'crypto';
import { Voter } from '../models/Voter.js';

export function normalizeVoterName(name) {
  if (typeof name !== 'string') return '';
  return name.replace(/\s+/g, ' ').trim().toLowerCase();
}

export async function generateUniqueVoterCode() {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const token = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
    const code = `GP-${token}`;
    const exists = await Voter.exists({ voterCode: code });
    if (!exists) return code;
  }
  return `GP-${Date.now().toString(36).toUpperCase()}`;
}
