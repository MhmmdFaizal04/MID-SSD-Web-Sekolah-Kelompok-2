const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { query } = require('../config/database');
const logger = require('../config/logger');

router.use(authenticate);

// Middleware: only orang_tua role (or admin for testing)
function parentOnly(req, res, next) {
  if (!['orang_tua', 'admin'].includes(req.user.role_name)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak.' });
  }
  next();
}

// Helper: get student(s) linked to this parent account
async function getChildIds(parentUserId) {
  // Lookup by parent phone/email matching student's parent data, or via parent_user_id column if exists
  const result = await query(
    `SELECT s.id FROM students s
     WHERE s.parent_user_id = $1`,
    [parentUserId]
  );
  return result.rows.map(r => r.id);
}

// GET /api/parent/children — list children of this parent
router.get('/children', parentOnly, async (req, res) => {
  try {
    const childIds = await getChildIds(req.user.id);
    if (childIds.length === 0) return res.json({ success: true, data: [] });

    const result = await query(
      `SELECT s.id, s.nis, s.full_name, s.gender, s.status, s.photo_url,
              c.class_name, c.grade_level, ay.year_name AS academic_year
       FROM students s
       LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
       LEFT JOIN classes c ON c.id = sc.class_id
       LEFT JOIN academic_years ay ON ay.id = sc.academic_year_id
       WHERE s.id = ANY($1::uuid[])`,
      [childIds]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// GET /api/parent/children/:studentId/grades — nilai anak
router.get('/children/:studentId/grades', parentOnly, async (req, res) => {
  try {
    const childIds = await getChildIds(req.user.id);
    if (!childIds.includes(req.params.studentId) && req.user.role_name !== 'admin') {
      return res.status(403).json({ success: false, message: 'Anda tidak memiliki akses ke data siswa ini.' });
    }
    const result = await query(
      `SELECT g.id, g.score, g.exam_type, g.exam_date, g.notes,
              sub.name AS subject_name, sub.code AS subject_code,
              c.class_name, ay.year_name AS academic_year, sem.semester_number
       FROM grades g
       JOIN subjects sub ON sub.id = g.subject_id
       JOIN classes c ON c.id = g.class_id
       JOIN academic_years ay ON ay.id = g.academic_year_id
       JOIN semesters sem ON sem.id = g.semester_id
       WHERE g.student_id = $1
       ORDER BY ay.year_name DESC, sem.semester_number, sub.name`,
      [req.params.studentId]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// GET /api/parent/children/:studentId/schedule — jadwal anak
router.get('/children/:studentId/schedule', parentOnly, async (req, res) => {
  try {
    const childIds = await getChildIds(req.user.id);
    if (!childIds.includes(req.params.studentId) && req.user.role_name !== 'admin') {
      return res.status(403).json({ success: false, message: 'Akses ditolak.' });
    }
    const classResult = await query(
      `SELECT sc.class_id FROM student_classes sc WHERE sc.student_id = $1 AND sc.is_active = TRUE LIMIT 1`,
      [req.params.studentId]
    );
    if (classResult.rows.length === 0) return res.json({ success: true, data: [] });
    const classId = classResult.rows[0].class_id;
    const result = await query(
      `SELECT sch.id, sch.day_of_week, sch.start_time, sch.end_time, sch.room,
              sub.name AS subject_name, t.full_name AS teacher_name
       FROM schedules sch
       JOIN subjects sub ON sub.id = sch.subject_id
       LEFT JOIN teachers t ON t.id = sch.teacher_id
       WHERE sch.class_id = $1
       ORDER BY sch.day_of_week, sch.start_time`,
      [classId]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

// GET /api/parent/children/:studentId/bk — kasus BK anak (info terbatas)
router.get('/children/:studentId/bk', parentOnly, async (req, res) => {
  try {
    const childIds = await getChildIds(req.user.id);
    if (!childIds.includes(req.params.studentId) && req.user.role_name !== 'admin') {
      return res.status(403).json({ success: false, message: 'Akses ditolak.' });
    }
    const result = await query(
      `SELECT bc.id, bc.case_date, bc.case_type, bc.title, bc.status,
              bc.severity, bc.follow_up_date, bc.parent_notified,
              t.full_name AS counselor_name
       FROM bk_cases bc
       LEFT JOIN teachers t ON t.id = bc.counselor_id
       WHERE bc.student_id = $1
       ORDER BY bc.case_date DESC`,
      [req.params.studentId]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
});

module.exports = router;
