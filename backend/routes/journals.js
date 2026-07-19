const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const c = require('../controllers/journalController');

router.use(authenticate);

router.get('/',              c.getAll);
router.get('/summary',       c.getSummary);
router.get('/:id',           c.getOne);
router.post('/',             authorize('guru', 'wali_kelas', 'wakil_kurikulum', 'admin'), c.create);
router.put('/:id',           authorize('guru', 'wali_kelas', 'wakil_kurikulum', 'admin'), c.update);
router.patch('/:id/verify',  authorize('wakil_kurikulum', 'kepala_sekolah', 'admin'), c.verify);
router.delete('/:id',        authorize('guru', 'admin'), c.remove);

module.exports = router;
