import { pool } from '../database/connection';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const login = async (req: any, res: any) => {
  const { email, password } = req.body;

  const userRes = await pool.query(
    'SELECT * FROM users WHERE email=$1',
    [email]
  );

  if (!userRes.rows.length) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const user = userRes.rows[0];
  const isValid = await bcrypt.compare(password, user.password_hash);

  if (!isValid) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: '1d' }
  );

  res.json({ token, role: user.role });
};

// ✅ ADD THIS
export const signup = async (req: any, res: any) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Missing fields' });
  }

  const existing = await pool.query(
    'SELECT id FROM users WHERE email=$1',
    [email]
  );

  if (existing.rows.length) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const hash = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role`,
    [name, email, hash, role || 'student']
  );

  res.status(201).json(result.rows[0]);
};
