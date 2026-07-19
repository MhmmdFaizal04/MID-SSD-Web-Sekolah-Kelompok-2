/**
 * Role-Based Access Control (RBAC) Middleware
 * Usage: authorize('admin', 'kepala_sekolah')
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Tidak terautentikasi.' });
    }
    if (!allowedRoles.includes(req.user.role_name)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Role "${req.user.role_display}" tidak memiliki izin untuk aksi ini.`,
      });
    }
    next();
  };
}

/**
 * Allow only the owner of a resource or authorized roles.
 * ownerField: field name in req.params or req.body that holds owner's user_id
 */
function authorizeOwnerOrRoles(ownerField, ...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Tidak terautentikasi.' });
    }
    const isOwner = req.params[ownerField] === req.user.id ||
                    req.body[ownerField] === req.user.id;
    const hasRole = allowedRoles.includes(req.user.role_name);
    if (!isOwner && !hasRole) {
      return res.status(403).json({ success: false, message: 'Akses ditolak.' });
    }
    next();
  };
}

module.exports = { authorize, authorizeOwnerOrRoles };
