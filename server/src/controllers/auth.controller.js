import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { isDBConnected } from '../config/db.js';
import { memoryStore } from '../utils/seedData.js';
import { getJwtSecret } from '../middleware/auth.middleware.js';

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
  const role = req.body.role === 'staff' ? 'staff' : 'principal';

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
