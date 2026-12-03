const {
employeeShiftMappingEmployeeListService,
employeeShiftMappingShiftMasterListService,
employeeShiftMappingEmployeeSearchService,
employeeShiftMappingSaveService
} = require("./employee-shifting.service");
const { auditLog } = require("../../utils/audit-log");
const { logApiSuccess, logApiError } = require("../../utils/log");

function requestMeta(req) {
  return {
    ip: req.ip,
    method: req.method,
    path: req.originalUrl,
  };
}

// 1. Assigned Shift Employee List
const employeeShiftMappingEmployeeListWeb = async (req, res, next) => {
  try {
    const rows = await employeeShiftMappingEmployeeListService();
    return res.ok(rows);
  } catch (error) {
    logApiError(req, 500, error.message, "Assigned shift employee list error");
    return next(error);
  }
};

// 2. Shift Master Dropdown
const employeeShiftMappingShiftMasterListDropdown = async (req, res, next) => {
  try {
    const rows = await employeeShiftMappingShiftMasterListService();
    return res.ok(rows);
  } catch (error) {
    logApiError(req, 500, error.message, "Shift master dropdown error");
    return next(error);
  }
};

// 3. Employee Search Dropdown
const employeeShiftMappingEmployeeSearchDropdown = async (req, res, next) => {
  try {
    const query = req.query || {};

    const payload = {
      ulbId: Number(query.ulbId),
      search: String(query.search || "").trim(),
    };

    if (!payload.ulbId || !payload.search) {
      return res.status(400).json({
        success: false,
        message: "ulbId and search are required",
      });
    }

    const rows = await employeeShiftMappingEmployeeSearchService(payload);
    return res.ok(rows);
  } catch (error) {
    logApiError(req, 500, error.message, "Employee search dropdown error");
    return next(error);
  }
};

const employeeShiftMappingSave = async (req, res, next) => {
  try {
    const body = req.body || {};

    const payload = {
      loginUserId: body.loginUserId,
      mappingUserId: body.mappingUserId,
      ulbId: Number(body.ulbId),
      empShiftId: Number(body.empShiftId || 0),
      shiftMasId: Number(body.shiftMasId),
      mode: body.mode,
      ipAddress: body.ipAddress || req.ip,
      source: body.source,
    };

    if (
      !payload.loginUserId ||
      !payload.mappingUserId ||
      !payload.ulbId ||
      !payload.shiftMasId ||
      !payload.mode ||
      !payload.source
    ) {
      return res.status(400).json({
        success: false,
        message: "Required fields are missing",
      });
    }

    const result =
      await employeeShiftMappingSaveService(payload);

    if (String(result.errorCode) === "9999") {
      return res.ok({
        success: true,
        message: result.message,
        data: result,
      });
    }

    return res.status(400).json({
      success: false,
      message: result.message || "Unable to save employee shift mapping",
      data: result,
    });
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Employee shift mapping save error"
    );

    next(error);
  }
};

module.exports = {
  employeeShiftMappingEmployeeListWeb,
 employeeShiftMappingShiftMasterListDropdown,
 employeeShiftMappingEmployeeSearchDropdown,
 employeeShiftMappingSave
};
