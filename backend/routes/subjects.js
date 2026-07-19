const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { query } = require('../config/database');
const { getCache, setCache, deleteCache } = require('../config/redis');

router.use(authenticate);

// GET all subjects (semua role, digunakan untuk dropdown)
router.get('/', async (req, res) => {
  const cacheKey = 'subjects:list';
  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);
  try {
    const result = await query('SELECT * FROM subjects WHERE is_active = TRUE ORDER BY grade_level, name');
    const response = { success: true, data: result.rows };
    await setCache(cacheKey, response, 600);
    res.json(response);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// POST — tambah mata pelajaran (admin / wakil_kurikulum)
router.post('/', authorize('admin', 'wakil_kurikulum'), async (req, res) => {
  const { code, name, category, grade_level, hours_per_week, description } = req.body;
  if (!code || !name || !grade_level) {
    return res.status(400).json({ success: false, message: 'Kode, nama, dan tingkat kelas wajib diisi.' });
  }
  try {
    const dup = await query('SELECT id FROM subjects WHERE code = $1', [code]);
    if (dup.rows.length > 0) return res.status(409).json({ success: false, message: 'Kode mata pelajaran sudah digunakan.' });

    const result = await query(
      `INSERT INTO subjects (code, name, category, grade_level, hours_per_week, description)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [code, name, category || 'Wajib', parseInt(grade_level), hours_per_week || 2, description || null]
    );
    await deleteCache('subjects:list');
    res.status(201).json({ success: true, message: 'Mata pelajaran berhasil ditambahkan.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// PUT — edit mata pelajaran
router.put('/:id', authorize('admin', 'wakil_kurikulum'), async (req, res) => {
  const { code, name, category, grade_level, hours_per_week, description, is_active } = req.body;
  try {
    const fields = [];
    const params = [];
    let idx = 1;
    if (code !== undefined)          { fields.push(`code=$${idx++}`);           params.push(code); }
    if (name !== undefined)          { fields.push(`name=$${idx++}`);           params.push(name); }
    if (category !== undefined)      { fields.push(`category=$${idx++}`);       params.push(category); }
    if (grade_level !== undefined)   { fields.push(`grade_level=$${idx++}`);    params.push(parseInt(grade_level)); }
    if (hours_per_week !== undefined){ fields.push(`hours_per_week=$${idx++}`); params.push(hours_per_week); }
    if (description !== undefined)   { fields.push(`description=$${idx++}`);    params.push(description); }
    if (is_active !== undefined)     { fields.push(`is_active=$${idx++}`);      params.push(is_active); }
    if (fields.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada data yang diubah.' });

    params.push(req.params.id);
    const result = await query(
      `UPDATE subjects SET ${fields.join(',')} WHERE id=$${idx} RETURNING *`, params
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Mata pelajaran tidak ditemukan.' });
    await deleteCache('subjects:list');
    res.json({ success: true, message: 'Mata pelajaran diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// DELETE — hapus mata pelajaran (soft delete)
router.delete('/:id', authorize('admin'), async (req, res) => {
  try {
    const result = await query(
      `UPDATE subjects SET is_active=FALSE WHERE id=$1 RETURNING id`, [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Mata pelajaran tidak ditemukan.' });
    await deleteCache('subjects:list');
    res.json({ success: true, message: 'Mata pelajaran dinonaktifkan.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

module.exports = router;
