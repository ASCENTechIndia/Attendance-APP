import Layout from "../../components/Layout";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import apiClient from "../../services/apiClient";
import { useLoader } from "../../context/LoaderContext";
import ResponseModal from "../../components/ResponseModal";
import { useAuth } from "../../context/AuthContext";

/*
 * Replace these API URLs with your actual endpoints.
 *
 * Assumption:
 * - Employee list API returns employee details and the currently assigned shift
 *   (if any) in each employee record.
 * - Shift list API returns available shifts.
 * - Assign and update APIs accept employeeId and shiftId.
 */
const API_ENDPOINTS = {
  employeeList: "/employee/list",
  shiftList: "/shift/list",
  assignShift: "/employee-shift/assign",
  updateShift: "/employee-shift/update",
};

const getArrayFromResponse = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.records)) return payload.records;
  return [];
};

// Update these mappings according to your API response fields.
const getEmployeeId = (item) =>
  item?.id ?? item?.employeeId ?? item?.NUM_EMPLOYEE_ID;

const getEmployeeName = (item) =>
  item?.employeeName ?? item?.name ?? item?.VAR_EMPLOYEE_NAME ?? "-";

const getEmployeeAreaName = (item) =>
  item?.areaName ?? item?.area ?? item?.VAR_AREA_NAME ?? "-";

const getShiftId = (item) =>
  item?.shiftId ??
  item?.NUM_SHIFT_ID ??
  item?.shift?.id ??
  item?.shiftDetails?.id ??
  null;

const getShiftName = (item) =>
  item?.shiftName ??
  item?.VAR_SHIFT_NAME ??
  item?.shift?.shiftName ??
  item?.shift?.name ??
  item?.shiftDetails?.shiftName ??
  item?.shiftDetails?.name ??
  "";

const getShiftOptionId = (item) =>
  item?.id ?? item?.shiftId ?? item?.NUM_SHIFT_ID;

const getShiftOptionName = (item) =>
  item?.shiftName ?? item?.name ?? item?.VAR_SHIFT_NAME ?? "-";

