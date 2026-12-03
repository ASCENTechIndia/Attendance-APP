const express = require("express");
const {
 employeeShiftMappingEmployeeListWeb,
 employeeShiftMappingShiftMasterListDropdown,
 employeeShiftMappingEmployeeSearchDropdown,
 employeeShiftMappingSave
} = require("./employee-shifting.controller");
const router = express.Router();

router.get(
  "/EmployeeList-web",
  employeeShiftMappingEmployeeListWeb
);

router.get(
  "/ShiftMasterList-dropdown",
  employeeShiftMappingShiftMasterListDropdown
);

router.get(
  "/EmployeeSearch-dropdown",
  employeeShiftMappingEmployeeSearchDropdown
);

router.post(
  "/SaveEmployeeShiftMapping",
  employeeShiftMappingSave
);

module.exports = router;
