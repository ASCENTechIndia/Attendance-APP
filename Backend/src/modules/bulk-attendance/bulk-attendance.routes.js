const express = require("express");
const {
  bulkAttendanceSIListWeb,
  bulkAttendanceSUPListWeb,
  bulkAttendanceEMPListWeb,
  bulkAttendanceConfigSIIns,
  bulkAttendanceConfigSUPIns,
  bulkAttendanceConfigEMPIns,
  bulkAttendanceSIListDropdown,
  bulkAttendanceSUPListDropdown,
  prabhagListDropdown
} = require("./bulk-attendance.controller");
const router = express.Router();

// api  for list
router.get("/bulkAttendanceSIList-web", bulkAttendanceSIListWeb);
router.get("/bulkAttendanceSUPList-web", bulkAttendanceSUPListWeb);
router.get("/bulkAttendanceEMPList-web", bulkAttendanceEMPListWeb);

// api for add and edit
router.post("/bulkAttendanceConfigSIIns", bulkAttendanceConfigSIIns);
router.post("/bulkAttendanceConfigSUPIns", bulkAttendanceConfigSUPIns);
router.post("/bulkAttendanceConfigEMPIns", bulkAttendanceConfigEMPIns);


// api for dropdown
router.get("/bulkAttendanceSIList-dropdown", bulkAttendanceSIListDropdown);
router.get("/bulkAttendanceSUPList-dropdown", bulkAttendanceSUPListDropdown);
router.get("/prabhagList-dropdown", prabhagListDropdown);
module.exports = router;
