const {
employeeListBySupervisorService,
employeeTransferService
} = require("./employee-transfer.service");
const { auditLog } = require("../../utils/audit-log");
const { logApiSuccess, logApiError } = require("../../utils/log");

function requestMeta(req) {
  return {
    ip: req.ip,
    method: req.method,
    path: req.originalUrl,
  };
}

const employeeListBySupervisor = async (req, res, next) => {
  try {
    const supervisorId = Number(req.query.supervisorId);

    if (!supervisorId || !Number.isInteger(supervisorId)) {
      return res.status(400).json({
        success: false,
        message: "Valid supervisor ID is required",
        data: [],
      });
    }

    const employees = await employeeListBySupervisorService(supervisorId);

    return res.ok(employees);
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Employee list by supervisor error"
    );

    next(error);
  }
};

const employeeTransfer = async (req, res, next) => {
  try {
    const body = req.body || {};

    const userId = body.userId;
    const ulbId = Number(body.ulbId);
    const fromSupId = Number(body.fromSupId);
    const toSupId = Number(body.toSupId);

    // Validate required fields
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

    if (
      !Number.isInteger(ulbId) ||
      ulbId <= 0 ||
      !Number.isInteger(fromSupId) ||
      fromSupId <= 0 ||
      !Number.isInteger(toSupId) ||
      toSupId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid ULB ID and supervisor IDs are required",
      });
    }

    if (fromSupId === toSupId) {
      return res.status(400).json({
        success: false,
        message: "From Supervisor and To Supervisor cannot be the same",
      });
    }

    // Accept either an array or comma-separated employee IDs
    const employeeIds = Array.isArray(body.empList)
      ? body.empList.map(String)
      : String(body.empList || "").split(",");

    const cleanedEmployeeIds = [
      ...new Set(employeeIds.map((id) => id.trim())),
    ];

    if (
      cleanedEmployeeIds.length === 0 ||
      cleanedEmployeeIds.some((id) => !/^\d+$/.test(id) || Number(id) <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid employee IDs are required",
      });
    }

    const payload = {
      userId,
      ulbId,
      fromSupId,
      toSupId,
      empList: cleanedEmployeeIds.join(","),
      ipAddress: body.ipAddress || "127.0.0.1",
      source: body.source || "WEB",
    };

    const result = await employeeTransferService(payload);

    if (String(result.errorCode) === "9999") {
      return res.ok(result);
    }

    return res.status(400).json({
      success: false,
      message: result.errorMessage || "Employee transfer failed",
      data: result,
    });
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Employee transfer error"
    );

    next(error);
  }
};

module.exports = {
employeeListBySupervisor,
employeeTransfer
};
