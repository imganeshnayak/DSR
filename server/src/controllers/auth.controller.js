import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { isDBConnected } from '../config/db.js';
import { memoryStore } from '../utils/seedData.js';
import { getJwtSecret } from '../middleware/auth.middleware.js';
import { sendPasswordResetEmail } from '../utils/mailer.js';

function signUser(user) {
  const id = String(user._id || user.id);
  const payload = { id, name: user.name, email: user.email, role: user.role };
  const token = jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
  return { token, user: payload };
}

export async function register(req, res) {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const role = 'principal';

  if (!name || !email || password.length < 6) {
    return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  if (!isDBConnected()) {
    const exists = memoryStore.users.some((u) => u.email === email);
    if (exists) return res.status(409).json({ error: 'An account with this email already exists.' });
    const created = { _id: crypto.randomUUID(), name, email, passwordHash, role };
    memoryStore.users.push(created);
    return res.status(201).json(signUser(created));
  }

  const existing = await User.findOne({ email }).lean();
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

  const created = await User.create({ name, email, passwordHash, role });
  res.status(201).json(signUser(created));
}

export async function login(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = isDBConnected()
    ? await User.findOne({ email }).lean()
    : memoryStore.users.find((u) => u.email === email);

  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });

  res.json(signUser(user));
}

export function me(req, res) {
  res.json({ user: req.user });
}

export async function forgotPassword(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
  const clientBase = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/+$/, '');
  const resetUrl = `${clientBase}/reset-password?token=${rawToken}`;

  const user = isDBConnected()
    ? await User.findOne({ email })
    : memoryStore.users.find((u) => u.email === email);

  let emailed = false;
  if (user) {
    user.resetTokenHash = resetTokenHash;
    user.resetTokenExpires = resetTokenExpires;
    if (isDBConnected()) {
      await user.save();
    }
    try {
      emailed = await sendPasswordResetEmail({ to: email, name: user.name, resetUrl });
    } catch (err) {
      console.error('[Password Reset] Email send failed:', err.message);
    }
  }

  res.json({
    message: emailed
      ? 'If an account exists for this email, a password reset link has been sent to your inbox.'
      : 'If an account exists for this email, a password reset link will be sent shortly.',
  });
}

export async function resetPassword(req, res) {
  const token = String(req.body.token || '').trim();
  const password = String(req.body.password || '');

  if (!token) {
    return res.status(400).json({ error: 'Reset token is required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const now = new Date();

  const user = isDBConnected()
    ? await User.findOne({ resetTokenHash, resetTokenExpires: { $gt: now } })
    : memoryStore.users.find((u) => u.resetTokenHash === resetTokenHash && u.resetTokenExpires && u.resetTokenExpires > now);

  if (!user) {
    return res.status(400).json({ error: 'Invalid or expired reset link. Please request a new one.' });
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetTokenHash = '';
  user.resetTokenExpires = null;
  if (isDBConnected()) {
    await user.save();
  }

  res.json({ message: 'Password reset successful. You can now sign in.' });
}
