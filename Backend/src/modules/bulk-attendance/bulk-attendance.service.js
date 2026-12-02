const {
bulkAttendanceSIListRepoWeb,
bulkAttendanceSUPListRepoWeb,
bulkAttendanceEMPListRepoWeb,
bulkAttendanceConfigSIInsRepo,
bulkAttendanceConfigSUPInsRepo,
bulkAttendanceConfigEMPInsRepo,
bulkAttendanceSIListRepoDropdown,
bulkAttendanceSUPListRepoDropdown
} = require("./bulk-attendance.repo");

async function bulkAttendanceSIListServiceWeb() {
  return bulkAttendanceSIListRepoWeb();
}

async function bulkAttendanceSIListServiceDropdown() {
  return bulkAttendanceSIListRepoDropdown();
}

async function bulkAttendanceSUPListServiceWeb() {
  return bulkAttendanceSUPListRepoWeb();
}

async function bulkAttendanceSUPListServiceDropdown() {
  return bulkAttendanceSUPListRepoDropdown();
}

async function bulkAttendanceEMPListServiceWeb() {
  return bulkAttendanceEMPListRepoWeb();
}

async function bulkAttendanceConfigSIInsService(payload) {
  return bulkAttendanceConfigSIInsRepo(payload);
}

async function bulkAttendanceConfigSUPInsService(payload) {
  return bulkAttendanceConfigSUPInsRepo(payload);
}

async function bulkAttendanceConfigEMPInsService(payload) {
  return bulkAttendanceConfigEMPInsRepo(payload);
}

module.exports = {
bulkAttendanceSIListServiceWeb,
bulkAttendanceSUPListServiceWeb,
bulkAttendanceEMPListServiceWeb,
bulkAttendanceConfigSIInsService,
bulkAttendanceConfigSUPInsService,
bulkAttendanceConfigEMPInsService,
bulkAttendanceSIListServiceDropdown,
bulkAttendanceSUPListServiceDropdown
};
