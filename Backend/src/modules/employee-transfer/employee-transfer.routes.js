const express = require("express");
const {
employeeListBySupervisor,
employeeTransfer
} = require("./employee-transfer.controller");
const router = express.Router();

router.get(
  "/EmployeeListBySupervisor-web",
  employeeListBySupervisor
);

router.post(
  "/transferEmployees",
  employeeTransfer
);

module.exports = router;
