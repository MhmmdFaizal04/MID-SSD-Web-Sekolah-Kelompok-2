const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const c = require('../controllers/dashboardController');

router.use(authenticate);
router.get('/', c.getDashboard);

module.exports = router;
