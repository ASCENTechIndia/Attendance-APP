const oracledb = require("oracledb");
const { executeQuery } = require("../../db/queryExecutor");
const { executeProcedure } = require("../../db/procedureExecutor");

// 1. Assigned Shift Employee List
const employeeShiftMappingEmployeeListRepo = async () => {
  const sql = `
    SELECT *
    FROM VW_ATTEND_EMPSHIFTCONFIG_LIST
  `;

  const result = await executeQuery(sql, []);
  return result.rows || [];
};

// 2. Shift Master Dropdown
const employeeShiftMappingShiftMasterListRepo = async () => {
  const sql = `
    SELECT *
    FROM VW_ATTEND_SHIFT_MASTER_LIST
  `;

  const result = await executeQuery(sql, []);
  return result.rows || [];
};

// 3. Employee Search Dropdown
const employeeShiftMappingEmployeeSearchRepo = async (payload) => {
  const sql = `
    SELECT
      NUM_USER_USERID,
      VAR_USER_USERNAME
    FROM ADMINS.AOMA_USER_DEF
    WHERE NUM_USER_ULBID = :ulbId
      AND UPPER(VAR_USER_USERNAME) LIKE UPPER(:search)
    ORDER BY VAR_USER_USERNAME
  `;

  const binds = {
    ulbId: payload.ulbId,
    search: `%${payload.search}%`,
  };

  const result = await executeQuery(sql, binds);
  return result.rows || [];
};

const employeeShiftMappingSaveRepo = async (payload) => {
  const statement = `
    BEGIN
      AORTS_ATTEND_EMPSHIFTCONFIG_INS(
        :in_loginuserid,
        :in_mappinguserid,
        :in_ulbid,
        :in_empshiftID,
        :in_shiftmasid,
        :in_mode,
        :in_ipaddress,
        :in_source,
        :OUT_ERRCODE,
        :OUT_ERRMSG
      );
    END;
  `;

  const binds = {
    in_loginuserid: payload.loginUserId,
    in_mappinguserid: payload.mappingUserId,
    in_ulbid: payload.ulbId,
    in_empshiftID: payload.empShiftId,
    in_shiftmasid: payload.shiftMasId,
    in_mode: payload.mode,
    in_ipaddress: payload.ipAddress,
    in_source: payload.source,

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

  const outBinds = result?.outBinds || {};

  return {
    errorCode: outBinds.OUT_ERRCODE,
    message: outBinds.OUT_ERRMSG,
  };
};

module.exports = {
employeeShiftMappingEmployeeListRepo,
employeeShiftMappingShiftMasterListRepo,
employeeShiftMappingEmployeeSearchRepo,
employeeShiftMappingSaveRepo
};
