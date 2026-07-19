const { query } = require('../config/database');
const { getCache, setCache, deleteCache } = require('../config/redis');
const { logActivity } = require('../middleware/logger');
const logger = require('../config/logger');

async function getAll(req, res) {
  const { page = 1, limit = 20, teacher_id, class_id, subject_id, status, startDate, endDate, academic_year_id, semester_id } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;

    // Restrict: Guru only sees their own journals
    if (req.user.role_name === 'guru' || req.user.role_name === 'wali_kelas') {
      const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
      if (t.rows.length > 0) {
        conditions.push(`j.teacher_id = $${idx++}`); params.push(t.rows[0].id);
      }
    } else if (teacher_id) {
      conditions.push(`j.teacher_id = $${idx++}`); params.push(teacher_id);
    }

    if (class_id)         { conditions.push(`j.class_id = $${idx++}`); params.push(class_id); }
    if (subject_id)       { conditions.push(`j.subject_id = $${idx++}`); params.push(subject_id); }
    if (status)           { conditions.push(`j.status = $${idx++}`); params.push(status); }
    if (academic_year_id) { conditions.push(`j.academic_year_id = $${idx++}`); params.push(academic_year_id); }
    if (semester_id)      { conditions.push(`j.semester_id = $${idx++}`); params.push(semester_id); }
    if (startDate)        { conditions.push(`j.journal_date >= $${idx++}`); params.push(startDate); }
    if (endDate)          { conditions.push(`j.journal_date <= $${idx++}`); params.push(endDate); }

    const where = conditions.join(' AND ');
    const countResult = await query(`SELECT COUNT(*) FROM teaching_journals j WHERE ${where}`, params);
    const result = await query(
      `SELECT j.id, j.journal_date, j.meeting_number, j.topic, j.teaching_method,
              j.student_count, j.status, j.start_time, j.end_time, j.created_at,
              t.full_name AS teacher_name, t.nip, t.user_id AS teacher_user_id,
              c.class_name, sub.name AS subject_name,
              ay.year_name AS academic_year, sem.semester_number
       FROM teaching_journals j
       JOIN teachers t ON t.id = j.teacher_id
       JOIN classes c ON c.id = j.class_id
       JOIN subjects sub ON sub.id = j.subject_id
       JOIN academic_years ay ON ay.id = j.academic_year_id
       JOIN semesters sem ON sem.id = j.semester_id
       WHERE ${where}
       ORDER BY j.journal_date DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, parseInt(limit), offset]
    );

    res.json({
      success: true, data: result.rows,
      meta: { total: parseInt(countResult.rows[0].count), page: +page, limit: +limit }
    });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getOne(req, res) {
  try {
    const result = await query(
      `SELECT j.*, t.full_name AS teacher_name, t.nip, t.user_id AS teacher_user_id,
              c.class_name, sub.name AS subject_name, sub.code AS subject_code,
              ay.year_name AS academic_year, sem.semester_number,
              u.full_name AS verified_by_name
       FROM teaching_journals j
       JOIN teachers t ON t.id = j.teacher_id
       JOIN classes c ON c.id = j.class_id
       JOIN subjects sub ON sub.id = j.subject_id
       JOIN academic_years ay ON ay.id = j.academic_year_id
       JOIN semesters sem ON sem.id = j.semester_id
       LEFT JOIN users u ON u.id = j.verified_by
       WHERE j.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Jurnal tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getSummary(req, res) {
  const { academic_year_id, semester_id, teacher_id } = req.query;
  const cacheKey = `journals:summary:${academic_year_id}:${semester_id}:${teacher_id}`;
  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);
  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;
    if (academic_year_id) { conditions.push(`j.academic_year_id = $${idx++}`); params.push(academic_year_id); }
    if (semester_id)      { conditions.push(`j.semester_id = $${idx++}`); params.push(semester_id); }
    if (teacher_id)       { conditions.push(`j.teacher_id = $${idx++}`); params.push(teacher_id); }
    const where = conditions.join(' AND ');

    const result = await query(
      `SELECT
         t.id AS teacher_id,
         t.full_name AS teacher_name,
         t.nip,
         COUNT(j.id)                                                    AS total_journals,
         COUNT(j.id) FILTER (WHERE j.status = 'Verified')              AS verified,
         COUNT(j.id) FILTER (WHERE j.status = 'Submitted')             AS submitted,
         COUNT(j.id) FILTER (WHERE j.status = 'Draft')                 AS draft,
         MIN(j.journal_date)                                            AS first_meeting,
         MAX(j.journal_date)                                            AS last_meeting
       FROM teaching_journals j
       JOIN teachers t ON t.id = j.teacher_id
       WHERE ${where}
       GROUP BY t.id, t.full_name, t.nip
       ORDER BY t.full_name`,
      params
    );
    const response = { success: true, data: result.rows };
    await setCache(cacheKey, response, 60);
    res.json(response);
  } catch (err) {
    logger.error('getSummary: ' + err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function create(req, res) {
  const { teacher_id, class_id, subject_id, academic_year_id, semester_id, journal_date,
          meeting_number, start_time, end_time, topic, learning_objectives, teaching_method,
          media_used, activities, student_count, notes } = req.body;
  if (!class_id || !subject_id || !journal_date || !topic) {
    return res.status(400).json({ success: false, message: 'Kelas, mata pelajaran, tanggal, dan topik wajib diisi.' });
  }

  try {
    // Resolve teacher_id from user if guru
    let resolvedTeacherId = teacher_id;
    if (!resolvedTeacherId) {
      const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
      if (t.rows.length === 0) return res.status(400).json({ success: false, message: 'Data guru tidak ditemukan untuk akun ini.' });
      resolvedTeacherId = t.rows[0].id;
    }

    // Get active academic year/semester if not provided
    let resolvedAyId = academic_year_id;
    let resolvedSemId = semester_id;
    if (!resolvedAyId) {
      const ay = await query('SELECT id FROM academic_years WHERE is_active = TRUE LIMIT 1');
      if (ay.rows.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada tahun ajaran aktif.' });
      resolvedAyId = ay.rows[0].id;
    }
    if (!resolvedSemId) {
      const sem = await query('SELECT id FROM semesters WHERE academic_year_id = $1 AND is_active = TRUE LIMIT 1', [resolvedAyId]);
      resolvedSemId = sem.rows[0]?.id;
    }

    const status = ['Draft', 'Submitted'].includes(req.body.status) ? req.body.status : 'Draft';
    const result = await query(
      `INSERT INTO teaching_journals (teacher_id, class_id, subject_id, academic_year_id, semester_id,
        journal_date, meeting_number, start_time, end_time, topic, learning_objectives, teaching_method,
        media_used, activities, student_count, notes, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *`,
      [resolvedTeacherId, class_id, subject_id, resolvedAyId, resolvedSemId, journal_date,
       meeting_number, start_time, end_time, topic, learning_objectives, teaching_method,
       media_used, activities, student_count, notes, status]
    );
    await deleteCache('journals:*');
    await logActivity(req.user.id, 'CREATE', 'journals', result.rows[0].id, 'journal', null, { topic, journal_date }, req);
    res.status(201).json({ success: true, message: 'Jurnal mengajar berhasil disimpan.', data: result.rows[0] });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function update(req, res) {
  try {
    const existing = await query('SELECT * FROM teaching_journals WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) return res.status(404).json({ success: false, message: 'Jurnal tidak ditemukan.' });
    if (existing.rows[0].status === 'Verified') return res.status(403).json({ success: false, message: 'Jurnal yang sudah diverifikasi tidak dapat diubah.' });

    // Ownership check: guru/wali_kelas can only edit their own journals
    if (req.user.role_name === 'guru' || req.user.role_name === 'wali_kelas') {
      const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
      if (t.rows.length === 0 || t.rows[0].id !== existing.rows[0].teacher_id) {
        return res.status(403).json({ success: false, message: 'Anda tidak memiliki izin untuk mengubah jurnal guru lain.' });
      }
    }

    const fields = ['journal_date','meeting_number','start_time','end_time','topic','learning_objectives',
                    'teaching_method','media_used','activities','student_count','notes','status'];
    // Prevent reverting back from Submitted to Draft by non-admin
    if (req.body.status && req.body.status === 'Draft' && existing.rows[0].status === 'Submitted'
        && !['admin','wakil_kurikulum'].includes(req.user.role_name)) {
      return res.status(403).json({ success: false, message: 'Jurnal yang sudah diajukan tidak bisa dikembalikan ke Draft.' });
    }
    const updates = []; const params = []; let idx = 1;
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f}=$${idx++}`); params.push(req.body[f]); }
    }
    if (updates.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada data yang diubah.' });
    params.push(req.params.id);

    const result = await query(`UPDATE teaching_journals SET ${updates.join(',')} WHERE id=$${idx} RETURNING *`, params);
    await deleteCache('journals:*');
    res.json({ success: true, message: 'Jurnal diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function verify(req, res) {
  try {
    const result = await query(
      `UPDATE teaching_journals SET status='Verified', verified_by=$1, verified_at=NOW()
       WHERE id=$2 RETURNING *`,
      [req.user.id, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Jurnal tidak ditemukan.' });
    await logActivity(req.user.id, 'VERIFY', 'journals', req.params.id, 'journal', null, { status: 'Verified' }, req);
    res.json({ success: true, message: 'Jurnal berhasil diverifikasi.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function remove(req, res) {
  try {
    const existing = await query('SELECT status, teacher_id FROM teaching_journals WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) return res.status(404).json({ success: false, message: 'Jurnal tidak ditemukan.' });
    if (existing.rows[0].status === 'Verified') return res.status(403).json({ success: false, message: 'Jurnal yang sudah diverifikasi tidak dapat dihapus.' });

    // Ownership check: guru can only delete their own journals
    if (req.user.role_name === 'guru' || req.user.role_name === 'wali_kelas') {
      const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
      if (t.rows.length === 0 || t.rows[0].id !== existing.rows[0].teacher_id) {
        return res.status(403).json({ success: false, message: 'Anda tidak memiliki izin untuk menghapus jurnal guru lain.' });
      }
    }

    await query('DELETE FROM teaching_journals WHERE id = $1', [req.params.id]);
    await deleteCache('journals:*');
    res.json({ success: true, message: 'Jurnal dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

module.exports = { getAll, getOne, getSummary, create, update, verify, remove };
