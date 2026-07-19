const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { query } = require('../config/database');
const { getCache, setCache } = require('../config/redis');

router.use(authenticate);

router.get('/', async (req, res) => {
  const cacheKey = 'teachers:all';
  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);
  try {
    const result = await query(`
      SELECT t.*, r.name AS role_name
      FROM teachers t LEFT JOIN users u ON u.id = t.user_id LEFT JOIN roles r ON r.id = u.role_id
      WHERE t.is_active = TRUE ORDER BY t.full_name`);
    const response = { success: true, data: result.rows };
    await setCache(cacheKey, response, 300);
    res.json(response);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

router.get('/me', async (req, res) => {
  try {
    const result = await query(
      `SELECT t.*, 
              COALESCE(
                json_agg(DISTINCT jsonb_build_object('class_id', s.class_id, 'class_name', c.class_name, 'subject_id', s.subject_id, 'subject_name', sub.name))
                FILTER (WHERE s.id IS NOT NULL), '[]'
              ) AS schedules
       FROM teachers t
       LEFT JOIN schedules s ON s.teacher_id = t.id
       LEFT JOIN classes c ON c.id = s.class_id
       LEFT JOIN subjects sub ON sub.id = s.subject_id
       WHERE t.user_id = $1
       GROUP BY t.id`,
      [req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Data guru tidak ditemukan untuk akun ini.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await query('SELECT * FROM teachers WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Guru tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

router.post('/', authorize('admin'), async (req, res) => {
  const { user_id, nip, full_name, gender, birth_place, birth_date, phone, email, education, major, position, employment_status, join_date } = req.body;
  try {
    const result = await query(
      `INSERT INTO teachers (user_id, nip, full_name, gender, birth_place, birth_date, phone, email, education, major, position, employment_status, join_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [user_id, nip, full_name, gender, birth_place, birth_date, phone, email, education, major, position, employment_status, join_date]
    );
    res.status(201).json({ success: true, message: 'Data guru berhasil ditambahkan.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

router.put('/:id', authorize('admin'), async (req, res) => {
  const fields = ['nip','full_name','gender','birth_place','birth_date','phone','email','education','major','position','employment_status','join_date','is_active'];
  const updates = []; const params = []; let idx = 1;
  for (const f of fields) {
    if (req.body[f] !== undefined) { updates.push(`${f}=$${idx++}`); params.push(req.body[f]); }
  }
  if (updates.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada perubahan.' });
  params.push(req.params.id);
  try {
    const result = await query(`UPDATE teachers SET ${updates.join(',')} WHERE id=$${idx} RETURNING *`, params);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Guru tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

module.exports = router;
