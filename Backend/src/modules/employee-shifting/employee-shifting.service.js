const {
employeeShiftMappingEmployeeListRepo,
employeeShiftMappingShiftMasterListRepo,
employeeShiftMappingEmployeeSearchRepo,
employeeShiftMappingSaveRepo
} = require("./employee-shifting.repo");


const employeeShiftMappingEmployeeListService = async () => {
  return await employeeShiftMappingEmployeeListRepo();
};

const employeeShiftMappingShiftMasterListService = async () => {
  return await employeeShiftMappingShiftMasterListRepo();
};

const employeeShiftMappingEmployeeSearchService = async (payload) => {
  return await employeeShiftMappingEmployeeSearchRepo(payload);
};

const employeeShiftMappingSaveService = async (payload) => {
  return await employeeShiftMappingSaveRepo(payload);
};

module.exports = {
employeeShiftMappingEmployeeListService,
employeeShiftMappingShiftMasterListService,
employeeShiftMappingEmployeeSearchService,
employeeShiftMappingSaveService
};
