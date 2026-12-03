const oracledb = require("oracledb");
const { executeQuery } = require("../../db/queryExecutor");
const { executeProcedure } = require("../../db/procedureExecutor");

async function bulkAttendanceSIListRepoWeb() {
  const sql = `
    SELECT *
    FROM VW_BULKATTEND_SI_LIST
  `;

  const result = await executeQuery(sql, {});

  const rows = result.rows || [];

  return rows;
}

async function bulkAttendanceSIListRepoDropdown() {
  const sql = `SELECT num_ctptsanitinspctor_iid , var_ctptsanitinspctor_name FROM VW_BULKATTEND_SI_LIST WHERE var_ctptsanitinspctor_flag = 'Y'`;

  const result = await executeQuery(sql, {});

  const rows = result.rows || [];

  return rows;
}

async function bulkAttendanceSUPListRepoWeb() {
  const sql = `
    SELECT *
    FROM VW_BULKATTEND_SUP_LIST
  `;

  const result = await executeQuery(sql, {});

  const rows = result.rows || [];

  return rows;
}

async function bulkAttendanceSUPListRepoDropdown() {
  const sql = `SELECT num_ctptsupervisor_id , var_ctptsupervisor_name FROM VW_BULKATTEND_SUP_LIST WHERE var_ctptsupervisor_flag = 'A'`;

  const result = await executeQuery(sql, {});

  const rows = result.rows || [];

  return rows;
}

async function bulkAttendanceEMPListRepoWeb() {
  const sql = `
    SELECT *
    FROM VW_BULKATTEND_EMP_LIST
  `;

  const result = await executeQuery(sql, {});

  const rows = result.rows || [];

  return rows;
}

async function bulkAttendanceConfigSIInsRepo(payload) {
  const statement = `
    BEGIN
      AORTS_BULKATTEND_CONFIG_SI_INS
      (
        :IN_LOGINUSERID,
        :IN_MAPPING_USERID,
        :IN_UNIQUEID,
        :IN_ULBID,
        :IN_NAME,
        :IN_MOBILENO,
        :IN_PRABHAG,
        :IN_MODE,
        :IN_FLAG,
        :IN_IPADDRESS,
        :IN_SOURCE,
        :OUT_ERRCODE,
        :OUT_ERRMSG
      );
    END;
  `;

  const binds = {
    IN_LOGINUSERID: payload.loginUserId,
    IN_MAPPING_USERID: payload.mappingUserId,
    IN_UNIQUEID: payload.uniqueId,
    IN_ULBID: payload.ulbId,
    IN_NAME: payload.name,
    IN_MOBILENO: payload.mobileNo,
    IN_PRABHAG: payload.prabhag,
    IN_MODE: payload.mode,
    IN_FLAG: payload.flag || "A",
    IN_IPADDRESS: payload.ipAddress,
    IN_SOURCE: payload.source,

    OUT_ERRCODE: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    OUT_ERRMSG: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 1000,
    },
  };

  const result = await executeProcedure({
    statement,
    binds,
    useTx: false,
  });

  const out = result.outBinds || {};

  return {
    errorCode: out.OUT_ERRCODE,
    message: out.OUT_ERRMSG,
  };
}

async function bulkAttendanceConfigSUPInsRepo(payload) {
  const statement = `
    BEGIN
      AORTS_BULKATTEND_CONFIG_SUP_INS
      (
        :IN_LOGINUSERID,
        :IN_MAPPING_USERID,
        :IN_UNIQUEID,
        :IN_SI_ID,
        :IN_ULBID,
        :IN_NAME,
        :IN_MOBILENO,
        :IN_PRABHAG,
        :IN_MODE,
        :IN_FLAG,
        :IN_IPADDRESS,
        :IN_SOURCE,
        :OUT_ERRCODE,
        :OUT_ERRMSG
      );
    END;
  `;

  const binds = {
    IN_LOGINUSERID: payload.loginUserId,
    IN_MAPPING_USERID: payload.mappingUserId,
    IN_UNIQUEID: payload.uniqueId,
    IN_SI_ID: payload.siId,
    IN_ULBID: payload.ulbId,
    IN_NAME: payload.name,
    IN_MOBILENO: payload.mobileNo,
    IN_PRABHAG: payload.prabhag,
    IN_MODE: payload.mode,
    IN_FLAG: payload.flag,
    IN_IPADDRESS: payload.ipAddress,
    IN_SOURCE: payload.source,

    OUT_ERRCODE: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    OUT_ERRMSG: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 1000,
    },
  };

  const result = await executeProcedure({
    statement,
    binds,
    useTx: false,
  });

  const out = result.outBinds || {};

  return {
    errorCode: out.OUT_ERRCODE,
    message: out.OUT_ERRMSG,
  };
}

async function bulkAttendanceConfigEMPInsRepo(payload) {
  const statement = `
    BEGIN
      AORTS_BULKATTEND_CONFIG_EMP_INS
      (
        :IN_LOGINUSERID,
        :IN_MAPPING_USERID,
        :IN_UNIQUEID,
        :IN_SUP_ID,
        :IN_ULBID,
        :IN_NAME,
        :IN_MOBILENO,
        :IN_AREA,
        :IN_PRABHAG,
        :IN_MODE,
        :IN_FLAG,
        :IN_IPADDRESS,
        :IN_SOURCE,
        :OUT_ERRCODE,
        :OUT_ERRMSG
      );
    END;
  `;

  const binds = {
    IN_LOGINUSERID: payload.loginUserId,
    IN_MAPPING_USERID: payload.mappingUserId,
    IN_UNIQUEID: payload.uniqueId == null ? null : Number(payload.uniqueId),
    IN_SUP_ID: payload.supId,
    IN_ULBID: payload.ulbId,
    IN_NAME: payload.name,
    IN_MOBILENO: payload.mobileNo,
    IN_AREA: payload.area,
    IN_PRABHAG: payload.prabhag,
    IN_MODE: payload.mode,
    IN_FLAG: payload.flag || "A",
    IN_IPADDRESS: payload.ipAddress,
    IN_SOURCE: payload.source,

    OUT_ERRCODE: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    OUT_ERRMSG: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 1000,
    },
  };

  const result = await executeProcedure({
    statement,
    binds,
    useTx: false,
  });

  const out = result.outBinds || {};

  return {
    errorCode: out.OUT_ERRCODE,
    message: out.OUT_ERRMSG,
  };
}

module.exports = {
 bulkAttendanceSIListRepoWeb,
bulkAttendanceSUPListRepoWeb,
bulkAttendanceEMPListRepoWeb,
bulkAttendanceConfigSIInsRepo,
bulkAttendanceConfigSUPInsRepo,
bulkAttendanceConfigEMPInsRepo,
bulkAttendanceSIListRepoDropdown,
bulkAttendanceSUPListRepoDropdown
};
