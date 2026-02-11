import express from 'express';
import bcrypt from 'bcrypt';
import { db } from '../config/database.js';

const router = express.Router();

router.post('/login', async (req, res) => {
  const { badgeID, password } = req.body;

  const [users] = await db.query(
    'SELECT * FROM users WHERE badge_id = ?',
    [badgeID]
  );

  if (!users.length) {
    return res.status(401).json({ message: 'Badge ID tidak ditemukan' });
  }

  const user = users[0];
  const valid = await bcrypt.compare(password, user.password);

  if (!valid) {
    return res.status(401).json({ message: 'Password salah' });
  }

  // simpan session
  req.session.user = {
    id: user.id,
    name: user.name,
    role: user.role
  };

  res.json({
    role: user.role
  });
});

router.get('/me', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  res.json(req.session.user);
});



router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ message: 'Logout gagal' });
    res.status(200).json({ message: 'Logout berhasil' });
  });
});



export default router;
