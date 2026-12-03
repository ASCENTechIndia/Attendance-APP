
import Layout from "../../components/Layout";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import apiClient from "../../services/apiClient";
import { useLoader } from "../../context/LoaderContext";
import ResponseModal from "../../components/ResponseModal";
import { useAuth } from "../../context/AuthContext";

// Replace employeeSearch with your actual employee-search API endpoint.
const API_ENDPOINTS = {
  employeeList: "/employee-shift-mapping/EmployeeList-web",
  employeeSearch: "/employee-shift-mapping/EmployeeSearch-dropdown",
  shiftList: "/employee-shift-mapping/ShiftMasterList-dropdown",
  saveShiftMapping: "/employee-shift-mapping/SaveEmployeeShiftMapping",
};

// Normalize API response
const getArrayFromResponse = (response) => {
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.records)) return payload.records;
  if (Array.isArray(payload?.result)) return payload.result;

  return [];
};
// Employee fields
const getEmployeeId = (item) =>
  item?.NUM_USER_USERID ??
  item?.userId ??
  item?.id ??
  "";

  const getEmployeeShiftMappingId = (item) => item?.NUM_EMP_SHIFT_ID ?? null

const getEmployeeName = (item) =>
  item?.VAR_USER_USERNAME ??
  item?.employeeName ??
  item?.name ??
  "-";

const getEmployeeUserId = (item) =>
  item?.NUM_USER_USERID ??
  item?.userId ??
  "";

const getEmployeeAreaName = (item) =>
  item?.EMP_AREA ??
  item?.areaName ??
  item?.area ??
  "-";

// Assigned shift fields
const getShiftId = (item) =>
  item?.NUM_ATTEND_SHIFT_MASID ??
  item?.shiftId ??
  null;

const getShiftName = (item) =>
  item?.VAR_ATTEND_SHIFT_NAME ??
  item?.shiftName ??
  "";

const getShiftTime = (item) =>
  item?.SHIFT_TIME ?? "-";

// Shift dropdown fields
const getShiftOptionId = (item) =>
  item?.NUM_ATTEND_SHIFT_MASID ??
  item?.shiftId ??
  item?.id;

const getShiftOptionName = (item) =>
  item?.VAR_ATTEND_SHIFT_NAME ??
  item?.shiftName ??
  item?.name ??
  "-";

// Check if employee has an assigned shift
const hasAssignedShift = (employee) => {
  const shiftId = getShiftId(employee);
  const shiftName = getShiftName(employee);

  return (
    (shiftId !== null &&
      shiftId !== undefined &&
      String(shiftId).trim() !== "") ||
    String(shiftName).trim() !== ""
  );
};

const getEmployeeOptionLabel = (employee) => {
  const name = getEmployeeName(employee);
  const userId = getEmployeeUserId(employee);

  return userId ? `${name} (${userId})` : name;
};

const EmployeeShiftMapping = () => {
  const { user } = useAuth();
  const { setLoader } = useLoader();

  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [error, setError] = useState("");

  // Employee search API state
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeSearchResults, setEmployeeSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [showEmployeeDropdown, setShowEmployeeDropdown] =
    useState(false);

  // Modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedMappingEmployee, setSelectedMappingEmployee] =
    useState(null);
  const [isEditingShift, setIsEditingShift] = useState(false);

  // Response modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("info");
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");

  const {
    register,
    handleSubmit,
    reset,
     watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      shiftId: "",
    },
  });



  // Only employees with assigned shifts appear in the table
  const assignedEmployees = useMemo(
    () => employees.filter(hasAssignedShift),
    [employees]
  );

  const selectedShiftId = watch("shiftId");

const selectedShift = shifts.find(
  (shift) =>
    String(getShiftOptionId(shift)) === String(selectedShiftId)
);

