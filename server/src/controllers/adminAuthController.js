import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';

function signAdminToken(admin) {
  return jwt.sign(
    { sub: admin._id.toString(), role: 'admin', username: admin.username },
    env.jwtSecret,
    { expiresIn: '12h' }
  );
}

export async function loginAdmin(req, res, next) {
  try {
    const rawIdentifier = typeof req.body?.identifier === 'string'
      ? req.body.identifier
      : (typeof req.body?.email === 'string' ? req.body.email : req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const identifier = (rawIdentifier || '').trim().toLowerCase();
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Username/email and password are required' });
    }

    const admin = await Admin.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    });

    if (!admin) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    const valid = await admin.verifyPassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    const token = signAdminToken(admin);

    res.cookie('admin_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProduction,
      maxAge: 12 * 60 * 60 * 1000,
    });

    return res.json({
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        displayName: admin.displayName,
        role: admin.role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export function logoutAdmin(_req, res) {
  res.clearCookie('admin_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
  });
  return res.json({ message: 'Logged out successfully' });
}

export function getAdminMe(req, res) {
  return res.json({
    admin: {
      id: req.admin._id,
      username: req.admin.username,
      email: req.admin.email,
      displayName: req.admin.displayName,
      role: req.admin.role,
    },
  });
}
