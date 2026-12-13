import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Voter } from '../models/Voter.js';

function extractVoterToken(req) {
  const headerToken = req.headers['x-voter-token'];
  return req.cookies?.voter_token || (typeof headerToken === 'string' ? headerToken.trim() : null);
}

export async function resolveVoterFromRequest(req) {
  const token = extractVoterToken(req);
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, env.voterJwtSecret);
    if (decoded.role !== 'voter' || !decoded.sub || !decoded.sessionKey) {
      return null;
    }
    const voter = await Voter.findOne({ _id: decoded.sub, sessionKey: decoded.sessionKey });
    return voter || null;
  } catch {
    return null;
  }
}

export async function optionalVoter(req, _res, next) {
  const voter = await resolveVoterFromRequest(req);
  req.voter = voter && voter.isActive ? voter : null;
  return next();
}

export async function requireVoter(req, res, next) {
  const voter = await resolveVoterFromRequest(req);
  if (!voter) {
    return res.status(401).json({
      message: 'You are not registered to vote. Please enter your registered name first.',
    });
  }
  if (!voter.isActive) {
    return res.status(403).json({
      message: 'Your voting eligibility is currently inactive. Please contact the administrator.',
    });
  }
  req.voter = voter;
  return next();
}
