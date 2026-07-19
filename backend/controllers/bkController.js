const { query } = require('../config/database');
const { logActivity } = require('../middleware/logger');
const logger = require('../config/logger');

// ======================== BK CASES ========================

async function getCases(req, res) {
  const { page = 1, limit = 20, student_id, counselor_id, case_type, status, severity, startDate, endDate } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;

    // guru_bk only sees their own cases
    if (req.user.role_name === 'guru_bk') {
      const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
      if (t.rows.length > 0) { conditions.push(`bc.counselor_id = $${idx++}`); params.push(t.rows[0].id); }
    } else if (counselor_id) {
      conditions.push(`bc.counselor_id = $${idx++}`); params.push(counselor_id);
    }

    if (student_id) { conditions.push(`bc.student_id = $${idx++}`); params.push(student_id); }
    if (case_type)  { conditions.push(`bc.case_type = $${idx++}`); params.push(case_type); }
    if (status)     { conditions.push(`bc.status = $${idx++}`); params.push(status); }
    if (severity)   { conditions.push(`bc.severity = $${idx++}`); params.push(severity); }
    if (startDate)  { conditions.push(`bc.case_date >= $${idx++}`); params.push(startDate); }
    if (endDate)    { conditions.push(`bc.case_date <= $${idx++}`); params.push(endDate); }

    const where = conditions.join(' AND ');
    const countResult = await query(`SELECT COUNT(*) FROM bk_cases bc WHERE ${where}`, params);
    const result = await query(
      `SELECT bc.id, bc.case_date, bc.case_type, bc.title, bc.severity, bc.status,
              bc.point_deduction, bc.point_addition, bc.follow_up_date, bc.parent_notified, bc.created_at,
              s.nis, s.full_name AS student_name, s.gender,
              t.full_name AS counselor_name,
              c.class_name, ay.year_name AS academic_year
       FROM bk_cases bc
       JOIN students s ON s.id = bc.student_id
       LEFT JOIN teachers t ON t.id = bc.counselor_id
       LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
       LEFT JOIN classes c ON c.id = sc.class_id
       LEFT JOIN academic_years ay ON ay.id = bc.academic_year_id
       WHERE ${where}
       ORDER BY bc.case_date DESC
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

async function getCaseOne(req, res) {
  try {
    const result = await query(
      `SELECT bc.*, s.nis, s.full_name AS student_name, s.gender, s.birth_date, s.phone,
              t.full_name AS counselor_name, c.class_name, ay.year_name AS academic_year
       FROM bk_cases bc
       JOIN students s ON s.id = bc.student_id
       LEFT JOIN teachers t ON t.id = bc.counselor_id
       LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
       LEFT JOIN classes c ON c.id = sc.class_id
       LEFT JOIN academic_years ay ON ay.id = bc.academic_year_id
       WHERE bc.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Kasus tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getCaseSummary(req, res) {
  try {
    const summary = await query(`
      SELECT
        COUNT(*)                                                          AS total_cases,
        COUNT(*) FILTER (WHERE case_type = 'Pelanggaran')                AS pelanggaran,
        COUNT(*) FILTER (WHERE case_type = 'Konseling')                  AS konseling,
        COUNT(*) FILTER (WHERE case_type = 'Prestasi')                   AS prestasi,
        COUNT(*) FILTER (WHERE case_type = 'Masalah Akademik')           AS masalah_akademik,
        COUNT(*) FILTER (WHERE status = 'Terbuka')                       AS terbuka,
        COUNT(*) FILTER (WHERE status = 'Dalam Proses')                  AS dalam_proses,
        COUNT(*) FILTER (WHERE status = 'Selesai')                       AS selesai,
        COUNT(*) FILTER (WHERE status = 'Ditutup')                       AS ditutup,
        COUNT(*) FILTER (WHERE severity IN ('Tinggi','Kritis'))          AS kasus_serius
      FROM bk_cases
    `);
    const byClass = await query(`
      SELECT COALESCE(c.class_name, 'Tidak Terdaftar') AS class_name, COUNT(bc.id) AS total_cases
      FROM bk_cases bc
      JOIN students s ON s.id = bc.student_id
      LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
      LEFT JOIN classes c ON c.id = sc.class_id
      GROUP BY c.class_name ORDER BY total_cases DESC LIMIT 10
    `);
    res.json({ success: true, data: { summary: summary.rows[0], byClass: byClass.rows } });
  } catch (err) {
    logger.error('getCaseSummary: ' + err.message);
    res.status(500).json({ success: false, message: err.message });
  }
}

async function createCase(req, res) {
  const { student_id, case_type, case_date, title, description, point_deduction, point_addition,
          severity, follow_up_action, follow_up_date, notes } = req.body;
  if (!student_id || !case_type || !case_date || !title || !description) {
    return res.status(400).json({ success: false, message: 'Data wajib tidak lengkap.' });
  }
  try {
    let counselorId = null;
    const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
    if (t.rows.length > 0) counselorId = t.rows[0].id;

    const ay = await query('SELECT id FROM academic_years WHERE is_active = TRUE LIMIT 1');
    const ayId = ay.rows[0]?.id;
    const sem = ayId ? await query('SELECT id FROM semesters WHERE academic_year_id = $1 AND is_active = TRUE LIMIT 1', [ayId]) : { rows: [] };

    const result = await query(
      `INSERT INTO bk_cases (student_id, counselor_id, academic_year_id, semester_id, case_type, case_date,
        title, description, point_deduction, point_addition, severity, follow_up_action, follow_up_date, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [student_id, counselorId, ayId, sem.rows[0]?.id, case_type, case_date, title, description,
       point_deduction || 0, point_addition || 0, severity || 'Rendah', follow_up_action, follow_up_date, notes]
    );
    await logActivity(req.user.id, 'CREATE', 'bk', result.rows[0].id, 'bk_case', null, { case_type, title }, req);
    res.status(201).json({ success: true, message: 'Kasus BK berhasil dicatat.', data: result.rows[0] });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function updateCase(req, res) {
  const fields = ['case_type','case_date','title','description','point_deduction','point_addition','severity','follow_up_action','follow_up_date','parent_notified','notes'];
  try {
    const updates = []; const params = []; let idx = 1;
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f}=$${idx++}`); params.push(req.body[f]); }
    }
    if (req.body.parent_notified) { updates.push(`parent_notified_at=NOW()`); }
    if (updates.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada data yang diubah.' });
    params.push(req.params.id);
    const result = await query(`UPDATE bk_cases SET ${updates.join(',')} WHERE id=$${idx} RETURNING *`, params);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Kasus tidak ditemukan.' });
    res.json({ success: true, message: 'Kasus diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function updateCaseStatus(req, res) {
  const { status } = req.body;
  const validStatuses = ['Terbuka', 'Dalam Proses', 'Selesai', 'Ditutup'];
  if (!validStatuses.includes(status)) return res.status(400).json({ success: false, message: 'Status tidak valid.' });
  try {
    const result = await query('UPDATE bk_cases SET status=$1 WHERE id=$2 RETURNING *', [status, req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Kasus tidak ditemukan.' });
    res.json({ success: true, message: `Status kasus diubah menjadi ${status}.`, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function deleteCase(req, res) {
  try {
    const result = await query('DELETE FROM bk_cases WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Kasus tidak ditemukan.' });
    res.json({ success: true, message: 'Kasus dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

// ======================== COUNSELING NOTES ========================

async function getCounselingNotes(req, res) {
  try {
    const result = await query(
      `SELECT cn.*, t.full_name AS counselor_name
       FROM bk_counseling_notes cn
       LEFT JOIN teachers t ON t.id = cn.counselor_id
       WHERE cn.case_id = $1 ORDER BY cn.session_date ASC`,
      [req.params.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function addCounselingNote(req, res) {
  const { session_date, session_number, complaints, analysis, action_taken, result: resultText, next_session_plan, is_confidential } = req.body;
  if (!session_date) return res.status(400).json({ success: false, message: 'Tanggal sesi wajib diisi.' });
  try {
    let counselorId = null;
    const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
    if (t.rows.length > 0) counselorId = t.rows[0].id;

    const note = await query(
      `INSERT INTO bk_counseling_notes (case_id, counselor_id, session_date, session_number, complaints,
        analysis, action_taken, result, next_session_plan, is_confidential)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [req.params.id, counselorId, session_date, session_number, complaints, analysis,
       action_taken, resultText, next_session_plan, is_confidential !== false]
    );

    // Update case status to "Dalam Proses"
    await query(`UPDATE bk_cases SET status='Dalam Proses' WHERE id=$1 AND status='Terbuka'`, [req.params.id]);

    res.status(201).json({ success: true, message: 'Catatan konseling ditambahkan.', data: note.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function updateCounselingNote(req, res) {
  const fields = ['session_date','complaints','analysis','action_taken','result','next_session_plan'];
  try {
    const updates = []; const params = []; let idx = 1;
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f}=$${idx++}`); params.push(req.body[f]); }
    }
    if (updates.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada perubahan.' });
    params.push(req.params.noteId);
    const result = await query(`UPDATE bk_counseling_notes SET ${updates.join(',')} WHERE id=$${idx} RETURNING *`, params);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Catatan tidak ditemukan.' });
    res.json({ success: true, message: 'Catatan diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

// ======================== VIOLATIONS ========================

async function getViolations(req, res) {
  const { student_id, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;
    if (student_id) { conditions.push(`sv.student_id = $${idx++}`); params.push(student_id); }

    const where = conditions.join(' AND ');
    const result = await query(
      `SELECT sv.*, s.full_name AS student_name, s.nis, t.full_name AS teacher_name
       FROM student_violations sv
       JOIN students s ON s.id = sv.student_id
       LEFT JOIN teachers t ON t.id = sv.teacher_id
       WHERE ${where} ORDER BY sv.violation_date DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, parseInt(limit), offset]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function createViolation(req, res) {
  const { student_id, violation_date, violation_type, description, points, sanction } = req.body;
  if (!student_id || !violation_type || !description) {
    return res.status(400).json({ success: false, message: 'Data wajib tidak lengkap.' });
  }
  try {
    const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
    const teacherId = t.rows[0]?.id;
    const ay = await query('SELECT id FROM academic_years WHERE is_active = TRUE LIMIT 1');

    const result = await query(
      `INSERT INTO student_violations (student_id, teacher_id, academic_year_id, violation_date, violation_type, description, points, sanction)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [student_id, teacherId, ay.rows[0]?.id, violation_date || new Date(), violation_type, description, points || 0, sanction]
    );
    res.status(201).json({ success: true, message: 'Pelanggaran dicatat.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

// ======================== ACHIEVEMENTS ========================

async function getAchievements(req, res) {
  const { student_id, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;
    if (student_id) { conditions.push(`sa.student_id = $${idx++}`); params.push(student_id); }
    const where = conditions.join(' AND ');

    const result = await query(
      `SELECT sa.*, s.full_name AS student_name, s.nis
       FROM student_achievements sa
       JOIN students s ON s.id = sa.student_id
       WHERE ${where} ORDER BY sa.achievement_date DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, parseInt(limit), offset]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function createAchievement(req, res) {
  const { student_id, achievement_date, achievement_name, category, level, rank, organizer, description, points } = req.body;
  if (!student_id || !achievement_name) return res.status(400).json({ success: false, message: 'Data wajib tidak lengkap.' });
  try {
    const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
    const result = await query(
      `INSERT INTO student_achievements (student_id, teacher_id, achievement_date, achievement_name, category, level, rank, organizer, description, points)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [student_id, t.rows[0]?.id, achievement_date || new Date(), achievement_name, category, level, rank, organizer, description, points || 0]
    );
    res.status(201).json({ success: true, message: 'Prestasi dicatat.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

module.exports = {
  getCases, getCaseOne, getCaseSummary, createCase, updateCase, updateCaseStatus, deleteCase,
  getCounselingNotes, addCounselingNote, updateCounselingNote,
  getViolations, createViolation,
  getAchievements, createAchievement
};
