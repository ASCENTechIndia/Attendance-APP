import Layout from "../../components/Layout";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import apiClient from "../../services/apiClient";
import { useLoader } from "../../context/LoaderContext";
import ResponseModal from "../../components/ResponseModal";
import { useAuth } from "../../context/AuthContext";

/*
 * Replace these API URLs with your actual endpoints.
 * Expected list response can be:
 *   { success: true, data: [...] }
 *   { success: true, data: { data: [...] } }
 *
 * Expected supervisor response can use the same structures.
 *
 * Update the field mappings below according to your API response.
 */
const API_ENDPOINTS = {
  employeeList: "/employee/list",
  supervisorList: "/supervisor/list",
  addEmployee: "/employee/add",
  updateEmployee: "/employee/update",
};

const getArrayFromResponse = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.records)) return payload.records;
  return [];
};

// Adjust these mappings to match your backend fields.
const getEmployeeId = (item) =>
  item?.id ?? item?.employeeId ?? item?.NUM_EMPLOYEE_ID;

const getEmployeeName = (item) =>
  item?.employeeName ??
  item?.name ??
  item?.VAR_EMPLOYEE_NAME ??
  "-";

const getEmployeeAreaName = (item) =>
  item?.areaName ??
  item?.area ??
  item?.VAR_AREA_NAME ??
  "-";

const getEmployeeSupervisor = (item) =>
  item?.supervisorName ??
  item?.supervisor?.name ??
  item?.VAR_SUPERVISOR_NAME ??
  "-";

const getSupervisorId = (item) =>
  item?.id ?? item?.supervisorId ?? item?.NUM_SUPERVISOR_ID;

const getSupervisorName = (item) =>
  item?.supervisorName ??
  item?.name ??
  item?.VAR_SUPERVISOR_NAME ??
  "-";

