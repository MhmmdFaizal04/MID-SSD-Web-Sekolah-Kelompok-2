const bcrypt = require('bcryptjs');
const { query, getClient } = require('../config/database');
const { logActivity } = require('../middleware/logger');
const { deleteCache } = require('../config/redis');
const logger = require('../config/logger');

async function getAll(req, res) {
  const { page = 1, limit = 20, search = '', role_id } = req.query;
  const offset = (page - 1) * limit;
  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;
    if (search) {
      conditions.push(`(u.full_name ILIKE $${idx} OR u.username ILIKE $${idx} OR u.email ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx++;
    }
    if (role_id) { conditions.push(`u.role_id = $${idx++}`); params.push(role_id); }

    const where = conditions.join(' AND ');
    const countResult = await query(`SELECT COUNT(*) FROM users u WHERE ${where}`, params);
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT u.id, u.username, u.email, u.full_name, u.phone, u.is_active, u.last_login, u.created_at,
              r.name AS role_name, r.display_name AS role_display
       FROM users u LEFT JOIN roles r ON r.id = u.role_id
       WHERE ${where}
       ORDER BY u.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    );

    res.json({ success: true, data: result.rows, meta: { total, page: +page, limit: +limit, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getOne(req, res) {
  try {
    const result = await query(
      `SELECT u.id, u.username, u.email, u.full_name, u.phone, u.avatar_url, u.is_active, u.last_login, u.created_at,
              r.id AS role_id, r.name AS role_name, r.display_name AS role_display
       FROM users u LEFT JOIN roles r ON r.id = u.role_id WHERE u.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function create(req, res) {
  const { username, email, password, full_name, phone, role_id, role_name, nip, gender, major } = req.body;
  if (!username || !password || !full_name || (!role_id && !role_name)) {
    return res.status(400).json({ success: false, message: 'Semua field wajib diisi.' });
  }

  // NIP wajib untuk role guru/wali_kelas/guru_bk
  const teacherRoles = ['guru', 'wali_kelas', 'guru_bk'];
  const isTeacherRole = teacherRoles.includes(role_name) || teacherRoles.some(r => String(role_id) === r);
  if (isTeacherRole && !nip) {
    return res.status(400).json({ success: false, message: 'NIP wajib diisi untuk role guru.' });
  }

  try {
    // Resolve role_id from role_name if needed
    let resolvedRoleId = role_id;
    let resolvedRoleName = role_name;
    if (!resolvedRoleId && role_name) {
      const roleResult = await query('SELECT id FROM roles WHERE name = $1', [role_name]);
      if (roleResult.rows.length === 0) return res.status(400).json({ success: false, message: `Role '${role_name}' tidak ditemukan.` });
      resolvedRoleId = roleResult.rows[0].id;
    }
    if (!resolvedRoleName && resolvedRoleId) {
      const roleResult = await query('SELECT name FROM roles WHERE id = $1', [resolvedRoleId]);
      resolvedRoleName = roleResult.rows[0]?.name;
    }

    // Check duplicate username / email
    if (email) {
      const exists = await query('SELECT id FROM users WHERE username = $1 OR email = $2', [username, email]);
      if (exists.rows.length > 0) return res.status(409).json({ success: false, message: 'Username atau email sudah digunakan.' });
    } else {
      const exists = await query('SELECT id FROM users WHERE username = $1', [username]);
      if (exists.rows.length > 0) return res.status(409).json({ success: false, message: 'Username sudah digunakan.' });
    }

    // Check duplicate NIP
    if (isTeacherRole && nip) {
      const nipExists = await query('SELECT id FROM teachers WHERE nip = $1', [nip]);
      if (nipExists.rows.length > 0) return res.status(409).json({ success: false, message: 'NIP sudah digunakan.' });
    }

    // Use transaction so user + teacher are created atomically
    const client = await getClient();
    let newUser;
    try {
      await client.query('BEGIN');

      const hashed = await bcrypt.hash(password, 10);
      const result = await client.query(
        `INSERT INTO users (username, email, password, full_name, phone, role_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, username, email, full_name, role_id`,
        [username, email || null, hashed, full_name, phone || null, resolvedRoleId]
      );
      newUser = result.rows[0];

      // Auto-create teachers record for guru roles
      if (isTeacherRole && nip) {
        await client.query(
          `INSERT INTO teachers (user_id, nip, full_name, phone, email, gender, major)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [newUser.id, nip, full_name, phone || null, email || null, gender || null, major || null]
        );
      }

      // Auto-link siswa
      if (resolvedRoleName === 'siswa' && req.body.nis) {
        await client.query('UPDATE students SET user_id=$1 WHERE nis=$2', [newUser.id, req.body.nis]);
      }
      // Auto-link orang_tua
      if (resolvedRoleName === 'orang_tua' && req.body.student_nis) {
        await client.query('UPDATE students SET parent_user_id=$1 WHERE nis=$2', [newUser.id, req.body.student_nis]);
      }

      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }

    // Invalidate relevant caches
    await deleteCache('teachers:all');
    await deleteCache('classes:*');

    await logActivity(req.user.id, 'CREATE', 'users', newUser.id, 'user', null, { username, email, full_name, role_name: resolvedRoleName }, req);
    res.status(201).json({ success: true, message: 'Pengguna berhasil dibuat.', data: newUser });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function update(req, res) {
  const { full_name, phone, email, role_id, is_active } = req.body;
  try {
    const old = await query('SELECT * FROM users WHERE id = $1', [req.params.id]);
    if (old.rows.length === 0) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });

    const result = await query(
      `UPDATE users SET full_name=COALESCE($1,full_name), phone=COALESCE($2,phone),
       email=COALESCE($3,email), role_id=COALESCE($4,role_id),
       is_active=COALESCE($5,is_active) WHERE id=$6 RETURNING id, username, email, full_name, is_active`,
      [full_name, phone, email, role_id, is_active, req.params.id]
    );
    await logActivity(req.user.id, 'UPDATE', 'users', req.params.id, 'user', old.rows[0], result.rows[0], req);
    res.json({ success: true, message: 'Data pengguna diperbarui.', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function toggleActive(req, res) {
  try {
    const result = await query(
      `UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING id, username, is_active`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    const status = result.rows[0].is_active ? 'diaktifkan' : 'dinonaktifkan';
    await logActivity(req.user.id, 'UPDATE', 'users', req.params.id, 'user', null, { is_active: result.rows[0].is_active }, req);
    res.json({ success: true, message: `Pengguna berhasil ${status}.`, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function resetPassword(req, res) {
  const { newPassword = 'Password123!' } = req.body;
  try {
    const hashed = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password = $1 WHERE id = $2', [hashed, req.params.id]);
    await logActivity(req.user.id, 'RESET_PASSWORD', 'users', req.params.id, 'user', null, null, req);
    res.json({ success: true, message: 'Password berhasil direset.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function remove(req, res) {
  try {
    // Prevent deleting yourself
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Tidak dapat menghapus akun Anda sendiri.' });
    }
    const result = await query('DELETE FROM users WHERE id = $1 RETURNING id, username', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    await logActivity(req.user.id, 'DELETE', 'users', req.params.id, 'user', result.rows[0], null, req);
    res.json({ success: true, message: 'Pengguna berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getActivityLogs(req, res) {
  const { page = 1, limit = 50, user_id, module, action, startDate, endDate } = req.query;
  const offset = (page - 1) * limit;
  try {
    let conditions = ['1=1'];
    let params = [];
    let idx = 1;
    if (user_id)   { conditions.push(`al.user_id = $${idx++}`); params.push(user_id); }
    if (module)    { conditions.push(`al.module = $${idx++}`); params.push(module); }
    if (action)    { conditions.push(`al.action = $${idx++}`); params.push(action); }
    if (startDate) { conditions.push(`al.created_at >= $${idx++}`); params.push(startDate); }
    if (endDate)   { conditions.push(`al.created_at <= $${idx++}`); params.push(endDate + ' 23:59:59'); }
    const where = conditions.join(' AND ');

    const countResult = await query(`SELECT COUNT(*) FROM activity_logs al WHERE ${where}`, params);
    const result = await query(
      `SELECT al.*, u.username, u.full_name
       FROM activity_logs al LEFT JOIN users u ON u.id = al.user_id
       WHERE ${where} ORDER BY al.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    );
    res.json({
      success: true, data: result.rows,
      meta: { total: parseInt(countResult.rows[0].count), page: +page, limit: +limit }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

module.exports = { getAll, getOne, create, update, toggleActive, resetPassword, remove, getActivityLogs };
