const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const c = require('../controllers/bkController');

router.use(authenticate);

// BK Cases
router.get('/cases',                authorize('admin','kepala_sekolah','guru_bk','wali_kelas'), c.getCases);
router.get('/cases/summary',        authorize('guru_bk', 'kepala_sekolah', 'wakil_kurikulum', 'admin'), c.getCaseSummary);
router.get('/cases/:id',            authorize('admin','kepala_sekolah','guru_bk','wali_kelas'), c.getCaseOne);
router.post('/cases',               authorize('guru_bk', 'admin'), c.createCase);
router.put('/cases/:id',            authorize('guru_bk', 'admin'), c.updateCase);
router.patch('/cases/:id/status',   authorize('guru_bk', 'admin'), c.updateCaseStatus);
router.delete('/cases/:id',         authorize('guru_bk', 'admin'), c.deleteCase);

// Counseling Notes
router.get('/cases/:id/notes',      c.getCounselingNotes);
router.post('/cases/:id/notes',     authorize('guru_bk', 'admin'), c.addCounselingNote);
router.put('/notes/:noteId',        authorize('guru_bk', 'admin'), c.updateCounselingNote);

// Violations
router.get('/violations',           c.getViolations);
router.post('/violations',          authorize('guru_bk', 'admin'), c.createViolation);

// Achievements
router.get('/achievements',         c.getAchievements);
router.post('/achievements',        authorize('guru_bk', 'guru', 'admin'), c.createAchievement);

module.exports = router;
