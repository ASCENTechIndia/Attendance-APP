const oracledb = require("oracledb");
const { executeQuery } = require("../../db/queryExecutor");
const { executeProcedure } = require("../../db/procedureExecutor");

const employeeListBySupervisorRepo = async (supervisorId) => {
  const sql = `select num_ctptemp_id,var_ctptemp_name,var_ctptemp_area from aorts.aorts_ctptemp_mas where var_ctptemp_flag='A' and num_ctptemp_supeid=:supervisorId`;

  const binds = {
    supervisorId: Number(supervisorId),
  };

  const result = await executeQuery(sql, binds);

  return result.rows || [];
};

const employeeTransferRepo = async (payload) => {
  const statement = `
    BEGIN
      AORTS_BULKATTEND_TRANSFER_INS(
        :in_userid,
        :in_ulbid,
        :in_fromsup_id,
        :in_tosup_id,
        :in_emp_list,
        :in_ipaddress,
        :in_source,
        :OUT_ERRCODE,
        :OUT_ERRMSG
      );
    END;
  `;

  const binds = {
    in_userid: {
      val: payload.userId,
      type: oracledb.STRING,
    },

    in_ulbid: {
      val: payload.ulbId,
      type: oracledb.NUMBER,
    },

    in_fromsup_id: {
      val: payload.fromSupId,
      type: oracledb.NUMBER,
    },

    in_tosup_id: {
      val: payload.toSupId,
      type: oracledb.NUMBER,
    },

    in_emp_list: {
      val: payload.empList,
      type: oracledb.STRING,
    },

    in_ipaddress: {
      val: payload.ipAddress,
      type: oracledb.STRING,
    },

    in_source: {
      val: payload.source,
      type: oracledb.STRING,
    },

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

  return {
    errorCode: result?.outBinds?.OUT_ERRCODE,
    errorMessage: result?.outBinds?.OUT_ERRMSG,
  };
};


module.exports = {
employeeListBySupervisorRepo,
employeeTransferRepo
};
