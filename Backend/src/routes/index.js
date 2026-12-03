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
router.use('/employee-shift-mapping',require('../modules/employee-shifting/employee-shifting.routes'));
router.use('/employee-transfer',require('../modules/employee-transfer/employee-transfer.routes'));


module.exports = router;
