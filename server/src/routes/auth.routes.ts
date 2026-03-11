import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { AccessEvent } from '../../../shared/types.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'securstor-dev-secret';

// Simulated User DB
const users = [
  { id: '1', username: 'admin', password: '', role: 'admin', riskScore: 10 }
];

// Initialize admin password (demo only)
(async () => {
    const admin = users[0];
    if (admin) {
        admin.password = await bcrypt.hash('admin123', 10);
    }
})();

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ 
    id: user.id, 
    username: user.username, 
    role: user.role,
    riskScore: user.riskScore 
  }, JWT_SECRET, { expiresIn: '2h' });

  res.json({ token, user: { username: user.username, role: user.role, riskScore: user.riskScore } });
});

router.post('/signup', async (req, res) => {
  const { username, password } = req.body;
  if (users.find(u => u.username === username)) {
    return res.status(400).json({ error: 'Username already exists' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = {
    id: Math.random().toString(36).substr(2, 9),
    username,
    password: hashedPassword,
    role: 'user',
    riskScore: 0
  };

  users.push(newUser);
  res.status(201).json({ message: 'User created' });
});

export default router;
