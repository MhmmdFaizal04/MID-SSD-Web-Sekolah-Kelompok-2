const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const multer = require('multer');
const c = require('../controllers/studentController');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// All routes require auth
router.use(authenticate);

router.get('/',                authorize('admin','kepala_sekolah','wakil_kurikulum','guru','guru_bk','wali_kelas'), c.getAll);
router.get('/export',          authorize('admin', 'kepala_sekolah', 'wakil_kurikulum'), c.exportStudents);
router.get('/stats',           authorize('admin','kepala_sekolah','wakil_kurikulum','wali_kelas'), c.getStats);
router.get('/:id',             authorize('admin','kepala_sekolah','wakil_kurikulum','guru','guru_bk','wali_kelas','siswa'), c.getOne);
router.get('/:id/history',     authorize('admin','kepala_sekolah','guru_bk','wali_kelas'), c.getHistory);
router.post('/',               authorize('admin', 'wakil_kurikulum'), c.create);
router.post('/import',         authorize('admin', 'wakil_kurikulum'), upload.single('file'), c.importStudents);
router.put('/:id',             authorize('admin', 'wakil_kurikulum'), c.update);
router.patch('/:id/status',    authorize('admin', 'wakil_kurikulum'), c.updateStatus);
router.delete('/:id',          authorize('admin'), c.remove);

module.exports = router;