const EmployeeShiftMapping = () => {
  const { user } = useAuth();
  const { setLoader } = useLoader();

  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [error, setError] = useState("");

  const [showFormModal, setShowFormModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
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
    formState: { errors },
  } = useForm({
    defaultValues: {
      shiftId: "",
    },
  });

  const showResponse = (type, title, message) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    setIsModalOpen(true);
  };

  const buildQueryUrl = (endpoint) => {
    const params = new URLSearchParams();
    if (user?.userId) params.append("userId", user.userId);
    if (import.meta.env.VITE_ULBID) {
      params.append("ulbId", import.meta.env.VITE_ULBID);
    }

    return params.toString() ? `${endpoint}?${params.toString()}` : endpoint;
  };

  const fetchEmployees = async () => {
    try {
      setError("");
      const response = await apiClient.get(
        buildQueryUrl(API_ENDPOINTS.employeeList)
      );

      if (response?.success === false) {
        throw new Error(response?.message || "Failed to fetch employees");
      }

      setEmployees(getArrayFromResponse(response));
    } catch (err) {
      console.error("Error fetching employees:", err);
      setEmployees([]);
      setError(err?.message || "Failed to fetch employee list");
    }
  };

  const fetchShifts = async () => {
    try {
      const response = await apiClient.get(
        buildQueryUrl(API_ENDPOINTS.shiftList)
      );

      if (response?.success === false) {
        throw new Error(response?.message || "Failed to fetch shifts");
      }

      setShifts(getArrayFromResponse(response));
    } catch (err) {
      console.error("Error fetching shifts:", err);
      setShifts([]);
      showResponse(
        "error",
        "Error",
        err?.message || "Failed to fetch shift dropdown data"
      );
    }
  };

  const fetchScreenData = async () => {
    try {
      setLoader(true);
      await Promise.all([fetchEmployees(), fetchShifts()]);
    } finally {
      setLoader(false);
    }
  };

  useEffect(() => {
    fetchScreenData();
    // Initial screen load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenAssignModal = (employee) => {
    setSelectedEmployee(employee);
    setIsEditingShift(false);
    reset({ shiftId: "" });
    setShowFormModal(true);
  };

  const handleOpenEditModal = (employee) => {
    setSelectedEmployee(employee);
    setIsEditingShift(true);
    reset({
      shiftId: String(getShiftId(employee) ?? ""),
    });
    setShowFormModal(true);
  };

  const handleCloseFormModal = () => {
    setShowFormModal(false);
    setSelectedEmployee(null);
    setIsEditingShift(false);
    reset({ shiftId: "" });
  };

  const handleSaveShiftMapping = async (formData) => {
    try {
      setLoader(true);

      const employeeId = getEmployeeId(selectedEmployee);
      if (!employeeId) {
        throw new Error("Employee ID not found. Please check the API field mapping.");
      }

      // Change payload keys here if your backend expects different names.
      const payload = {
        employeeId: Number(employeeId),
        shiftId: Number(formData.shiftId),
        userId: user?.userId || null,
        ulbId: Number(import.meta.env.VITE_ULBID) || null,
      };

      const endpoint = isEditingShift
        ? API_ENDPOINTS.updateShift
        : API_ENDPOINTS.assignShift;

      const response = isEditingShift
        ? await apiClient.put(`${endpoint}/${employeeId}`, payload)
        : await apiClient.post(endpoint, payload);

      if (response?.success === false) {
        throw new Error(response?.message || "Unable to save employee shift mapping");
      }

      const successMessage =
        response?.message ||
        (isEditingShift
          ? "Employee shift updated successfully"
          : "Shift assigned to employee successfully");

      handleCloseFormModal();
      await fetchEmployees();
      showResponse("success", "Success", successMessage);
    } catch (err) {
      console.error("Error saving employee shift mapping:", err);
      showResponse(
        "error",
        "Error",
        err?.message || "Something went wrong while saving employee shift mapping"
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
              <i className="bi bi-calendar2-week me-2" aria-hidden="true"></i>
              <span>Employee Shift Mapping ({employees.length})</span>
            </h2>
            <p className="text-muted mb-0">
              View employees and assign or update their shifts
            </p>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="alert alert-danger m-3">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* EMPLOYEE TABLE */}
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th style={{ width: "90px" }}>Sr. No.</th>
                <th>Employee Name</th>
                <th>Area Name</th>
                <th>Shift</th>
                <th style={{ width: "170px" }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {employees.length > 0 ? (
                employees.map((employee, index) => {
                  const assignedShiftId = getShiftId(employee);
                  const matchedShift = shifts.find(
                    (shift) =>
                      String(getShiftOptionId(shift)) === String(assignedShiftId)
                  );
                  const assignedShiftName =
                    getShiftName(employee) ||
                    (matchedShift ? getShiftOptionName(matchedShift) : "");
                  const hasShift =
                    assignedShiftId !== null ||
                    assignedShiftName.trim() !== "";

                  return (
                    <tr key={getEmployeeId(employee) || index}>
                      <td>
                        <strong>{index + 1}</strong>
                      </td>
                      <td>
                        <div className="fw-semibold">
                          {getEmployeeName(employee)}
                        </div>
                      </td>
                      <td>{getEmployeeAreaName(employee)}</td>
                      <td>
                        {hasShift ? (
                          <span className="badge bg-success">
                            {assignedShiftName || "Assigned"}
                          </span>
                        ) : (
                          <span className="text-muted">Not assigned</span>
                        )}
                      </td>
                      <td>
                        {hasShift ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleOpenEditModal(employee)}
                          >
                            <i className="bi bi-pencil-square me-1"></i>
                            Edit Shift
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => handleOpenAssignModal(employee)}
                          >
                            <i className="bi bi-plus-lg me-1"></i>
                            Assign Shift
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" className="text-center text-muted py-5">
                    <div>
                      <i
                        className="bi bi-inbox"
                        style={{ fontSize: "2rem" }}
                      ></i>
                      <div className="mt-2">No employee records found</div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ASSIGN / EDIT SHIFT MODAL */}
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
            style={{ width: "100%", maxWidth: "600px", margin: "1rem" }}
          >
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="bi bi-calendar2-week me-2"></i>
                  {isEditingShift ? "Edit Employee Shift" : "Assign Employee Shift"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleCloseFormModal}
                ></button>
              </div>

              <form onSubmit={handleSubmit(handleSaveShiftMapping)}>
                <div className="modal-body">
                  {selectedEmployee && (
                    <div className="alert alert-light border mb-3">
                      <div className="small text-muted">Employee</div>
                      <div className="fw-semibold">
                        {getEmployeeName(selectedEmployee)}
                      </div>
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label">
                      Shift
                      <span className="text-danger ms-1">*</span>
                    </label>
                    <select
                      className={`form-select ${
                        errors.shiftId ? "is-invalid" : ""
                      }`}
                      {...register("shiftId", {
                        required: "Please select Shift",
                      })}
                    >
                      <option value="">-- Select Shift --</option>
                      {shifts.map((shift, index) => (
                        <option
                          key={getShiftOptionId(shift) || index}
                          value={getShiftOptionId(shift) ?? ""}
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
                        No Shift options available. Please check the Shift API.
                      </small>
                    )}
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={shifts.length === 0}
                  >
                    <i className="bi bi-check-lg me-1"></i>
                    {isEditingShift ? "Update Shift" : "Assign Shift"}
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
