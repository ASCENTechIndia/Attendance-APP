const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  return res.ok(null, 'ok');
});

router.get('/ready', (req, res) => {
  return res.ok(null, 'ready');
});

router.use('/attendance',require('../modules/attendance/attendance.routes'));
router.use('/bulk-attendance',require('../modules/bulk-attendance/bulk-attendance.routes'));


module.exports = router;
