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
  employeeList: "/bulk-attendance/bulkAttendanceEMPList-web",
  supervisorList: "/bulk-attendance/bulkAttendanceSUPList-dropdown",
  saveEmployee: "/bulk-attendance/bulkAttendanceConfigEMPIns",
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
  item?.NUM_CTPTEMP_ID;


const getSupervisorId = (supervisor) =>
  supervisor?.NUM_CTPTSANITINSPCTOR_IID;

const getSupervisorName = (supervisor) =>
  supervisor?.VAR_CTPTSANITINSPCTOR_NAME || "-";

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

  const [searchTerm, setSearchTerm] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
  employeeName: "",
  employeeUserId: "",
  areaName: "",
  supervisorId: "",
  prabhag: "",
  status: "A",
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

    const response = await apiClient.get(API_ENDPOINTS.employeeList);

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

const filteredEmployees = employees.filter((employee) => {
  const search = searchTerm.trim().toLowerCase();

  return (
    String(employee.EMP_NAME || "").toLowerCase().includes(search) ||
    String(employee.NUM_CTPTEMP_ID || "").toLowerCase().includes(search) ||
    String(employee.EMP_AREA || "").toLowerCase().includes(search) ||
    String(employee.VAR_CTPTSUPERVISOR_NAME || "")
      .toLowerCase()
      .includes(search)
  );
});

const fetchSupervisors = async () => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.supervisorList);

    if (response?.success === false) {
      throw new Error(
        response?.message || "Failed to fetch sanitary inspector list"
      );
    }

    setSupervisors(getArrayFromResponse(response));
  } catch (err) {
    console.error("Error fetching sanitary inspectors:", err);
    setSupervisors([]);

    showResponse(
      "error",
      "Error",
      err?.message || "Failed to fetch sanitary inspector dropdown data"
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
    employeeUserId: "",
    areaName: "",
    supervisorId: "",
    prabhag: "",
    status: "A",
  });

  setShowFormModal(true);
};

 const handleOpenEditModal = (employee) => {
  setEditingEmployee(employee);

  reset({
    employeeName: employee.EMP_NAME || "",
    employeeUserId: employee.NUM_CTPTEMP_ID || "",
    areaName: employee.EMP_AREA || "",
    supervisorId: String(
      employee.NUM_CTPTSUPERVISOR_ID ?? ""
    ),
    prabhag: String(employee.NUM_CTPTEMP_PRABHAG ?? ""),
    status: employee.VAR_CTPTEMP_FLAG || "A",
  });

  setShowFormModal(true);
};

 const handleCloseFormModal = () => {
  setShowFormModal(false);
  setEditingEmployee(null);

  reset({
    employeeName: "",
    employeeUserId: "",
    areaName: "",
    supervisorId: "",
    prabhag: "",
    status: "A",
  });
};

  const handleSaveEmployee = async (formData) => {
  try {
    setLoader(true);

    const payload = {
      loginUserId: user?.userId || "ADMIN",
      mappingUserId: null,

      uniqueId: editingEmployee
        ? Number(editingEmployee.NUM_CTPTEMP_ID)
        : null,

      supId: Number(formData.supervisorId),
      ulbId: Number(import.meta.env.VITE_ULBID),

      name: formData.employeeName.trim(),
      mobileNo: Number(formData.mobileNo),
      area: formData.areaName.trim(),
      prabhag: Number(formData.prabhag),

      mode: editingEmployee ? 2 : 1,
      flag: formData.status,

      ipAddress: null,
      source: "WEB",
    };

    const response = await apiClient.post(
      API_ENDPOINTS.saveEmployee,
      payload
    );

    if (response?.success === false) {
      throw new Error(
        response?.message || "Unable to save employee"
      );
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
        {/* HEADER */}
<div className="panel-header employee-header">
  <div className="row align-items-center g-3">

    {/* TITLE */}
    <div className="col-12 col-lg-auto">
      <h2 className="h5 mb-1 section-title">
        <i className="bi bi-people me-2" aria-hidden="true"></i>
        Employee List ({filteredEmployees.length})
      </h2>

      <p className="text-muted mb-0">
        View and manage employee details
      </p>
    </div>

    {/* SEARCH FIELD */}
    <div className="col-12 col-md">
      <div className="input-group flex-nowrap employee-search-group">
        <span className="input-group-text bg-white">
          <i className="bi bi-search"></i>
        </span>

        <input
          type="text"
          className="form-control"
          placeholder="Search by employee, ID, area or supervisor..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        {searchTerm && (
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => setSearchTerm("")}
            title="Clear search"
          >
            <i className="bi bi-x-lg"></i>
          </button>
        )}
      </div>
    </div>

    {/* ADD EMPLOYEE BUTTON */}
    <div className="col-12 col-md-auto">
      <button
        type="button"
        className="btn btn-primary w-100"
        onClick={handleOpenAddModal}
      >
        <i className="bi bi-plus-lg me-2"></i>
        Add Employee
      </button>
    </div>

  </div>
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
              <th>Ward</th>
              <th style={{ width: "140px" }}>Action</th>
            </tr>
          </thead>

           <tbody>
  {filteredEmployees.length > 0 ? (
    filteredEmployees.map((employee, index) => (
      <tr key={employee.NUM_CTPTEMP_ID || index}>
        <td>
          <strong>{index + 1}</strong>
        </td>

        <td>
          <div className="fw-semibold">
            {employee.EMP_NAME || "-"}
          </div>
        </td>

        <td>
          {employee.EMP_AREA || "-"}
        </td>

        <td>
          {employee.VAR_CTPTSUPERVISOR_NAME || "-"}
        </td>

        <td>
          {employee.NUM_CTPTSANITINSPCTOR_WARDID}
        </td>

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
           {searchTerm
  ? "No matching employee records found"
  : "No employee records found"}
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
                        readOnly={!!editingEmployee}
                        className={`form-control ${
                          errors.areaName ? "is-invalid" : ""
                        } ${editingEmployee ? "bg-light" : ""}`}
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
    Sanitary Inspector
    <span className="text-danger ms-1">*</span>
  </label>

  <select
    className={`form-select ${
      errors.supervisorId ? "is-invalid" : ""
    }`}
    {...register("supervisorId", {
      required: "Please select Sanitary Inspector",
    })}
  >
    <option value="">-- Select Sanitary Inspector --</option>

    {supervisors.map((supervisor) => (
      <option
        key={supervisor.NUM_CTPTSUPERVISOR_ID}
        value={supervisor.NUM_CTPTSUPERVISOR_ID}
      >
        {supervisor.VAR_CTPTSUPERVISOR_NAME}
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
      No Sanitary Inspector options available.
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
