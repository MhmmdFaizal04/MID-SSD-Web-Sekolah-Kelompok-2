const { query } = require('../config/database');
const { getCache, setCache } = require('../config/redis');
const logger = require('../config/logger');

async function getDashboard(req, res) {
  const role = req.user.role_name;
  const cacheKey = `dashboard:${role}:${req.user.id}`;
  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);

  try {
    let data = {};

    // ==========================
    // ADMIN / KEPALA SEKOLAH
    // ==========================
    if (['admin', 'kepala_sekolah'].includes(role)) {
      const students = await query(`
        SELECT COUNT(*) AS total,
               COUNT(*) FILTER (WHERE status = 'Aktif') AS aktif,
               COUNT(*) FILTER (WHERE gender = 'L') AS laki,
               COUNT(*) FILTER (WHERE gender = 'P') AS perempuan
        FROM students`);

      const teachers = await query(`SELECT COUNT(*) AS total FROM teachers WHERE is_active = TRUE`);
      const users    = await query(`SELECT COUNT(*) AS total FROM users WHERE is_active = TRUE`);
      const classes  = await query(`SELECT COUNT(*) AS total FROM classes WHERE is_active = TRUE`);

      const recentJournals = await query(`
        SELECT j.journal_date, j.topic, t.full_name AS teacher_name, c.class_name, sub.name AS subject_name, j.status
        FROM teaching_journals j
        JOIN teachers t ON t.id = j.teacher_id
        JOIN classes c ON c.id = j.class_id
        JOIN subjects sub ON sub.id = j.subject_id
        ORDER BY j.created_at DESC LIMIT 8`);

      const bkStats = await query(`
        SELECT
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE case_type = 'Pelanggaran') AS pelanggaran,
          COUNT(*) FILTER (WHERE case_type = 'Prestasi') AS prestasi,
          COUNT(*) FILTER (WHERE status = 'Terbuka') AS terbuka
        FROM bk_cases`);

      const journalStats = await query(`
        SELECT
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE status = 'Verified') AS verified,
          COUNT(*) FILTER (WHERE status = 'Submitted') AS submitted,
          COUNT(*) FILTER (WHERE status = 'Draft') AS draft
        FROM teaching_journals`);

      const recentActivity = await query(`
        SELECT al.action, al.module, al.created_at, u.full_name, u.username
        FROM activity_logs al
        LEFT JOIN users u ON u.id = al.user_id
        ORDER BY al.created_at DESC LIMIT 10`);

      const byClass = await query(`
        SELECT c.class_name, COUNT(sc.student_id) AS jumlah_siswa
        FROM classes c
        LEFT JOIN student_classes sc ON sc.class_id = c.id AND sc.is_active = TRUE
        WHERE c.is_active = TRUE
        GROUP BY c.id, c.class_name ORDER BY c.grade_level, c.class_name`);

      data = {
        stats: {
          students: students.rows[0],
          teachers: teachers.rows[0],
          users: users.rows[0],
          classes: classes.rows[0],
        },
        journalStats: journalStats.rows[0],
        bkStats: bkStats.rows[0],
        recentJournals: recentJournals.rows,
        recentActivity: recentActivity.rows,
        byClass: byClass.rows,
      };
    }

    // ==========================
    // GURU
    // ==========================
    else if (role === 'guru' || role === 'wali_kelas' || role === 'wakil_kurikulum') {
      const teacher = await query('SELECT * FROM teachers WHERE user_id = $1', [req.user.id]);
      const teacherId = teacher.rows[0]?.id;

      const myJournals = teacherId ? await query(`
        SELECT COUNT(*) AS total,
               COUNT(*) FILTER (WHERE status = 'Draft') AS draft,
               COUNT(*) FILTER (WHERE status = 'Submitted') AS submitted,
               COUNT(*) FILTER (WHERE status = 'Verified') AS verified
        FROM teaching_journals WHERE teacher_id = $1`, [teacherId])
        : { rows: [{ total: 0, draft: 0, submitted: 0, verified: 0 }] };

      const recentJournals = teacherId ? await query(`
        SELECT j.journal_date, j.topic, c.class_name, sub.name AS subject_name, j.status
        FROM teaching_journals j
        JOIN classes c ON c.id = j.class_id
        JOIN subjects sub ON sub.id = j.subject_id
        WHERE j.teacher_id = $1 ORDER BY j.journal_date DESC LIMIT 6`, [teacherId])
        : { rows: [] };

      const myClasses = teacherId ? await query(`
        SELECT DISTINCT c.class_name, c.grade_level, c.major, COUNT(sc.student_id) AS student_count
        FROM teaching_journals j
        JOIN classes c ON c.id = j.class_id
        LEFT JOIN student_classes sc ON sc.class_id = c.id AND sc.is_active = TRUE
        WHERE j.teacher_id = $1 GROUP BY c.id ORDER BY c.grade_level`, [teacherId])
        : { rows: [] };

      data = {
        teacher: teacher.rows[0] || null,
        journalStats: myJournals.rows[0],
        recentJournals: recentJournals.rows,
        myClasses: myClasses.rows,
      };
    }

    // ==========================
    // GURU BK
    // ==========================
    else if (role === 'guru_bk') {
      const teacher = await query('SELECT * FROM teachers WHERE user_id = $1', [req.user.id]);
      const teacherId = teacher.rows[0]?.id;

      const caseStats = teacherId ? await query(`
        SELECT COUNT(*) AS total,
               COUNT(*) FILTER (WHERE status = 'Terbuka') AS terbuka,
               COUNT(*) FILTER (WHERE status = 'Dalam Proses') AS dalam_proses,
               COUNT(*) FILTER (WHERE status = 'Selesai') AS selesai,
               COUNT(*) FILTER (WHERE case_type = 'Pelanggaran') AS pelanggaran,
               COUNT(*) FILTER (WHERE case_type = 'Prestasi') AS prestasi
        FROM bk_cases WHERE counselor_id = $1`, [teacherId])
        : { rows: [{}] };

      const recentCases = teacherId ? await query(`
        SELECT bc.case_date, bc.case_type, bc.title, bc.severity, bc.status,
               s.full_name AS student_name, s.nis
        FROM bk_cases bc JOIN students s ON s.id = bc.student_id
        WHERE bc.counselor_id = $1 ORDER BY bc.case_date DESC LIMIT 8`, [teacherId])
        : { rows: [] };

      data = {
        teacher: teacher.rows[0] || null,
        caseStats: caseStats.rows[0],
        recentCases: recentCases.rows,
      };
    }

    // ==========================
    // SISWA
    // ==========================
    else if (role === 'siswa') {
      const student = await query(`
        SELECT s.*, c.class_name, ay.year_name AS academic_year
        FROM students s
        LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
        LEFT JOIN classes c ON c.id = sc.class_id
        LEFT JOIN academic_years ay ON ay.id = sc.academic_year_id
        WHERE s.user_id = $1`, [req.user.id]);

      const schedule = student.rows[0] ? await query(`
        SELECT s.day_of_week, s.start_time, s.end_time, s.room,
               sub.name AS subject_name, t.full_name AS teacher_name
        FROM schedules s
        JOIN subjects sub ON sub.id = s.subject_id
        LEFT JOIN teachers t ON t.id = s.teacher_id
        WHERE s.class_id = (
          SELECT class_id FROM student_classes sc2 WHERE sc2.student_id = $1 AND sc2.is_active = TRUE LIMIT 1
        ) ORDER BY s.day_of_week, s.start_time`, [student.rows[0]?.id]) : { rows: [] };

      data = {
        student: student.rows[0] || null,
        schedule: schedule.rows,
      };
    }

    const response = { success: true, role, data };
    await setCache(cacheKey, response, 60); // 1 minute cache for dashboard
    res.json(response);
  } catch (err) {
    logger.error(`Dashboard error: ${err.message}`);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

module.exports = { getDashboard };