const EmployeeList = () => {
  const { user } = useAuth();
  const { setLoader } = useLoader();

  const [employees, setEmployees] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [error, setError] = useState("");

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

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
      employeeName: "",
      areaName: "",
      supervisorId: "",
    },
  });

  const showResponse = (type, title, message) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    setIsModalOpen(true);
  };

  const fetchEmployees = async () => {
    try {
      setError("");

      const params = new URLSearchParams();
      if (user?.userId) params.append("userId", user.userId);
      if (import.meta.env.VITE_ULBID) {
        params.append("ulbId", import.meta.env.VITE_ULBID);
      }

      const url = params.toString()
        ? `${API_ENDPOINTS.employeeList}?${params.toString()}`
        : API_ENDPOINTS.employeeList;

      const response = await apiClient.get(url);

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

  const fetchSupervisors = async () => {
    try {
      const params = new URLSearchParams();
      if (user?.userId) params.append("userId", user.userId);
      if (import.meta.env.VITE_ULBID) {
        params.append("ulbId", import.meta.env.VITE_ULBID);
      }

      const url = params.toString()
        ? `${API_ENDPOINTS.supervisorList}?${params.toString()}`
        : API_ENDPOINTS.supervisorList;

      const response = await apiClient.get(url);

      if (response?.success === false) {
        throw new Error(response?.message || "Failed to fetch supervisor list");
      }

      setSupervisors(getArrayFromResponse(response));
    } catch (err) {
      console.error("Error fetching supervisors:", err);
      setSupervisors([]);
      showResponse(
        "error",
        "Error",
        err?.message || "Failed to fetch supervisor dropdown data"
      );
    }
  };

  const fetchScreenData = async () => {
    try {
      setLoader(true);
      await Promise.all([fetchEmployees(), fetchSupervisors()]);
    } finally {
      setLoader(false);
    }
  };

  useEffect(() => {
    fetchScreenData();
    // Initial screen load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenAddModal = () => {
    setEditingEmployee(null);
    reset({
      employeeName: "",
      areaName: "",
      supervisorId: "",
    });
    setShowFormModal(true);
  };

  const handleOpenEditModal = (employee) => {
    setEditingEmployee(employee);
    reset({
      employeeName:
        getEmployeeName(employee) === "-" ? "" : getEmployeeName(employee),
      areaName:
        getEmployeeAreaName(employee) === "-" ? "" : getEmployeeAreaName(employee),
      supervisorId: String(
        employee?.supervisorId ??
        employee?.NUM_SUPERVISOR_ID ??
        employee?.supervisor?.id ??
        ""
      ),
    });
    setShowFormModal(true);
  };

  const handleCloseFormModal = () => {
    setShowFormModal(false);
    setEditingEmployee(null);
    reset({
      employeeName: "",
      areaName: "",
      supervisorId: "",
    });
  };

  const handleSaveEmployee = async (formData) => {
    try {
      setLoader(true);

      // Change payload keys here if your backend expects different names.
      const payload = {
        employeeName: formData.employeeName.trim(),
        areaName: formData.areaName.trim(),
        supervisorId: Number(formData.supervisorId),
        userId: user?.userId || null,
        ulbId: Number(import.meta.env.VITE_ULBID) || null,
      };

      let response;

      if (editingEmployee) {
        const employeeId = getEmployeeId(editingEmployee);

        if (!employeeId) {
          throw new Error("Employee ID not found. Please check the API field mapping.");
        }

        response = await apiClient.put(
          `${API_ENDPOINTS.updateEmployee}/${employeeId}`,
          payload
        );
      } else {
        response = await apiClient.post(API_ENDPOINTS.addEmployee, payload);
      }

      if (response?.success === false) {
        throw new Error(response?.message || "Unable to save employee");
      }

      handleCloseFormModal();
      await fetchEmployees();

      showResponse(
        "success",
        "Success",
        response?.message ||
          (editingEmployee
            ? "Employee updated successfully"
            : "Employee added successfully")
      );
    } catch (err) {
      console.error("Error saving employee:", err);
      showResponse(
        "error",
        "Error",
        err?.message || "Something went wrong while saving employee"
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
              <i className="bi bi-people me-2" aria-hidden="true"></i>
              <span>Employee List ({employees.length})</span>
            </h2>
            <p className="text-muted mb-0">
              View and manage employee details
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenAddModal}
          >
            <i className="bi bi-plus-lg me-2"></i>
            Add Employee
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="alert alert-danger m-3">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* TABLE */}
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th style={{ width: "100px" }}>Sr. No.</th>
                <th>Employee Name</th>
                <th>Area Name</th>
                <th>Supervisor</th>
                <th style={{ width: "140px" }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {employees.length > 0 ? (
                employees.map((employee, index) => (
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
                    <td>{getEmployeeSupervisor(employee)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => handleOpenEditModal(employee)}
                      >
                        <i className="bi bi-pencil-square me-1"></i>
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center text-muted py-5">
                    <div>
                      <i
                        className="bi bi-inbox"
                        style={{ fontSize: "2rem" }}
                      ></i>
                      <div className="mt-2">
                        No employee records found
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}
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
                  <i className="bi bi-people me-2"></i>
                  {editingEmployee
                    ? "Edit Employee"
                    : "Add Employee"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleCloseFormModal}
                ></button>
              </div>

              <form onSubmit={handleSubmit(handleSaveEmployee)}>
                <div className="modal-body">
                  <div className="row g-3">
                    {/* SUPERVISOR NAME */}
                    <div className="col-12">
                      <label className="form-label">
                        Employee Name
                        <span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${
                          errors.employeeName ? "is-invalid" : ""
                        }`}
                        placeholder="Enter employee name"
                        {...register("employeeName", {
                          required: "Employee Name is required",
                          validate: (value) =>
                            value.trim().length > 0 ||
                            "Employee Name is required",
                        })}
                      />
                      {errors.employeeName && (
                        <div className="invalid-feedback">
                          {errors.employeeName.message}
                        </div>
                      )}
                    </div>

                    {/* AREA NAME */}
                    <div className="col-12">
                      <label className="form-label">
                        Area Name
                        <span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${
                          errors.areaName ? "is-invalid" : ""
                        }`}
                        placeholder="Enter area name"
                        {...register("areaName", {
                          required: "Area Name is required",
                          validate: (value) =>
                            value.trim().length > 0 || "Area Name is required",
                        })}
                      />
                      {errors.areaName && (
                        <div className="invalid-feedback">
                          {errors.areaName.message}
                        </div>
                      )}
                    </div>

                    {/* SUPERVISOR DROPDOWN */}
                    <div className="col-12">
                      <label className="form-label">
                        Supervisor
                        <span className="text-danger ms-1">*</span>
                      </label>
                      <select
                        className={`form-select ${
                          errors.supervisorId ? "is-invalid" : ""
                        }`}
                        {...register("supervisorId", {
                          required: "Please select Supervisor",
                        })}
                      >
                        <option value="">-- Select Supervisor --</option>
                        {supervisors.map((supervisor, index) => (
                          <option
                            key={getSupervisorId(supervisor) || index}
                            value={getSupervisorId(supervisor) ?? ""}
                          >
                            {getSupervisorName(supervisor)}
                          </option>
                        ))}
                      </select>
                      {errors.supervisorId && (
                        <div className="invalid-feedback">
                          {errors.supervisorId.message}
                        </div>
                      )}
                      {supervisors.length === 0 && (
                        <small className="text-muted">
                          No Supervisor options available. Please check the Supervisor API.
                        </small>
                      )}
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button type="submit" className="btn btn-primary">
                    <i className="bi bi-check-lg me-1"></i>
                    {editingEmployee ? "Update" : "Save"}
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

export default EmployeeList;