const selectedShiftTime = selectedShift?.SHIFT_TIME || "";

  const showResponse = (type, title, message) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    setIsModalOpen(true);
  };

  // Common query parameters
  const buildQueryUrl = (endpoint) => {
    const params = new URLSearchParams();

    if (user?.userId) {
      params.append("userId", user.userId);
    }

    if (import.meta.env.VITE_ULBID) {
      params.append("ulbId", import.meta.env.VITE_ULBID);
    }

    return params.toString()
      ? `${endpoint}?${params.toString()}`
      : endpoint;
  };

  // Fetch employees who already have assigned shifts
  const fetchEmployees = async () => {
  try {
    setError("");

    const response = await apiClient.get(
      API_ENDPOINTS.employeeList
    );

    if (response?.success === false) {
      throw new Error(
        response?.message || "Failed to fetch employees"
      );
    }

    setEmployees(getArrayFromResponse(response));
  } catch (err) {
    console.error("Error fetching employees:", err);

    setEmployees([]);

    setError(
      err?.message || "Failed to fetch employee list"
    );
  }
};

  // Fetch employee search results from SEPARATE API
 const searchEmployees = async (searchText) => {
  try {
    setSearchLoading(true);
    setSearchError("");

    const params = new URLSearchParams();

    params.append(
      "ulbId",
      import.meta.env.VITE_ULBID || "4"
    );

    params.append("search", searchText);

    const response = await apiClient.get(
      `${API_ENDPOINTS.employeeSearch}?${params.toString()}`
    );

    if (response?.success === false) {
      throw new Error(
        response?.message || "Failed to search employees"
      );
    }

    setEmployeeSearchResults(
      getArrayFromResponse(response)
    );

    setShowEmployeeDropdown(true);
  } catch (err) {
    console.error("Error searching employees:", err);

    setEmployeeSearchResults([]);

    setSearchError(
      err?.message || "Unable to search employees"
    );
  } finally {
    setSearchLoading(false);
  }
};

  // Search employee when user types
  useEffect(() => {
    if (
      !showFormModal ||
      isEditingShift ||
      !employeeSearch.trim() ||
      employeeSearch.trim().length < 2 ||
      selectedMappingEmployee
    ) {
      setEmployeeSearchResults([]);
      setShowEmployeeDropdown(false);
      return;
    }

    const timer = setTimeout(() => {
      searchEmployees(employeeSearch.trim());
    }, 350);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    employeeSearch,
    showFormModal,
    isEditingShift,
    selectedMappingEmployee,
  ]);

  // Fetch shift dropdown
 const fetchShifts = async () => {
  try {
    const response = await apiClient.get(
      API_ENDPOINTS.shiftList
    );

    if (response?.success === false) {
      throw new Error(
        response?.message || "Failed to fetch shifts"
      );
    }

    setShifts(getArrayFromResponse(response));
  } catch (err) {
    console.error("Error fetching shifts:", err);

    setShifts([]);

    showResponse(
      "error",
      "Error",
      err?.message || "Failed to fetch shift dropdown"
    );
  }
};

  // Initial screen data
  const fetchScreenData = async () => {
    try {
      setLoader(true);

      await Promise.all([
        fetchEmployees(),
        fetchShifts(),
      ]);
    } finally {
      setLoader(false);
    }
  };

  useEffect(() => {
    fetchScreenData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Open new mapping modal
  const handleOpenMappingModal = () => {
    setSelectedEmployee(null);
    setSelectedMappingEmployee(null);
    setEmployeeSearch("");
    setEmployeeSearchResults([]);
    setSearchError("");
    setShowEmployeeDropdown(false);
    setIsEditingShift(false);

    reset({ shiftId: "" });
    setShowFormModal(true);
  };

  // Open change shift modal
 const handleOpenEditModal = (employee) => {
  setSelectedEmployee(employee);
  setSelectedMappingEmployee(null);
  setEmployeeSearch("");
  setIsEditingShift(true);

  reset({
    shiftId: String(getShiftId(employee) ?? ""),
  });

  setShowFormModal(true);
};

  // Handle employee search input
  const handleEmployeeSearchChange = (value) => {
    setEmployeeSearch(value);
    setSelectedMappingEmployee(null);
    setSearchError("");
    setShowEmployeeDropdown(true);
  };

  // Select employee from search results
  const handleSelectEmployee = (employee) => {
    setSelectedMappingEmployee(employee);
    setEmployeeSearch(getEmployeeOptionLabel(employee));
    setShowEmployeeDropdown(false);
    setEmployeeSearchResults([]);
    setSearchError("");
  };

  // Close modal
  const handleCloseFormModal = () => {
    setShowFormModal(false);
    setSelectedEmployee(null);
    setSelectedMappingEmployee(null);
    setEmployeeSearch("");
    setEmployeeSearchResults([]);
    setSearchError("");
    setShowEmployeeDropdown(false);
    setIsEditingShift(false);

    reset({ shiftId: "" });
  };

  // Save mapping / update shift
  // Save mapping / update shift using single API
const handleSaveShiftMapping = async (formData) => {
  try {
    setLoader(true);

    const employee = isEditingShift
      ? selectedEmployee
      : selectedMappingEmployee;

    if (!employee) {
      throw new Error("Please select an employee");
    }

    // Employee User ID
    const mappingUserId = getEmployeeUserId(employee);

    if (!mappingUserId) {
      throw new Error("Employee User ID not found");
    }

    // Selected shift master ID
    if (!formData.shiftId) {
      throw new Error("Please select a shift");
    }

    // Existing mapping ID - required only for edit
    const empShiftId = isEditingShift
      ? getEmployeeShiftMappingId(employee)
      : null;

    if (
      isEditingShift &&
      (empShiftId === null ||
        empShiftId === undefined ||
        String(empShiftId).trim() === "")
    ) {
      throw new Error("Employee shift mapping ID not found");
    }

    // Same API for both Add and Edit
    const payload = {
      loginUserId: user?.userId || "ADMIN",
      mappingUserId: mappingUserId,
      ulbId: Number(import.meta.env.VITE_ULBID) || 4,
      empShiftId: empShiftId,
      shiftMasId: Number(formData.shiftId),
      mode: isEditingShift ? "2" : "1",
      ipAddress: "127.0.0.1",
      source: "WEB",
    };

    console.log("Employee Shift Mapping Payload:", payload);

    const response = await apiClient.post(
      API_ENDPOINTS.saveShiftMapping,
      payload
    );

    if (
      response?.success === false ||
      response?.data?.success === false
    ) {
      throw new Error(
        response?.message ||
          response?.data?.message ||
          "Unable to save employee shift mapping"
      );
    }

    const successMessage =
      response?.message ||
      response?.data?.message ||
      (isEditingShift
        ? "Employee shift updated successfully"
        : "Shift assigned successfully");

    // Close modal
    handleCloseFormModal();

    // Refresh assigned employee list
    await fetchEmployees();

    showResponse(
      "success",
      "Success",
      successMessage
    );

  } catch (err) {
    console.error(
      "Error saving employee shift mapping:",
      err
    );

    showResponse(
      "error",
      "Error",
      err?.response?.data?.message ||
        err?.message ||
        "Something went wrong"
    );

  } finally {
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
              <i
                className="bi bi-calendar2-week me-2"
                aria-hidden="true"
              ></i>

              Employee Shift Mapping ({assignedEmployees.length})
            </h2>

            <p className="text-muted mb-0">
              View assigned employees and manage their shifts
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenMappingModal}
          >
            <i className="bi bi-plus-lg me-2"></i>
            Map Employee
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="alert alert-danger m-3">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* ASSIGNED EMPLOYEE TABLE */}
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th style={{ width: "90px" }}>Sr. No.</th>
                <th>Employee Name</th>
                <th>Shift</th>
                <th>Shift Time</th>
                <th style={{ width: "170px" }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {assignedEmployees.length > 0 ? (
                assignedEmployees.map((employee, index) => {

                  return (
                    <tr key={getEmployeeId(employee) || index}>
                <td>
                  <strong>{index + 1}</strong>
                </td>

                <td>
                  <div className="fw-semibold">
                    {getEmployeeName(employee)}
                  </div>

                  <small className="text-muted">
                    {getEmployeeUserId(employee)}
                  </small>
                </td>

                <td>
                  <span className="badge bg-success">
                    {getShiftName(employee) || "Assigned"}
                  </span>
                </td>

                <td>
                  <small>{getShiftTime(employee)}</small>
                </td>

                <td>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => handleOpenEditModal(employee)}
                  >
                    <i className="bi bi-pencil-square me-1"></i>
                    Change Shift
                  </button>
                </td>
              </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan="5"
                    className="text-center text-muted py-5"
                  >
                    <i
                      className="bi bi-inbox"
                      style={{ fontSize: "2rem" }}
                    ></i>

                    <div className="mt-2">
                      No employees have an assigned shift
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MAP EMPLOYEE / CHANGE SHIFT MODAL */}
      {showFormModal && (
        <div
          className="modal show d-flex"
          tabIndex="-1"
          role="dialog"
          style={{
            backgroundColor: "rgba(0,0,0,0.6)",
            zIndex: 2100,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            role="document"
            style={{
              width: "100%",
              maxWidth: "600px",
              margin: "1rem",
            }}
          >
            <div className="modal-content">

              {/* MODAL HEADER */}
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="bi bi-calendar2-week me-2"></i>

                  {isEditingShift
                    ? "Change Employee Shift"
                    : "Map Employee Shift"}
                </h5>

                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleCloseFormModal}
                ></button>
              </div>

              <form
                onSubmit={handleSubmit(handleSaveShiftMapping)}
              >
                <div className="modal-body">

                  {/* EMPLOYEE SEARCH - NEW MAPPING ONLY */}
                  {!isEditingShift ? (
                    <>
                      <div className="mb-3 position-relative">
                        <label className="form-label">
                          Search Employee
                          <span className="text-danger ms-1">
                            *
                          </span>
                        </label>

                        <div className="input-group">
                          <span className="input-group-text">
                            <i className="bi bi-search"></i>
                          </span>

                          <input
                            type="text"
                            className={`form-control ${
                              searchError ? "is-invalid" : ""
                            }`}
                            placeholder="Search employee by name or User ID"
                            autoComplete="off"
                            value={employeeSearch}
                            onChange={(e) =>
                              handleEmployeeSearchChange(
                                e.target.value
                              )
                            }
                            onFocus={() => {
                              if (employeeSearch.trim().length >= 2) {
                                setShowEmployeeDropdown(true);
                              }
                            }}
                          />
                        </div>

                        <small className="text-muted">
                          Enter at least 2 characters to search
                        </small>

                        {/* SEARCHABLE DROPDOWN */}
                        {showEmployeeDropdown &&
                          employeeSearch.trim().length >= 2 &&
                          !selectedMappingEmployee && (
                            <div
                              className="list-group position-absolute w-100 shadow"
                              style={{
                                zIndex: 2200,
                                maxHeight: "230px",
                                overflowY: "auto",
                              }}
                            >
                              {searchLoading ? (
                                <div className="list-group-item text-center">
                                  <span
                                    className="spinner-border spinner-border-sm me-2"
                                    role="status"
                                  ></span>
                                  Searching employees...
                                </div>
                              ) : searchError ? (
                                <div className="list-group-item text-danger">
                                  {searchError}
                                </div>
                              ) : employeeSearchResults.length > 0 ? (
                                employeeSearchResults.map(
                                  (employee, index) => (
                                    <button
                                      type="button"
                                      key={
                                        getEmployeeId(employee) || index
                                      }
                                      className="list-group-item list-group-item-action text-start"
                                      onClick={() =>
                                        handleSelectEmployee(employee)
                                      }
                                    >
                                      <div className="fw-semibold">
                                        {getEmployeeName(employee)}
                                      </div>

                                      <small className="text-muted">
                                        User ID:{" "}
                                        {getEmployeeUserId(employee)}
                                      </small>
                                    </button>
                                  )
                                )
                              ) : (
                                !searchLoading && (
                                  <div className="list-group-item text-muted text-center">
                                    No employees found
                                  </div>
                                )
                              )}
                            </div>
                          )}
                      </div>

                      {/* SELECTED EMPLOYEE DETAILS */}
                      <div className="mb-3">
                        <label className="form-label">
                          Employee Name
                        </label>

                        <input
                          type="text"
                          className="form-control bg-light"
                          value={
                            selectedMappingEmployee
                              ? getEmployeeName(selectedMappingEmployee)
                              : ""
                          }
                          readOnly
                          placeholder="Employee name will appear here"
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">
                          Employee User ID
                        </label>

                        <input
                          type="text"
                          className="form-control bg-light"
                          value={
                            selectedMappingEmployee
                              ? getEmployeeUserId(selectedMappingEmployee)
                              : ""
                          }
                          readOnly
                          placeholder="Employee User ID will appear here"
                        />
                      </div>

                      {selectedMappingEmployee && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary mb-3"
                          onClick={() => {
                            setSelectedMappingEmployee(null);
                            setEmployeeSearch("");
                            setEmployeeSearchResults([]);
                            setShowEmployeeDropdown(false);
                          }}
                        >
                          <i className="bi bi-arrow-repeat me-1"></i>
                          Change Employee
                        </button>
                      )}
                    </>
                  ) : (
                    /* EDIT EMPLOYEE DETAILS */
                    <div className="alert alert-light border mb-3">
                      <div className="small text-muted">
                        Employee
                      </div>

                      <div className="fw-semibold">
                        {getEmployeeName(selectedEmployee)}
                      </div>

                      <small className="text-muted">
                        User ID: {getEmployeeUserId(selectedEmployee)}
                      </small>
                    </div>
                  )}

                  {/* SHIFT DROPDOWN */}
                  <div className="mb-3">
                    <label className="form-label">
                      Select Shift
                      <span className="text-danger ms-1">
                        *
                      </span>
                    </label>

                    <select
                      className={`form-select ${
                        errors.shiftId ? "is-invalid" : ""
                      }`}
                      {...register("shiftId", {
                        required: "Please select Shift",
                      })}
                    >
                      <option value="">
                        -- Select Shift --
                      </option>

                      {shifts.map((shift, index) => (
                        <option
                          key={
                            getShiftOptionId(shift) || index
                          }
                          value={
                            getShiftOptionId(shift) ?? ""
                          }
                        >
                          {getShiftOptionName(shift)}
                        </option>
                      ))}
                    </select>

                    {errors.shiftId && (
                      <div className="invalid-feedback">
                        {errors.shiftId.message}
                      </div>
                    )}

                    {shifts.length === 0 && (
                      <small className="text-muted">
                        No shift options available. Please check the Shift API.
                      </small>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label">
                      Shift Time
                    </label>

                    <input
                      type="text"
                      className="form-control bg-light"
                      value={selectedShiftTime}
                      readOnly
                      placeholder="Shift time will appear here"
                    />
                  </div>
                </div>

                {/* MODAL FOOTER */}
                <div className="modal-footer">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={
                      shifts.length === 0 ||
                      (!isEditingShift && !selectedMappingEmployee)
                    }
                  >
                    <i className="bi bi-check-lg me-1"></i>

                    {isEditingShift
                      ? "Update Shift"
                      : "Assign Shift"}
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCloseFormModal}
                  >
                    <i className="bi bi-x-lg me-1"></i>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* RESPONSE MODAL */}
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

export default EmployeeShiftMapping;
