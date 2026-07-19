const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const userController = require('../controllers/userController');

router.get('/',         authenticate, authorize('admin', 'kepala_sekolah'), userController.getAll);
router.get('/logs',     authenticate, authorize('admin', 'kepala_sekolah'), userController.getActivityLogs);
router.get('/:id',      authenticate, authorize('admin'), userController.getOne);
router.post('/',        authenticate, authorize('admin'), userController.create);
router.put('/:id',      authenticate, authorize('admin'), userController.update);
router.patch('/:id/toggle-active', authenticate, authorize('admin'), userController.toggleActive);
router.post('/:id/reset-password', authenticate, authorize('admin'), userController.resetPassword);
router.delete('/:id',   authenticate, authorize('admin'), userController.remove);

module.exports = router;
