const { query } = require('../config/database');
const { getCache, setCache, deleteCache } = require('../config/redis');
const { logActivity } = require('../middleware/logger');
const logger = require('../config/logger');

const CACHE_TTL = 120; // 2 minutes

async function getAll(req, res) {
  const { page = 1, limit = 20, search = '', status, class_id, gender, academic_year_id } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const cacheKey = `students:list:${page}:${limit}:${search}:${status}:${class_id}:${gender}:${academic_year_id}`;

  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);

  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;
    if (search)           { conditions.push(`(s.full_name ILIKE $${idx} OR s.nis ILIKE $${idx} OR s.nisn ILIKE $${idx})`); params.push(`%${search}%`); idx++; }
    if (status)           { conditions.push(`s.status = $${idx++}`); params.push(status); }
    if (gender)           { conditions.push(`s.gender = $${idx++}`); params.push(gender); }
    if (class_id)         { conditions.push(`sc.class_id = $${idx++}`); params.push(class_id); }
    if (academic_year_id) { conditions.push(`sc.academic_year_id = $${idx++}`); params.push(academic_year_id); }
    const where = conditions.join(' AND ');

    const countResult = await query(
      `SELECT COUNT(DISTINCT s.id) FROM students s
       LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
       WHERE ${where}`, params
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT DISTINCT s.id, s.nis, s.nisn, s.full_name, s.gender, s.status,
              s.birth_date, s.phone, s.email, s.photo_url, s.entry_year, s.created_at,
              c.class_name, c.grade_level, ay.year_name AS academic_year
       FROM students s
       LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
       LEFT JOIN classes c ON c.id = sc.class_id
       LEFT JOIN academic_years ay ON ay.id = sc.academic_year_id
       WHERE ${where}
       ORDER BY s.full_name ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, parseInt(limit), offset]
    );

    const response = {
      success: true, data: result.rows,
      meta: { total, page: +page, limit: +limit, totalPages: Math.ceil(total / parseInt(limit)) }
    };
    await setCache(cacheKey, response, CACHE_TTL);
    res.json(response);
  } catch (err) {
    logger.error(`getAll students: ${err.message}`);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getOne(req, res) {
  try {
    const result = await query(
      `SELECT s.*,
              c.class_name, c.grade_level, c.major,
              ay.year_name AS academic_year,
              t.full_name AS homeroom_teacher
       FROM students s
       LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
       LEFT JOIN classes c ON c.id = sc.class_id
       LEFT JOIN academic_years ay ON ay.id = sc.academic_year_id
       LEFT JOIN teachers t ON t.id = c.homeroom_teacher_id
       WHERE s.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Siswa tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getHistory(req, res) {
  try {
    const classes = await query(
      `SELECT sc.*, c.class_name, c.grade_level, ay.year_name, sem.semester_number
       FROM student_classes sc
       JOIN classes c ON c.id = sc.class_id
       JOIN academic_years ay ON ay.id = sc.academic_year_id
       JOIN semesters sem ON sem.id = sc.semester_id
       WHERE sc.student_id = $1 ORDER BY ay.year_name, sem.semester_number`,
      [req.params.id]
    );
    const violations = await query(
      `SELECT sv.*, t.full_name AS teacher_name FROM student_violations sv
       LEFT JOIN teachers t ON t.id = sv.teacher_id
       WHERE sv.student_id = $1 ORDER BY sv.violation_date DESC LIMIT 10`,
      [req.params.id]
    );
    const achievements = await query(
      `SELECT sa.* FROM student_achievements sa WHERE sa.student_id = $1 ORDER BY sa.achievement_date DESC LIMIT 10`,
      [req.params.id]
    );
    res.json({ success: true, data: { classes: classes.rows, violations: violations.rows, achievements: achievements.rows } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getStats(req, res) {
  try {
    const cacheKey = 'students:stats';
    const cached = await getCache(cacheKey);
    if (cached) return res.json(cached);

    const result = await query(`
      SELECT
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status = 'Aktif') AS aktif,
        COUNT(*) FILTER (WHERE status = 'Lulus') AS lulus,
        COUNT(*) FILTER (WHERE status = 'Pindah') AS pindah,
        COUNT(*) FILTER (WHERE status = 'Keluar') AS keluar,
        COUNT(*) FILTER (WHERE gender = 'L') AS laki_laki,
        COUNT(*) FILTER (WHERE gender = 'P') AS perempuan
      FROM students
    `);
    const byClass = await query(`
      SELECT c.class_name, c.grade_level, COUNT(sc.student_id) AS jumlah
      FROM classes c
      LEFT JOIN student_classes sc ON sc.class_id = c.id AND sc.is_active = TRUE
      WHERE c.academic_year_id = (SELECT id FROM academic_years WHERE is_active = TRUE LIMIT 1)
      GROUP BY c.id ORDER BY c.grade_level, c.class_name
    `);

    const response = { success: true, data: { summary: result.rows[0], byClass: byClass.rows } };
    await setCache(cacheKey, response, 300);
    res.json(response);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function create(req, res) {
  const { nis, nisn, full_name, gender, birth_place, birth_date, religion, address, phone, email,
          father_name, father_phone, mother_name, mother_phone, status, entry_year, class_id, academic_year_id } = req.body;
  if (!nis || !full_name) return res.status(400).json({ success: false, message: 'NIS dan nama lengkap wajib diisi.' });

  try {
    const exists = await query('SELECT id FROM students WHERE nis = $1', [nis]);
    if (exists.rows.length > 0) return res.status(409).json({ success: false, message: `NIS ${nis} sudah terdaftar.` });

    const result = await query(
      `INSERT INTO students (nis, nisn, full_name, gender, birth_place, birth_date, religion, address,
        phone, email, father_name, father_phone, mother_name, mother_phone, status, entry_year)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [nis, nisn, full_name, gender, birth_place, birth_date, religion, address,
       phone, email, father_name, father_phone, mother_name, mother_phone, status || 'Aktif', entry_year]
    );

    // Enroll in class if provided
    if (class_id && academic_year_id) {
      const semester = await query('SELECT id FROM semesters WHERE academic_year_id = $1 AND is_active = TRUE LIMIT 1', [academic_year_id]);
      if (semester.rows.length > 0) {
        await query(
          `INSERT INTO student_classes (student_id, class_id, academic_year_id, semester_id) VALUES ($1,$2,$3,$4)
           ON CONFLICT DO NOTHING`,
          [result.rows[0].id, class_id, academic_year_id, semester.rows[0].id]
        );
      }
    }

    await deleteCache('students:*');
    await logActivity(req.user.id, 'CREATE', 'students', result.rows[0].id, 'student', null, { nis, full_name }, req);
    res.status(201).json({ success: true, message: 'Data siswa berhasil ditambahkan.', data: result.rows[0] });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function update(req, res) {
  try {
    const old = await query('SELECT * FROM students WHERE id = $1', [req.params.id]);
    if (old.rows.length === 0) return res.status(404).json({ success: false, message: 'Siswa tidak ditemukan.' });

    const fields = ['nis','nisn','full_name','gender','birth_place','birth_date','religion','address',
                    'phone','email','father_name','father_phone','mother_name','mother_phone',
                    'guardian_name','guardian_phone','status','entry_year'];
    const updates = [];
    const params = [];
    let idx = 1;
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f}=$${idx++}`); params.push(req.body[f]); }
    }
    if (updates.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada data yang diubah.' });
    params.push(req.params.id);

    const result = await query(`UPDATE students SET ${updates.join(',')} WHERE id=$${idx} RETURNING *`, params);
    await deleteCache('students:*');
    await logActivity(req.user.id, 'UPDATE', 'students', req.params.id, 'student', old.rows[0], result.rows[0], req);
    res.json({ success: true, message: 'Data siswa diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function updateStatus(req, res) {
  const { status } = req.body;
  const validStatuses = ['Aktif', 'Pindah', 'Lulus', 'Keluar', 'Meninggal'];
  if (!validStatuses.includes(status)) return res.status(400).json({ success: false, message: 'Status tidak valid.' });
  try {
    const result = await query('UPDATE students SET status=$1 WHERE id=$2 RETURNING id, nis, full_name, status', [status, req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Siswa tidak ditemukan.' });
    await deleteCache('students:*');
    await logActivity(req.user.id, 'UPDATE', 'students', req.params.id, 'student', null, { status }, req);
    res.json({ success: true, message: `Status siswa diubah menjadi ${status}.`, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function remove(req, res) {
  try {
    const result = await query('DELETE FROM students WHERE id = $1 RETURNING id, nis, full_name', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Siswa tidak ditemukan.' });
    await deleteCache('students:*');
    await logActivity(req.user.id, 'DELETE', 'students', req.params.id, 'student', result.rows[0], null, req);
    res.json({ success: true, message: 'Data siswa dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function exportStudents(req, res) {
  try {
    const { status, search } = req.query;
    let sql = `
      SELECT s.nis, s.nisn, s.full_name, s.gender, s.birth_place, s.birth_date,
             s.religion, s.address, s.phone, s.email,
             s.father_name, s.father_phone, s.mother_name, s.mother_phone,
             s.status, s.entry_year,
             c.class_name, ay.year_name as academic_year
      FROM students s
      LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
      LEFT JOIN classes c ON c.id = sc.class_id
      LEFT JOIN academic_years ay ON ay.id = sc.academic_year_id
      WHERE 1=1
    `;
    const params = [];
    if (status) { params.push(status); sql += ` AND s.status = $${params.length}`; }
    if (search) { params.push(`%${search}%`); sql += ` AND (s.full_name ILIKE $${params.length} OR s.nis ILIKE $${params.length})`; }
    sql += ' ORDER BY s.full_name';

    const result = await query(sql, params);

    // Build CSV
    const headers = ['NIS','NISN','Nama Lengkap','L/P','Tempat Lahir','Tanggal Lahir','Agama','Alamat','Telepon','Email','Nama Ayah','Telp Ayah','Nama Ibu','Telp Ibu','Status','Tahun Masuk','Kelas','Tahun Ajaran'];
    const rows = result.rows.map(r => [
      r.nis, r.nisn, r.full_name, r.gender, r.birth_place,
      r.birth_date ? new Date(r.birth_date).toLocaleDateString('id-ID') : '',
      r.religion, `"${(r.address||'').replace(/"/g,'""')}"`, r.phone, r.email,
      r.father_name, r.father_phone, r.mother_name, r.mother_phone,
      r.status, r.entry_year, r.class_name||'', r.academic_year||''
    ].join(','));

    const csv = [headers.join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=data_siswa_${new Date().toISOString().slice(0,10)}.csv`);
    res.send('\uFEFF' + csv); // BOM for Excel UTF-8 compatibility
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function importStudents(req, res) {
  if (!req.file) return res.status(400).json({ success: false, message: 'File CSV tidak ditemukan.' });
  try {
    const csv = req.file.buffer.toString('utf-8').replace(/^\uFEFF/, ''); // strip BOM
    const lines = csv.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) return res.status(400).json({ success: false, message: 'File CSV kosong atau tidak valid.' });

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z_]/g, ''));
    const col = name => headers.indexOf(name);

    // Get active academic year + semester
    const ay = await query('SELECT id FROM academic_years WHERE is_active = TRUE LIMIT 1');
    const ayId = ay.rows[0]?.id || null;
    const sem = ayId ? await query('SELECT id FROM semesters WHERE academic_year_id=$1 AND is_active=TRUE LIMIT 1', [ayId]) : { rows: [] };
    const semId = sem.rows[0]?.id || null;

    // Cache class name → id map
    const classRows = await query('SELECT id, class_name FROM classes WHERE is_active=TRUE');
    const classMap = {};
    classRows.rows.forEach(c => { classMap[c.class_name.toLowerCase()] = c.id; });

    let imported = 0, skipped = 0, enrolled = 0, errors = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const nis         = cols[col('nis')]          || cols[0] || '';
      const fullName    = cols[col('nama_lengkap')] || cols[col('full_name')] || cols[1] || '';
      const gender      = (cols[col('lp')] || cols[col('gender')] || cols[2] || 'L').trim().toUpperCase();
      const birthDate   = cols[col('tanggal_lahir')] || cols[col('birth_date')] || null;
      const birthPlace  = cols[col('tempat_lahir')]  || cols[col('birth_place')] || null;
      const religion    = cols[col('agama')]         || cols[col('religion')]    || 'Islam';
      const phone       = cols[col('telepon')]       || cols[col('phone')]       || null;
      const fatherName  = cols[col('nama_ayah')]     || cols[col('father_name')] || null;
      const motherName  = cols[col('nama_ibu')]      || cols[col('mother_name')] || null;
      const entryYear   = parseInt(cols[col('tahun_masuk')] || cols[col('entry_year')] || new Date().getFullYear());
      const className   = cols[col('kelas')]         || cols[col('class_name')] || '';
      const status      = cols[col('status')]        || 'Aktif';

      if (!nis || !fullName) { skipped++; continue; }

      try {
        const exists = await query('SELECT id FROM students WHERE nis = $1', [nis]);
        if (exists.rows.length > 0) { skipped++; continue; }

        const result = await query(
          `INSERT INTO students (nis, full_name, gender, birth_date, birth_place, religion, phone,
            father_name, mother_name, status, entry_year)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
          [nis, fullName, gender === 'L' ? 'L' : 'P', birthDate || null, birthPlace || null,
           religion, phone || null, fatherName || null, motherName || null,
           status, entryYear]
        );
        imported++;

        // Auto-enroll into class if class_name provided
        const classId = classMap[className.toLowerCase()];
        if (classId && ayId) {
          await query(
            `INSERT INTO student_classes (student_id, class_id, academic_year_id, semester_id)
             VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
            [result.rows[0].id, classId, ayId, semId]
          );
          enrolled++;
        }
      } catch (rowErr) {
        errors.push(`Baris ${i + 1} (${nis}): ${rowErr.message}`);
      }
    }

    await deleteCache('students:*');
    await logActivity(req.user.id, 'IMPORT', 'students', null, 'students', null, { imported, skipped, enrolled }, req);
    res.json({
      success: true,
      message: `Import selesai: ${imported} siswa berhasil, ${enrolled} terdaftar ke kelas, ${skipped} dilewati.`,
      data: { imported, skipped, enrolled, errors: errors.slice(0, 10) }
    });
  } catch (err) {
    logger.error(`importStudents: ${err.message}`);
    res.status(500).json({ success: false, message: 'Gagal memproses file CSV.' });
  }
}

module.exports = { getAll, getOne, getHistory, getStats, create, update, updateStatus, remove, exportStudents, importStudents };
