import Layout from "../../components/Layout";
import { useEffect, useMemo, useState } from "react";
import apiClient from "../../services/apiClient";
import { useLoader } from "../../context/LoaderContext";
import ResponseModal from "../../components/ResponseModal";
import { useAuth } from "../../context/AuthContext";

/*
 * Replace these endpoints and field mappings with your actual API contract.
 *
 * Expected flow:
 * 1. Fetch supervisors for both dropdowns.
 * 2. When From Supervisor changes, fetch employees assigned to that supervisor.
 * 3. Select all employees or select individual employees using checkboxes.
 * 4. Select To Supervisor and submit one bulk transfer request.
 */
const API_ENDPOINTS = {
  supervisorList: "/bulk-attendance/bulkAttendanceSUPList-dropdown",
  employeesBySupervisor: "/employee-transfer/EmployeeListBySupervisor-web",
  transferEmployees: "/employee-transfer/transferEmployees",
};

const getArrayFromResponse = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.records)) return payload.records;
  return [];
};

const getSupervisorId = (item) =>
  item?.NUM_CTPTSUPERVISOR_ID ?? "";

const getSupervisorName = (item) =>
  item?.VAR_CTPTSUPERVISOR_NAME ?? "-";

const getEmployeeId = (item) =>
  item?.NUM_CTPTEMP_ID ?? "";

const getEmployeeName = (item) =>
  item?.VAR_CTPTEMP_NAME ?? "-";

const getEmployeeAreaName = (item) =>
  item?.VAR_CTPTEMP_AREA ?? "-";

