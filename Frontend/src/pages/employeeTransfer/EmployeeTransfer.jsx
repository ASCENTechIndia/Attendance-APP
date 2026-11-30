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
  supervisorList: "/supervisor/list",
  employeesBySupervisor: "/employee/list-by-supervisor",
  transferEmployees: "/employee/transfer-supervisor",
};

const getArrayFromResponse = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.records)) return payload.records;
  return [];
};

// Adjust these field mappings to match your API response.
const getSupervisorId = (item) =>
  item?.id ?? item?.supervisorId ?? item?.NUM_SUPERVISOR_ID;

const getSupervisorName = (item) =>
  item?.supervisorName ?? item?.name ?? item?.VAR_SUPERVISOR_NAME ?? "-";

const getEmployeeId = (item) =>
  item?.id ?? item?.employeeId ?? item?.NUM_EMPLOYEE_ID;

const getEmployeeName = (item) =>
  item?.employeeName ?? item?.name ?? item?.VAR_EMPLOYEE_NAME ?? "-";

const getEmployeeAreaName = (item) =>
  item?.areaName ?? item?.area ?? item?.VAR_AREA_NAME ?? "-";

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
      const response = await apiClient.get(
        buildQueryUrl(API_ENDPOINTS.supervisorList)
      );
      if (response?.success === false) {
        throw new Error(response?.message || "Failed to fetch supervisors");
      }
      setSupervisors(getArrayFromResponse(response));
    } catch (err) {
      console.error("Error fetching supervisors:", err);
      setSupervisors([]);
      setError(err?.message || "Failed to fetch supervisor list");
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

      // Change the query parameter name if your API expects another key.
      const response = await apiClient.get(
        buildQueryUrl(API_ENDPOINTS.employeesBySupervisor, {
          supervisorId,
        })
      );

      if (response?.success === false) {
        throw new Error(response?.message || "Failed to fetch employees");
      }

      setEmployees(getArrayFromResponse(response));
    } catch (err) {
      console.error("Error fetching employees by supervisor:", err);
      setEmployees([]);
      setError(err?.message || "Failed to fetch employees for selected supervisor");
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
      showResponse("error", "Validation", "Please select From Supervisor");
      return;
    }
    if (selectedEmployeeIds.length === 0) {
      showResponse("error", "Validation", "Please select at least one employee");
      return;
    }
    if (!toSupervisorId) {
      showResponse("error", "Validation", "Please select To Supervisor");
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

      // Adjust payload property names/ID types to match your backend.
      const payload = {
        fromSupervisorId: Number(fromSupervisorId),
        toSupervisorId: Number(toSupervisorId),
        employeeIds: selectedEmployeeIds.map(Number),
        userId: user?.userId || null,
        ulbId: Number(import.meta.env.VITE_ULBID) || null,
      };

      const response = await apiClient.post(
        API_ENDPOINTS.transferEmployees,
        payload
      );

      if (response?.success === false) {
        throw new Error(response?.message || "Unable to transfer employees");
      }

      const successMessage =
        response?.message || "Selected employees transferred successfully";

      setSelectedEmployeeIds([]);
      setToSupervisorId("");
      await fetchEmployeesBySupervisor(fromSupervisorId);
      showResponse("success", "Success", successMessage);
    } catch (err) {
      console.error("Error transferring employees:", err);
      showResponse(
        "error",
        "Transfer Failed",
        err?.message || "Something went wrong while transferring employees"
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
