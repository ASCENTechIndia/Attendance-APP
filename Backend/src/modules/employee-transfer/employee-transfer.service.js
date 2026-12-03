const {
employeeListBySupervisorRepo,
employeeTransferRepo
} = require("./employee-transfer.repo");


const employeeListBySupervisorService = async (supervisorId) => {
  return await employeeListBySupervisorRepo(supervisorId);
};

const employeeTransferService = async (payload) => {
  return await employeeTransferRepo(payload);
};

module.exports = {
employeeListBySupervisorService,
employeeTransferService
};