const EmployeeTransfer = () => {
  const { user } = useAuth();
  const { setLoader } = useLoader();

  const [supervisors, setSupervisors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [fromSupervisorId, setFromSupervisorId] = useState("");
  const [toSupervisorId, setToSupervisorId] = useState("");
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("info");
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");

  const selectedEmployees = useMemo(
    () =>
      employees.filter((employee) =>
        selectedEmployeeIds.includes(String(getEmployeeId(employee)))
      ),
    [employees, selectedEmployeeIds]
  );

  const allEmployeesSelected =
    employees.length > 0 && selectedEmployeeIds.length === employees.length;

  const showResponse = (type, title, message) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    setIsModalOpen(true);
  };

  const buildQueryUrl = (endpoint, extraParams = {}) => {
    const params = new URLSearchParams();
    if (user?.userId) params.append("userId", user.userId);
    if (import.meta.env.VITE_ULBID) {
      params.append("ulbId", import.meta.env.VITE_ULBID);
    }

    Object.entries(extraParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value);
      }
    });

    return params.toString() ? `${endpoint}?${params.toString()}` : endpoint;
  };

  const fetchSupervisors = async () => {
  try {
    setError("");

    const response = await apiClient.get(
      API_ENDPOINTS.supervisorList
    );

    if (
      response?.success === false ||
      response?.data?.success === false
    ) {
      throw new Error(
        response?.message ||
        response?.data?.message ||
        "Failed to fetch supervisors"
      );
    }

    setSupervisors(getArrayFromResponse(response));
  } catch (err) {
    console.error("Error fetching supervisors:", err);

    setSupervisors([]);

    setError(
      err?.response?.data?.message ||
      err?.message ||
      "Failed to fetch supervisor list"
    );
  }
};

 const fetchEmployeesBySupervisor = async (supervisorId) => {
  if (!supervisorId) {
    setEmployees([]);
    setSelectedEmployeeIds([]);
    return;
  }

  try {
    setLoader(true);
    setError("");

    setEmployees([]);
    setSelectedEmployeeIds([]);

    const response = await apiClient.get(
      API_ENDPOINTS.employeesBySupervisor,
      {
        params: {
          supervisorId: Number(supervisorId),
        },
      }
    );

    if (
      response?.success === false ||
      response?.data?.success === false
    ) {
      throw new Error(
        response?.message ||
        response?.data?.message ||
        "Failed to fetch employees"
      );
    }

    setEmployees(getArrayFromResponse(response));
  } catch (err) {
    console.error(
      "Error fetching employees by supervisor:",
      err
    );

    setEmployees([]);
    setSelectedEmployeeIds([]);

    setError(
      err?.response?.data?.message ||
      err?.message ||
      "Failed to fetch employees for selected supervisor"
    );
  } finally {
    setLoader(false);
  }
};

  useEffect(() => {
    const loadSupervisors = async () => {
      setLoader(true);
      await fetchSupervisors();
      setLoader(false);
    };
    loadSupervisors();
    // Initial supervisor dropdown load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFromSupervisorChange = (event) => {
    const supervisorId = event.target.value;
    setFromSupervisorId(supervisorId);
    setToSupervisorId("");
    fetchEmployeesBySupervisor(supervisorId);
  };

  const handleSelectAll = (event) => {
    if (event.target.checked) {
      setSelectedEmployeeIds(
        employees
          .map((employee) => getEmployeeId(employee))
          .filter((id) => id !== undefined && id !== null)
          .map(String)
      );
    } else {
      setSelectedEmployeeIds([]);
    }
  };

  const handleEmployeeSelection = (employeeId, checked) => {
    const id = String(employeeId);
    setSelectedEmployeeIds((current) =>
      checked
        ? [...new Set([...current, id])]
        : current.filter((selectedId) => selectedId !== id)
    );
  };

 const handleTransferEmployees = async (event) => {
  event.preventDefault();

  if (!fromSupervisorId) {
    showResponse(
      "error",
      "Validation",
      "Please select From Supervisor"
    );
    return;
  }

  if (selectedEmployeeIds.length === 0) {
    showResponse(
      "error",
      "Validation",
      "Please select at least one employee"
    );
    return;
  }

  if (!toSupervisorId) {
    showResponse(
      "error",
      "Validation",
      "Please select To Supervisor"
    );
    return;
  }

  if (String(fromSupervisorId) === String(toSupervisorId)) {
    showResponse(
      "error",
      "Validation",
      "From Supervisor and To Supervisor cannot be the same"
    );
    return;
  }

  try {
    setIsSubmitting(true);
    setLoader(true);

    const payload = {
      userId: user?.userId || "ADMIN",
      ulbId: Number(import.meta.env.VITE_ULBID) || 4,
      fromSupId: Number(fromSupervisorId),
      toSupId: Number(toSupervisorId),
      empList: selectedEmployeeIds.map(Number),
      ipAddress: "127.0.0.1",
      source: "WEB",
    };

    console.log("Employee Transfer Payload:", payload);

    const response = await apiClient.post(
      API_ENDPOINTS.transferEmployees,
      payload
    );

    const responseBody = response?.data ?? response;

    if (
      response?.success === false ||
      responseBody?.success === false ||
      (
        responseBody?.errorCode !== undefined &&
        String(responseBody.errorCode) !== "9999"
      )
    ) {
      throw new Error(
        responseBody?.message ||
        responseBody?.errorMessage ||
        "Unable to transfer employees"
      );
    }

    const successMessage =
      responseBody?.message ||
      responseBody?.errorMessage ||
      "Selected employees transferred successfully";

    // Clear selected employees and destination supervisor
    setSelectedEmployeeIds([]);
    setToSupervisorId("");

    // Refresh employees under the original supervisor
    await fetchEmployeesBySupervisor(fromSupervisorId);

    showResponse(
      "success",
      "Success",
      successMessage
    );

  } catch (err) {
    console.error("Error transferring employees:", err);

    showResponse(
      "error",
      "Transfer Failed",
      err?.response?.data?.message ||
      err?.response?.data?.errorMessage ||
      err?.message ||
      "Something went wrong while transferring employees"
    );

  } finally {
    setIsSubmitting(false);
    setLoader(false);
  }
};

  return (
    <Layout>
      <div className="panel">
        {/* HEADER */}
        <div className="panel-header d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <h2 className="h5 mb-1 section-title">
              <i className="bi bi-arrow-left-right me-2" aria-hidden="true"></i>
              <span>Employee Transfer</span>
            </h2>
            <p className="text-muted mb-0">
              Transfer one or more employees from one supervisor to another
            </p>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger m-3">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* TRANSFER SELECTION */}
        <form onSubmit={handleTransferEmployees}>
          <div className="p-3 border-bottom">
            <div className="row g-3 align-items-end">
              <div className="col-md-5">
                <label className="form-label">
                  From Supervisor <span className="text-danger">*</span>
                </label>
                <select
                  className="form-select"
                  value={fromSupervisorId}
                  onChange={handleFromSupervisorChange}
                >
                  <option value="">-- Select From Supervisor --</option>
                  {supervisors.map((supervisor, index) => (
                    <option
                      key={getSupervisorId(supervisor) ?? index}
                      value={getSupervisorId(supervisor) ?? ""}
                    >
                      {getSupervisorName(supervisor)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-md-5">
                <label className="form-label">
                  To Supervisor <span className="text-danger">*</span>
                </label>
                <select
                  className="form-select"
                  value={toSupervisorId}
                  onChange={(event) => setToSupervisorId(event.target.value)}
                  disabled={!fromSupervisorId}
                >
                  <option value="">-- Select To Supervisor --</option>
                  {supervisors
                    .filter(
                      (supervisor) =>
                        String(getSupervisorId(supervisor)) !==
                        String(fromSupervisorId)
                    )
                    .map((supervisor, index) => (
                      <option
                        key={getSupervisorId(supervisor) ?? index}
                        value={getSupervisorId(supervisor) ?? ""}
                      >
                        {getSupervisorName(supervisor)}
                      </option>
                    ))}
                </select>
              </div>

              <div className="col-md-2">
                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={
                    isSubmitting ||
                    !fromSupervisorId ||
                    !toSupervisorId ||
                    selectedEmployeeIds.length === 0
                  }
                >
                  <i className="bi bi-arrow-left-right me-1"></i>
                  Transfer
                </button>
              </div>
            </div>
          </div>

          {/* EMPLOYEE TABLE */}
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th style={{ width: "70px" }}>
                    <input
                      type="checkbox"
                      className="form-check-input"
                      aria-label="Select all employees"
                      checked={allEmployeesSelected}
                      disabled={employees.length === 0}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th style={{ width: "90px" }}>Sr. No.</th>
                  <th>Employee Name</th>
                  <th>Area Name</th>
                </tr>
              </thead>
              <tbody>
                {!fromSupervisorId ? (
                  <tr>
                    <td colSpan="4" className="text-center text-muted py-5">
                      Please select From Supervisor to view employees
                    </td>
                  </tr>
                ) : employees.length > 0 ? (
                  employees.map((employee, index) => {
                    const employeeId = getEmployeeId(employee);
                    const checked = selectedEmployeeIds.includes(
                      String(employeeId)
                    );

                    return (
                      <tr key={employeeId ?? index}>
                        <td>
                          <input
                            type="checkbox"
                            className="form-check-input"
                            aria-label={`Select ${getEmployeeName(employee)}`}
                            checked={checked}
                            disabled={employeeId === undefined || employeeId === null}
                            onChange={(event) =>
                              handleEmployeeSelection(
                                employeeId,
                                event.target.checked
                              )
                            }
                          />
                        </td>
                        <td>
                          <strong>{index + 1}</strong>
                        </td>
                        <td>
                          <div className="fw-semibold">
                            {getEmployeeName(employee)}
                          </div>
                        </td>
                        <td>{getEmployeeAreaName(employee)}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="4" className="text-center text-muted py-5">
                      <i
                        className="bi bi-inbox"
                        style={{ fontSize: "2rem" }}
                      ></i>
                      <div className="mt-2">
                        No employees found under this supervisor
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 p-3 border-top">
            <small className="text-muted">
              {selectedEmployeeIds.length} of {employees.length} employee(s) selected
            </small>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={
                isSubmitting ||
                !fromSupervisorId ||
                !toSupervisorId ||
                selectedEmployeeIds.length === 0
              }
            >
              <i className="bi bi-arrow-left-right me-1"></i>
              Transfer Selected Employees
            </button>
          </div>
        </form>
      </div>

      <ResponseModal
        isOpen={isModalOpen}
        type={modalType}
        title={modalTitle}
        message={modalMessage}
        onClose={() => setIsModalOpen(false)}
      />
    </Layout>
  );
};

export default EmployeeTransfer;
