const { query } = require('../config/database');
const { getCache, setCache, deleteCache } = require('../config/redis');
const logger = require('../config/logger');

async function getSchedules(req, res) {
  const { class_id, teacher_id, academic_year_id, semester_id, day_of_week } = req.query;
  const cacheKey = `schedules:${class_id}:${teacher_id}:${academic_year_id}:${semester_id}`;
  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);

  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;
    if (class_id)         { conditions.push(`s.class_id = $${idx++}`); params.push(class_id); }
    if (teacher_id)       { conditions.push(`s.teacher_id = $${idx++}`); params.push(teacher_id); }
    if (academic_year_id) { conditions.push(`s.academic_year_id = $${idx++}`); params.push(academic_year_id); }
    if (semester_id)      { conditions.push(`s.semester_id = $${idx++}`); params.push(semester_id); }
    if (day_of_week)      { conditions.push(`s.day_of_week = $${idx++}`); params.push(day_of_week); }
    const where = conditions.join(' AND ');

    const result = await query(
      `SELECT s.*, c.class_name, sub.name AS subject_name, sub.code AS subject_code,
              t.full_name AS teacher_name, ay.year_name, sem.semester_number
       FROM schedules s
       JOIN classes c ON c.id = s.class_id
       JOIN subjects sub ON sub.id = s.subject_id
       LEFT JOIN teachers t ON t.id = s.teacher_id
       JOIN academic_years ay ON ay.id = s.academic_year_id
       JOIN semesters sem ON sem.id = s.semester_id
       WHERE ${where} ORDER BY s.day_of_week, s.start_time`,
      params
    );
    const response = { success: true, data: result.rows };
    await setCache(cacheKey, response, 600);
    res.json(response);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function createSchedule(req, res) {
  const { class_id, subject_id, academic_year_id, semester_id, day_of_week, start_time, end_time } = req.body;
  // Sanitize optional UUID fields — empty string must become null
  const teacher_id = req.body.teacher_id || null;
  const room       = req.body.room       || null;
  if (!class_id || !subject_id || !day_of_week || !start_time || !end_time || !academic_year_id || !semester_id) {
    return res.status(400).json({ success: false, message: 'Kelas, Mapel, Hari, Jam, Tahun Ajaran, dan Semester wajib diisi.' });
  }
  try {
    const result = await query(
      `INSERT INTO schedules (class_id, subject_id, teacher_id, academic_year_id, semester_id, day_of_week, start_time, end_time, room)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [class_id, subject_id, teacher_id, academic_year_id, semester_id, day_of_week, start_time, end_time, room]
    );
    await deleteCache('schedules:*');
    res.status(201).json({ success: true, message: 'Jadwal berhasil ditambahkan.', data: result.rows[0] });
  } catch (err) {
    logger.error('createSchedule: ' + err.message);
    res.status(500).json({ success: false, message: err.message });
  }
}

async function deleteSchedule(req, res) {
  try {
    await query('DELETE FROM schedules WHERE id = $1', [req.params.id]);
    await deleteCache('schedules:*');
    res.json({ success: true, message: 'Jadwal dihapus.' });
  } catch (err) {
    logger.error('deleteSchedule: ' + err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function updateSchedule(req, res) {
  const { class_id, subject_id, academic_year_id, semester_id, day_of_week, start_time, end_time } = req.body;
  const teacher_id = req.body.teacher_id || null;
  const room       = req.body.room       || null;
  try {
    const result = await query(
      `UPDATE schedules SET
        class_id = COALESCE($1, class_id),
        subject_id = COALESCE($2, subject_id),
        teacher_id = $3,
        academic_year_id = COALESCE($4, academic_year_id),
        semester_id = COALESCE($5, semester_id),
        day_of_week = COALESCE($6, day_of_week),
        start_time = COALESCE($7, start_time),
        end_time = COALESCE($8, end_time),
        room = $9
       WHERE id = $10 RETURNING *`,
      [class_id, subject_id, teacher_id, academic_year_id, semester_id, day_of_week, start_time, end_time, room, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Jadwal tidak ditemukan.' });
    await deleteCache('schedules:*');
    res.json({ success: true, message: 'Jadwal diperbarui.', data: result.rows[0] });
  } catch (err) {
    logger.error('updateSchedule: ' + err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getGrades(req, res) {
  const { student_id, class_id, subject_id, exam_type, academic_year_id, semester_id } = req.query;
  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;

    // Students only see their own grades
    if (req.user.role_name === 'siswa') {
      const s = await query('SELECT id FROM students WHERE user_id = $1', [req.user.id]);
      if (s.rows.length > 0) { conditions.push(`g.student_id = $${idx++}`); params.push(s.rows[0].id); }
    } else {
      if (student_id) { conditions.push(`g.student_id = $${idx++}`); params.push(student_id); }
    }

    // Guru only see grades for classes/subjects they teach (from schedules)
    // wali_kelas sees all (they oversee a full class)
    if (req.user.role_name === 'guru') {
      const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
      if (t.rows.length > 0) {
        const teacherId = t.rows[0].id;
        // Get class_ids and subject_ids this teacher is assigned to
        const sch = await query(
          `SELECT DISTINCT class_id, subject_id FROM schedules WHERE teacher_id = $1`,
          [teacherId]
        );
        if (sch.rows.length === 0) {
          // Teacher has no schedule, restrict to their own teacher_id in grades
          conditions.push(`g.teacher_id = $${idx++}`); params.push(teacherId);
        } else {
          // Build IN filter: (class_id, subject_id) must be in their schedule pairs
          const pairs = sch.rows.map((_, i) => `(g.class_id = $${idx + i * 2} AND g.subject_id = $${idx + i * 2 + 1})`);
          conditions.push(`(${pairs.join(' OR ')})`);
          sch.rows.forEach(r => { params.push(r.class_id); params.push(r.subject_id); idx += 2; });
        }
      }
    }

    if (class_id)         { conditions.push(`g.class_id = $${idx++}`); params.push(class_id); }
    if (subject_id)       { conditions.push(`g.subject_id = $${idx++}`); params.push(subject_id); }
    if (exam_type)        { conditions.push(`g.exam_type = $${idx++}`); params.push(exam_type); }
    if (academic_year_id) { conditions.push(`g.academic_year_id = $${idx++}`); params.push(academic_year_id); }
    if (semester_id)      { conditions.push(`g.semester_id = $${idx++}`); params.push(semester_id); }

    const where = conditions.join(' AND ');
    const result = await query(
      `SELECT g.*, s.full_name AS student_name, s.nis, sub.name AS subject_name,
              c.class_name, t.full_name AS teacher_name, ay.year_name, sem.semester_number
       FROM grades g
       JOIN students s ON s.id = g.student_id
       JOIN subjects sub ON sub.id = g.subject_id
       JOIN classes c ON c.id = g.class_id
       LEFT JOIN teachers t ON t.id = g.teacher_id
       JOIN academic_years ay ON ay.id = g.academic_year_id
       JOIN semesters sem ON sem.id = g.semester_id
       WHERE ${where} ORDER BY s.full_name, sub.name, g.exam_date`,
      params
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getGradeReport(req, res) {
  const { class_id, academic_year_id, semester_id } = req.query;
  try {
    const result = await query(
      `SELECT s.id AS student_id, s.nis, s.full_name AS student_name,
              sub.id AS subject_id, sub.name AS subject_name,
              AVG(g.score) AS average_score,
              COUNT(g.id) AS exam_count,
              MIN(g.score) AS min_score, MAX(g.score) AS max_score
       FROM grades g
       JOIN students s ON s.id = g.student_id
       JOIN subjects sub ON sub.id = g.subject_id
       WHERE ($1::int IS NULL OR g.class_id = $1)
         AND ($2::int IS NULL OR g.academic_year_id = $2)
         AND ($3::int IS NULL OR g.semester_id = $3)
       GROUP BY s.id, s.nis, s.full_name, sub.id, sub.name
       ORDER BY s.full_name, sub.name`,
      [class_id || null, academic_year_id || null, semester_id || null]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function createGrade(req, res) {
  const { student_id, subject_id, class_id, exam_type, exam_date, score, notes } = req.body;
  if (!student_id || !subject_id || !exam_type || score === undefined) {
    return res.status(400).json({ success: false, message: 'Data wajib tidak lengkap.' });
  }
  try {
    const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
    const teacherId = t.rows[0]?.id;

    // Guru: hanya boleh input nilai untuk kelas & mapel yang ada di jadwalnya
    if (req.user.role_name === 'guru' && teacherId) {
      const sch = await query(
        'SELECT id FROM schedules WHERE teacher_id=$1 AND class_id=$2 AND subject_id=$3',
        [teacherId, class_id, subject_id]
      );
      if (sch.rows.length === 0) {
        return res.status(403).json({ success: false, message: 'Anda hanya dapat mengisi nilai untuk kelas dan mata pelajaran yang Anda ajar.' });
      }
    }

    const ay = await query('SELECT id FROM academic_years WHERE is_active = TRUE LIMIT 1');
    const ayId = ay.rows[0]?.id;
    const sem = ayId ? await query('SELECT id FROM semesters WHERE academic_year_id=$1 AND is_active=TRUE LIMIT 1', [ayId]) : { rows: [] };

    const result = await query(
      `INSERT INTO grades (student_id, subject_id, class_id, teacher_id, academic_year_id, semester_id, exam_type, exam_date, score, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [student_id, subject_id, class_id, teacherId, ayId, sem.rows[0]?.id, exam_type, exam_date, score, notes]
    );
    res.status(201).json({ success: true, message: 'Nilai berhasil disimpan.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function updateGrade(req, res) {
  try {
    const result = await query(
      'UPDATE grades SET score=$1, notes=$2, exam_date=$3 WHERE id=$4 RETURNING *',
      [req.body.score, req.body.notes, req.body.exam_date, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Nilai tidak ditemukan.' });
    res.json({ success: true, message: 'Nilai diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function deleteGrade(req, res) {
  try {
    await query('DELETE FROM grades WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Nilai dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getAttendance(req, res) {
  const { class_id, student_id, subject_id, startDate, endDate } = req.query;
  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;
    if (class_id)   { conditions.push(`a.class_id = $${idx++}`); params.push(class_id); }
    if (student_id) { conditions.push(`a.student_id = $${idx++}`); params.push(student_id); }
    if (subject_id) { conditions.push(`a.subject_id = $${idx++}`); params.push(subject_id); }
    if (startDate)  { conditions.push(`a.attendance_date >= $${idx++}`); params.push(startDate); }
    if (endDate)    { conditions.push(`a.attendance_date <= $${idx++}`); params.push(endDate); }
    const where = conditions.join(' AND ');

    const result = await query(
      `SELECT a.*, s.full_name AS student_name, s.nis, sub.name AS subject_name
       FROM attendance a
       JOIN students s ON s.id = a.student_id
       LEFT JOIN subjects sub ON sub.id = a.subject_id
       WHERE ${where} ORDER BY a.attendance_date DESC`,
      params
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function bulkAttendance(req, res) {
  const { attendance_date, class_id, subject_id, journal_id, records } = req.body;
  if (!attendance_date || !records || !Array.isArray(records)) {
    return res.status(400).json({ success: false, message: 'Data tidak valid.' });
  }
  try {
    const t = await query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
    const teacherId = t.rows[0]?.id;

    for (const r of records) {
      await query(
        `INSERT INTO attendance (student_id, class_id, subject_id, teacher_id, journal_id, attendance_date, status, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (student_id, journal_id) DO UPDATE SET status=$7, notes=$8`,
        [r.student_id, class_id, subject_id, teacherId, journal_id, attendance_date, r.status || 'Hadir', r.notes]
      );
    }
    res.json({ success: true, message: `Absensi ${records.length} siswa berhasil disimpan.` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getClasses(req, res) {
  const { academic_year_id, grade_level } = req.query;
  const cacheKey = `classes:${academic_year_id}:${grade_level}`;
  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);
  try {
    let conditions = ['c.is_active = TRUE'];
    let params = [];
    let idx = 1;
    if (academic_year_id) { conditions.push(`c.academic_year_id = $${idx++}`); params.push(academic_year_id); }
    if (grade_level)      { conditions.push(`c.grade_level = $${idx++}`); params.push(grade_level); }
    const where = conditions.join(' AND ');

    const result = await query(
      `SELECT c.*, t.full_name AS homeroom_teacher_name, ay.year_name,
              COUNT(sc.student_id) AS student_count
       FROM classes c
       LEFT JOIN teachers t ON t.id = c.homeroom_teacher_id
       LEFT JOIN academic_years ay ON ay.id = c.academic_year_id
       LEFT JOIN student_classes sc ON sc.class_id = c.id AND sc.is_active = TRUE
       WHERE ${where} GROUP BY c.id, t.full_name, ay.year_name ORDER BY c.grade_level, c.class_name`,
      params
    );
    const response = { success: true, data: result.rows };
    await setCache(cacheKey, response, 300);
    res.json(response);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function createClass(req, res) {
  const { class_name, grade_level, major, academic_year_id, homeroom_teacher_id, capacity, room } = req.body;
  try {
    const result = await query(
      `INSERT INTO classes (class_name, grade_level, major, academic_year_id, homeroom_teacher_id, capacity, room)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [class_name, grade_level, major, academic_year_id, homeroom_teacher_id, capacity || 36, room]
    );
    res.status(201).json({ success: true, message: 'Kelas berhasil ditambahkan.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function updateClass(req, res) {
  const { class_name, grade_level, major, homeroom_teacher_id, capacity, room, is_active } = req.body;
  try {
    const result = await query(
      `UPDATE classes SET class_name=COALESCE($1,class_name), grade_level=COALESCE($2,grade_level),
       major=COALESCE($3,major), homeroom_teacher_id=COALESCE($4,homeroom_teacher_id),
       capacity=COALESCE($5,capacity), room=COALESCE($6,room), is_active=COALESCE($7,is_active)
       WHERE id=$8 RETURNING *`,
      [class_name, grade_level, major, homeroom_teacher_id, capacity, room, is_active, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Kelas tidak ditemukan.' });
    res.json({ success: true, message: 'Kelas diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getSubjects(req, res) {
  const cacheKey = 'subjects:all';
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
}

async function getAcademicYears(req, res) {
  const cached = await getCache('academic_years');
  if (cached) return res.json(cached);
  try {
    const result = await query('SELECT * FROM academic_years ORDER BY start_date DESC');
    const semesters = await query('SELECT * FROM semesters ORDER BY academic_year_id, semester_number');
    const response = { success: true, data: result.rows, semesters: semesters.rows };
    await setCache('academic_years', response, 600);
    res.json(response);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function createAcademicYear(req, res) {
  const { year_name, start_date, end_date, is_active } = req.body;
  if (!year_name || !start_date || !end_date) {
    return res.status(400).json({ success: false, message: 'Nama tahun, tanggal mulai, dan tanggal selesai wajib diisi.' });
  }
  try {
    const dup = await query('SELECT id FROM academic_years WHERE year_name=$1', [year_name]);
    if (dup.rows.length > 0) return res.status(409).json({ success: false, message: 'Tahun ajaran sudah ada.' });

    // Jika set aktif, nonaktifkan yang lain
    if (is_active) await query('UPDATE academic_years SET is_active=FALSE');

    const result = await query(
      `INSERT INTO academic_years (year_name, start_date, end_date, is_active) VALUES ($1,$2,$3,$4) RETURNING *`,
      [year_name, start_date, end_date, is_active || false]
    );
    // Auto-create 2 semesters
    const ayId = result.rows[0].id;
    await query(
      `INSERT INTO semesters (academic_year_id, semester_number, start_date, end_date, is_active) VALUES
       ($1,1,$2,$3,false), ($1,2,$4,$5,false)`,
      [ayId, start_date, end_date, start_date, end_date]
    );
    await deleteCache('academic_years');
    res.status(201).json({ success: true, message: 'Tahun ajaran berhasil ditambahkan.', data: result.rows[0] });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function updateAcademicYear(req, res) {
  const { year_name, start_date, end_date, is_active } = req.body;
  try {
    if (is_active) await query('UPDATE academic_years SET is_active=FALSE');
    const fields = []; const params = []; let idx = 1;
    if (year_name !== undefined)  { fields.push(`year_name=$${idx++}`);  params.push(year_name); }
    if (start_date !== undefined) { fields.push(`start_date=$${idx++}`); params.push(start_date); }
    if (end_date !== undefined)   { fields.push(`end_date=$${idx++}`);   params.push(end_date); }
    if (is_active !== undefined)  { fields.push(`is_active=$${idx++}`);  params.push(is_active); }
    if (fields.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada data yang diubah.' });
    params.push(req.params.id);
    const result = await query(`UPDATE academic_years SET ${fields.join(',')} WHERE id=$${idx} RETURNING *`, params);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Tahun ajaran tidak ditemukan.' });
    await deleteCache('academic_years');
    res.json({ success: true, message: 'Tahun ajaran diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function updateSemester(req, res) {
  const { start_date, end_date, is_active } = req.body;
  try {
    if (is_active) {
      // Hanya satu semester aktif per waktu
      await query('UPDATE semesters SET is_active=FALSE');
    }
    const fields = []; const params = []; let idx = 1;
    if (start_date !== undefined) { fields.push(`start_date=$${idx++}`); params.push(start_date); }
    if (end_date !== undefined)   { fields.push(`end_date=$${idx++}`);   params.push(end_date); }
    if (is_active !== undefined)  { fields.push(`is_active=$${idx++}`);  params.push(is_active); }
    if (fields.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada data yang diubah.' });
    params.push(req.params.id);
    const result = await query(`UPDATE semesters SET ${fields.join(',')} WHERE id=$${idx} RETURNING *`, params);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Semester tidak ditemukan.' });
    await deleteCache('academic_years');
    res.json({ success: true, message: 'Semester diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getClassStudents(req, res) {
  const { id } = req.params;
  try {
    const classInfo = await query(
      `SELECT c.*, t.full_name AS homeroom_teacher_name, ay.year_name
       FROM classes c
       LEFT JOIN teachers t ON t.id = c.homeroom_teacher_id
       LEFT JOIN academic_years ay ON ay.id = c.academic_year_id
       WHERE c.id = $1`, [id]
    );
    if (classInfo.rows.length === 0) return res.status(404).json({ success: false, message: 'Kelas tidak ditemukan.' });

    const students = await query(
      `SELECT s.id, s.nis, s.nisn, s.full_name, s.gender, s.phone, s.status
       FROM students s
       JOIN student_classes sc ON sc.student_id = s.id
       WHERE sc.class_id = $1 AND sc.is_active = TRUE
       ORDER BY s.full_name`, [id]
    );
    res.json({ success: true, class: classInfo.rows[0], data: students.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

module.exports = {
  getSchedules, createSchedule, updateSchedule, deleteSchedule,
  getGrades, getGradeReport, createGrade, updateGrade, deleteGrade,
  getAttendance, bulkAttendance,
  getClasses, getClassStudents, createClass, updateClass,
  getSubjects, getAcademicYears, createAcademicYear, updateAcademicYear, updateSemester
};
