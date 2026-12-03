const {
bulkAttendanceSIListServiceWeb,
bulkAttendanceSUPListServiceWeb,
bulkAttendanceEMPListServiceWeb,
bulkAttendanceConfigSIInsService,
bulkAttendanceConfigSUPInsService,
bulkAttendanceConfigEMPInsService,
bulkAttendanceSIListServiceDropdown,
bulkAttendanceSUPListServiceDropdown
} = require("./bulk-attendance.service");
const { auditLog } = require("../../utils/audit-log");
const { logApiSuccess, logApiError } = require("../../utils/log");

function requestMeta(req) {
  return {
    ip: req.ip,
    method: req.method,
    path: req.originalUrl,
  };
}

async function bulkAttendanceSIListWeb(req, res, next) {
  try {
    const rows = await bulkAttendanceSIListServiceWeb();

    return res.ok(rows);
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Bulk attendance SI list error"
    );

    return next(error);
  }
}

async function bulkAttendanceSIListDropdown(req, res, next) {
  try {
    const rows = await bulkAttendanceSIListServiceDropdown();

    return res.ok(rows);
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Bulk attendance SI list error"
    );

    return next(error);
  }
}

async function bulkAttendanceSUPListWeb(req, res, next) {
  try {
    const rows = await bulkAttendanceSUPListServiceWeb();

    return res.ok(rows);
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Bulk attendance SUP list error"
    );

    return next(error);
  }
}

async function bulkAttendanceSUPListDropdown(req, res, next) {
  try {
    const rows = await bulkAttendanceSUPListServiceDropdown();

    return res.ok(rows);
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Bulk attendance SUP list error"
    );

    return next(error);
  }
}

async function bulkAttendanceEMPListWeb(req, res, next) {
  try {
    const rows = await bulkAttendanceEMPListServiceWeb();

    return res.ok(rows);
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Bulk attendance EMP list error"
    );

    return next(error);
  }
}

async function bulkAttendanceConfigSIIns(req, res, next) {
  try {
    const body = req.body || {};

   const payload = {
  loginUserId: body.loginUserId || 'ADMIN' ,
  mappingUserId: body.mappingUserId,
  uniqueId: body.uniqueId == null ? null : Number(body.uniqueId),
  ulbId: Number(body.ulbId),
  name: body.name,
  mobileNo: Number(body.mobileNo),
  prabhag: Number(body.prabhag),
  mode: Number(body.mode),
  flag: body.flag || "A",
  ipAddress: body.ipAddress || '192.168.1.174',
  source: body.source || "WEB",
};

    const out = await bulkAttendanceConfigSIInsService(payload);
    const isSuccess = String(out.errorCode) === "9999";

    if (isSuccess) {
      logApiSuccess(
        req,
        200,
        {},
        "Bulk attendance SI configuration succeeded"
      );
    } else {
      logApiError(
        req,
        400,
        out.message,
        "Bulk attendance SI configuration failed"
      );
    }

    auditLog({
      action: "BULK_ATTENDANCE_CONFIG_SI",
      actor: req.user?.userId || payload.userId || "system",
      module: "bulkAttendance",
      status: isSuccess ? "SUCCESS" : "FAILED",
      details: {
        outErrorCode: out.errorCode,
        outErrorMsg: out.message,
      },
      requestMeta: requestMeta(req),
    });

    return res.ok(out);
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Bulk attendance SI configuration error"
    );

    return next(error);
  }
}


async function bulkAttendanceConfigSUPIns(req, res, next) {
  try {
    const body = req.body || {};

   const payload = {
          loginUserId: body.loginUserId || 'ADMIN',
          mappingUserId: body.mappingUserId,
          uniqueId: body.uniqueId == null ? null : Number(body.uniqueId),
          siId: Number(body.siId),
          ulbId: Number(body.ulbId),
          name: body.name,
          mobileNo: Number(body.mobileNo),
          prabhag: Number(body.prabhag),
          mode: Number(body.mode),
          flag: body.flag,
          ipAddress: body.ipAddress  || '192.168.1.174',
          source: body.source || 'WEB',
        };

    const out = await bulkAttendanceConfigSUPInsService(payload);
    const isSuccess = String(out.errorCode) === "9999";

    if (isSuccess) {
      logApiSuccess(
        req,
        200,
        {},
        "Bulk attendance SUP configuration succeeded"
      );
    } else {
      logApiError(
        req,
        400,
        out.message,
        "Bulk attendance SUP configuration failed"
      );
    }

    auditLog({
      action: "BULK_ATTENDANCE_CONFIG_SUP",
      actor: req.user?.userId || payload.userId || "system",
      module: "bulkAttendance",
      status: isSuccess ? "SUCCESS" : "FAILED",
      details: {
        outErrorCode: out.errorCode,
        outErrorMsg: out.message,
      },
      requestMeta: requestMeta(req),
    });

    return res.ok(out);
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Bulk attendance SUP configuration error"
    );

    return next(error);
  }
}


async function bulkAttendanceConfigEMPIns(req, res, next) {
  try {
    const body = req.body || {};

    const payload = {
          loginUserId: body.loginUserId || 'ADMIN',
          mappingUserId: null,
          uniqueId: body.uniqueId == null ? null : Number(body.uniqueId),
          supId: Number(body.supId),
          ulbId: Number(body.ulbId),
          name: body.name,
          mobileNo: null,
          area: body.area,
          prabhag: null,
          mode: Number(body.mode),
          flag: body.flag || "A",
          ipAddress: body.ipAddress || '192.168.1.174',
          source: body.source || 'WEB',
        };

    const out = await bulkAttendanceConfigEMPInsService(payload);
    const isSuccess = String(out.errorCode) === "9999";

    if (isSuccess) {
      logApiSuccess(
        req,
        200,
        {},
        "Bulk attendance EMP configuration succeeded"
      );
    } else {
      logApiError(
        req,
        400,
        out.message,
        "Bulk attendance EMP configuration failed"
      );
    }

    auditLog({
      action: "BULK_ATTENDANCE_CONFIG_EMP",
      actor: req.user?.userId || payload.userId || "system",
      module: "bulkAttendance",
      status: isSuccess ? "SUCCESS" : "FAILED",
      details: {
        outErrorCode: out.errorCode,
        outErrorMsg: out.message,
      },
      requestMeta: requestMeta(req),
    });

    return res.ok(out);
  } catch (error) {
    logApiError(
      req,
      500,
      error.message,
      "Bulk attendance EMP configuration error"
    );

    return next(error);
  }
}

const prabhagListDropdown = async (req, res, next) => {
  try {
    const prabhagList = Array.from({ length: 19 }, (_, index) => ({
      id: index + 1,
      name: `Prabhag ${index + 1}`,
    }));

    return res.ok(prabhagList);
  } catch (error) {
    logApiError(req, 500, error.message, "Prabhag dropdown error");
    return next(error);
  }
};

module.exports = {
  bulkAttendanceSIListWeb,
  bulkAttendanceSUPListWeb,
  bulkAttendanceEMPListWeb,
  bulkAttendanceConfigSIIns,
  bulkAttendanceConfigSUPIns,
  bulkAttendanceConfigEMPIns,
  bulkAttendanceSIListDropdown,
  bulkAttendanceSUPListDropdown,
  prabhagListDropdown
};
