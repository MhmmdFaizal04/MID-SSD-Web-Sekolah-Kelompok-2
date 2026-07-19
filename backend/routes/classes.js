const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { query } = require('../config/database');
const { getCache, setCache, deleteCache } = require('../config/redis');

router.use(authenticate);

// GET all classes
router.get('/', async (req, res) => {
  const cacheKey = 'classes:list';
  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);
  try {
    const result = await query(`
      SELECT c.*, t.full_name AS homeroom_teacher_name, ay.year_name,
             COUNT(sc.student_id) AS student_count
      FROM classes c
      LEFT JOIN teachers t ON t.id = c.homeroom_teacher_id
      LEFT JOIN academic_years ay ON ay.id = c.academic_year_id
      LEFT JOIN student_classes sc ON sc.class_id = c.id AND sc.is_active = TRUE
      WHERE c.is_active = TRUE
      GROUP BY c.id, t.full_name, ay.year_name ORDER BY c.grade_level, c.class_name`);
    const response = { success: true, data: result.rows };
    await setCache(cacheKey, response, 300);
    res.json(response);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// GET single class with students
router.get('/:id', async (req, res) => {
  try {
    const cls = await query(
      `SELECT c.*, t.full_name AS homeroom_teacher_name, ay.year_name
       FROM classes c
       LEFT JOIN teachers t ON t.id = c.homeroom_teacher_id
       LEFT JOIN academic_years ay ON ay.id = c.academic_year_id
       WHERE c.id = $1`, [req.params.id]
    );
    if (cls.rows.length === 0) return res.status(404).json({ success: false, message: 'Kelas tidak ditemukan.' });
    const students = await query(
      `SELECT s.id, s.nis, s.nisn, s.full_name, s.gender, s.status, s.phone
       FROM students s
       JOIN student_classes sc ON sc.student_id = s.id
       WHERE sc.class_id = $1 AND sc.is_active = TRUE ORDER BY s.full_name`, [req.params.id]
    );
    res.json({ success: true, class: cls.rows[0], data: students.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// POST — tambah kelas
router.post('/', authorize('admin', 'wakil_kurikulum'), async (req, res) => {
  const { class_name, grade_level, major, academic_year_id, homeroom_teacher_id, capacity, room } = req.body;
  if (!class_name || !grade_level) {
    return res.status(400).json({ success: false, message: 'Nama kelas dan tingkat kelas wajib diisi.' });
  }
  try {
    const dup = await query('SELECT id FROM classes WHERE class_name=$1 AND academic_year_id=$2', [class_name, academic_year_id]);
    if (dup.rows.length > 0) return res.status(409).json({ success: false, message: 'Kelas dengan nama tersebut sudah ada di tahun ajaran ini.' });

    const result = await query(
      `INSERT INTO classes (class_name, grade_level, major, academic_year_id, homeroom_teacher_id, capacity, room)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [class_name, parseInt(grade_level), major || null, academic_year_id || null,
       homeroom_teacher_id || null, capacity || 36, room || null]
    );
    await deleteCache('classes:*');
    res.status(201).json({ success: true, message: 'Kelas berhasil ditambahkan.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// PUT — edit kelas
router.put('/:id', authorize('admin', 'wakil_kurikulum'), async (req, res) => {
  const fields = ['class_name','grade_level','major','academic_year_id','homeroom_teacher_id','capacity','room','is_active'];
  const updates = []; const params = []; let idx = 1;
  for (const f of fields) {
    if (req.body[f] !== undefined) { updates.push(`${f}=$${idx++}`); params.push(req.body[f]); }
  }
  if (updates.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada data yang diubah.' });
  params.push(req.params.id);
  try {
    const result = await query(`UPDATE classes SET ${updates.join(',')} WHERE id=$${idx} RETURNING *`, params);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Kelas tidak ditemukan.' });
    await deleteCache('classes:*');
    res.json({ success: true, message: 'Kelas diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// DELETE — hapus kelas (soft delete)
router.delete('/:id', authorize('admin'), async (req, res) => {
  try {
    const result = await query('UPDATE classes SET is_active=FALSE WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Kelas tidak ditemukan.' });
    await deleteCache('classes:*');
    res.json({ success: true, message: 'Kelas dinonaktifkan.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

module.exports = router;

