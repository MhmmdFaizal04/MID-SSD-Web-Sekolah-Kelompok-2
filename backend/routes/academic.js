const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const c = require('../controllers/academicController');

router.use(authenticate);

// Classes
router.get('/classes',              c.getClasses);
router.get('/classes/:id/students', c.getClassStudents);
router.post('/classes',             authorize('admin', 'wakil_kurikulum'), c.createClass);
router.put('/classes/:id',          authorize('admin', 'wakil_kurikulum'), c.updateClass);

// Schedules
router.get('/schedules',            c.getSchedules);
router.post('/schedules',           authorize('admin', 'wakil_kurikulum'), c.createSchedule);
router.put('/schedules/:id',        authorize('admin', 'wakil_kurikulum'), c.updateSchedule);
router.delete('/schedules/:id',     authorize('admin', 'wakil_kurikulum'), c.deleteSchedule);

// Subjects
router.get('/subjects',             c.getSubjects);

// Academic Years
router.get('/academic-years',           c.getAcademicYears);
router.post('/academic-years',          authorize('admin'), c.createAcademicYear);
router.put('/academic-years/:id',       authorize('admin'), c.updateAcademicYear);
router.put('/semesters/:id',            authorize('admin'), c.updateSemester);

// Grades
router.get('/grades',               c.getGrades);
router.get('/grades/report',        c.getGradeReport);
router.post('/grades',              authorize('guru', 'wali_kelas', 'admin'), c.createGrade);
router.put('/grades/:id',           authorize('guru', 'admin'), c.updateGrade);
router.delete('/grades/:id',        authorize('guru', 'admin'), c.deleteGrade);

// Attendance
router.get('/attendance',           c.getAttendance);
router.post('/attendance/bulk',     authorize('guru', 'admin'), c.bulkAttendance);

module.exports = router;
