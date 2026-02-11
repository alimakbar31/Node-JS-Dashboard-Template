import express from 'express';
import bcrypt from 'bcrypt';
import multer from 'multer';
import XLSX from 'xlsx';
import { db } from '../config/database.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });


router.post('/import', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'File tidak ditemukan' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);

    if (!rows.length) {
      return res.status(400).json({ message: 'File kosong' });
    }

    let success = 0;
    let skipped = [];

    for (let i = 0; i < rows.length; i++) {
      const { name, badge_id, password, role } = rows[i];

      if (!name || !badge_id || !password || !role) {
        skipped.push({ row: i + 2, reason: 'Data tidak lengkap' });
        continue;
      }

      // cek badge_id
      const [exist] = await db.query(
        'SELECT id FROM users WHERE badge_id = ?',
        [badge_id]
      );

      if (exist.length) {
        skipped.push({ row: i + 2, reason: 'Badge ID sudah terdaftar' });
        continue;
      }

      const rawPassword = String(password).trim();
      const hashedPassword = await bcrypt.hash(rawPassword, 10);

      await db.query(
        'INSERT INTO users (name, badge_id, password, role) VALUES (?, ?, ?, ?)',
        [name, badge_id, hashedPassword, role]
      );

      success++;
    }

    res.json({
      message: 'Import selesai',
      success,
      skipped
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal import data' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, badge_id, password, role } = req.body;

    // 1️⃣ Validasi basic
    if (!name || !badge_id || !password || !role) {
      return res.status(400).json({ message: 'Data tidak lengkap' });
    }

    // 2️⃣ Cek badge_id sudah terdaftar atau belum
    const [existing] = await db.query(
      'SELECT id FROM users WHERE badge_id = ? LIMIT 1',
      [badge_id]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: 'Badge ID sudah terdaftar'
      });
    }

    // 3️⃣ Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4️⃣ Insert user
    await db.query(
      'INSERT INTO users (name, badge_id, password, role) VALUES (?, ?, ?, ?)',
      [name, badge_id, hashedPassword, role]
    );

    res.status(201).json({ message: 'User berhasil ditambahkan' });

  } catch (err) {
    console.error('CREATE USER ERROR:', err);
    res.status(500).json({ message: 'Server error' });
  }
});


router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const offset = (page - 1) * limit;

    let where = '';
    let params = [];

    if (search) {
      where = 'WHERE name LIKE ? OR badge_id LIKE ?';
      params.push(`%${search}%`, `%${search}%`);
    }

    // total data
    const [[countResult]] = await db.query(
      `SELECT COUNT(*) as total FROM users ${where}`,
      params
    );

    const total = countResult.total;
    const totalPages = Math.ceil(total / limit);

    // data
    const [rows] = await db.query(
      `
      SELECT id, name, badge_id, role
      FROM users
      ${where}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
      `,
      [...params, limit, offset]
    );

    res.json({
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});



router.get('/:id', async (req, res) => {
  const [rows] = await db.query(
    'SELECT id, name, badge_id, role FROM users WHERE id = ?',
    [req.params.id]
  );

  if (!rows.length) {
    return res.status(404).json({ message: 'User tidak ditemukan' });
  }

  res.json(rows[0]);
});


router.put('/:id', async (req, res) => {
  try {
    const { name, badge_id, role, password } = req.body;
    const { id } = req.params;

    if (!name || !badge_id || !role) {
      return res.status(400).json({ message: 'Data tidak lengkap' });
    }

    // cek badge_id duplicate (kecuali diri sendiri)
    const [exist] = await db.query(
      'SELECT id FROM users WHERE badge_id = ? AND id != ?',
      [badge_id, id]
    );
    if (exist.length) {
      return res.status(400).json({ message: 'Badge ID sudah terdaftar' });
    }

    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      await db.query(
        'UPDATE users SET name=?, badge_id=?, role=?, password=? WHERE id=?',
        [name, badge_id, role, hashed, id]
      );
    } else {
      await db.query(
        'UPDATE users SET name=?, badge_id=?, role=? WHERE id=?',
        [name, badge_id, role, id]
      );
    }

    res.json({ message: 'User updated' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM users WHERE id=?', [req.params.id]);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});



export default router;
