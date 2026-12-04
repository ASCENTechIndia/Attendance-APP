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
 * Expected prabhag response can use the same structures.
 *
 * Update the field mappings below according to your API response.
 */
const API_ENDPOINTS = {
  supervisorList: "/bulk-attendance/bulkAttendanceSUPList-web",
  prabhagList: "/bulk-attendance/prabhagList-dropdown",
  sanitaryInspectorList: "/bulk-attendance/bulkAttendanceSIList-dropdown",
  saveSupervisor: "/bulk-attendance/bulkAttendanceConfigSUPIns",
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
const getSupervisorId = (item) =>
  item?.id ?? item?.supervisorId ?? item?.NUM_SUPERVISOR_ID;

const getPrabhagId = (item) =>
  item?.id ?? item?.prabhagId ?? item?.NUM_PRABHAG_ID;

const getPrabhagName = (item) =>
  item?.prabhagName ??
  item?.wardName ??
  item?.name ??
  item?.VAR_PRABHAG_NAME ??
  "-";

const SupervisorList = () => {
  const { user } = useAuth();
  const { setLoader } = useLoader();

  const [supervisors, setSupervisors] = useState([]);
  const [prabhags, setPrabhags] = useState([]);
  const [sanitaryInspectors, setSanitaryInspectors] = useState([]);
  const [error, setError] = useState("");

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingSupervisor, setEditingSupervisor] = useState(null);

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
    supervisorName: "",
    supervisorUserId: "",
    mobileNo: "",
    prabhagId: "",
    sanitaryInspectorId: "",
    status: "A",
  },
});

  const showResponse = (type, title, message) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    setIsModalOpen(true);
  };

 const fetchSupervisors = async () => {
  try {
    setError("");

    const response = await apiClient.get(API_ENDPOINTS.supervisorList);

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

const filteredSupervisors = supervisors.filter((supervisor) => {
  const search = searchTerm.trim().toLowerCase();

  return (
    String(supervisor.VAR_CTPTSUPERVISOR_NAME || "")
      .toLowerCase()
      .includes(search) ||

    String(supervisor.NUM_CTPTSUPERVISOR_MOBNO || "")
      .toLowerCase()
      .includes(search) ||

    String(supervisor.VAR_CTPTSUPERVISOR_USERID || "")
      .toLowerCase()
      .includes(search) ||

    String(supervisor.VAR_CTPTSANITINSPCTOR_NAME || "")
      .toLowerCase()
      .includes(search)
  );
});



  const fetchPrabhags = async () => {
    try {
      const params = new URLSearchParams();
      if (user?.userId) params.append("userId", user.userId);
      if (import.meta.env.VITE_ULBID) {
        params.append("ulbId", import.meta.env.VITE_ULBID);
      }

      const url = params.toString()
        ? `${API_ENDPOINTS.prabhagList}?${params.toString()}`
        : API_ENDPOINTS.prabhagList;

      const response = await apiClient.get(url);

      if (response?.success === false) {
        throw new Error(response?.message || "Failed to fetch prabhag list");
      }

      setPrabhags(getArrayFromResponse(response));
    } catch (err) {
      console.error("Error fetching prabhag list:", err);
      setPrabhags([]);
      showResponse(
        "error",
        "Error",
        err?.message || "Failed to fetch prabhag dropdown data"
      );
    }
  };

  const fetchSanitaryInspectors = async () => {
  try {
    const response = await apiClient.get(
      API_ENDPOINTS.sanitaryInspectorList
    );

    if (response?.success === false) {
      throw new Error(
        response?.message || "Failed to fetch supervisor list"
      );
    }

    setSanitaryInspectors(getArrayFromResponse(response));
  } catch (err) {
    console.error("Error fetching supervisors:", err);

    setSanitaryInspectors([]);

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
      await Promise.all([fetchSupervisors(), fetchPrabhags(), fetchSanitaryInspectors()]);
    } finally {
      setLoader(false);
    }
  };

  useEffect(() => {
    fetchScreenData();
  }, []);

const handleOpenAddModal = () => {
  setEditingSupervisor(null);

  reset({
    supervisorName: "",
    supervisorUserId: "",
    mobileNo: "",
    prabhagId: "",
    sanitaryInspectorId: "",
    status: "A",
  });

  setShowFormModal(true);
};;

const handleOpenEditModal = (supervisor) => {
  setEditingSupervisor(supervisor);

  reset({
    supervisorName: supervisor.VAR_CTPTSUPERVISOR_NAME || "",

    supervisorUserId:
      supervisor.VAR_CTPTSUPERVISOR_USERID || "",

    mobileNo: String(
      supervisor.NUM_CTPTSUPERVISOR_MOBNO ?? ""
    ),

    prabhagId: String(
      supervisor.NUM_CTPTSUPERVISOR_WARDID ?? ""
    ),

    sanitaryInspectorId: String(
      supervisor.NUM_CTPTSANITINSPCTOR_IID ?? ""
    ),

    status: supervisor.VAR_CTPTSUPERVISOR_FLAG || "A",
  });

  setShowFormModal(true);
};
const handleCloseFormModal = () => {
  setShowFormModal(false);
  setEditingSupervisor(null);

  reset({
    supervisorName: "",
    supervisorUserId: "",
    mobileNo: "",
    prabhagId: "",
    sanitaryInspectorId: "",
    status: "A",
  });
};

 const handleSaveSupervisor = async (formData) => {
  try {
    setLoader(true);

    const payload = {
      loginUserId: user?.userId || "ADMIN",
      mappingUserId: formData.supervisorUserId.trim(),
      uniqueId: editingSupervisor
        ? Number(editingSupervisor.NUM_CTPTSUPERVISOR_ID)
        : null,
      siId: Number(formData.sanitaryInspectorId),
      ulbId: Number(import.meta.env.VITE_ULBID),
      name: formData.supervisorName.trim(),
      mobileNo: Number(formData.mobileNo),
      prabhag: Number(formData.prabhagId),
      mode: editingSupervisor ? 2 : 1,
      flag: formData.status,
      ipAddress: null,
      source: "WEB",
    };

    const response = await apiClient.post(
      API_ENDPOINTS.saveSupervisor,
      payload
    );

    if (response?.success === false) {
      throw new Error(
        response?.message || "Unable to save supervisor"
      );
    }

    handleCloseFormModal();
    await fetchSupervisors();

    showResponse(
      "success",
      "Success",
      response?.message ||
        (editingSupervisor
          ? "Supervisor updated successfully"
          : "Supervisor added successfully")
    );
  } catch (err) {
    console.error("Error saving supervisor:", err);

    showResponse(
      "error",
      "Error",
      err?.message || "Something went wrong while saving supervisor"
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
{/* RESPONSIVE HEADER */}
<div className="panel-header supervisor-header">
  <div className="row align-items-center g-3">

    {/* TITLE */}
    <div className="col-12 col-lg-auto">
      <h2 className="h5 mb-1 section-title">
        <i className="bi bi-person-badge me-2" aria-hidden="true"></i>
        Supervisor List ({filteredSupervisors.length})
      </h2>

      <p className="text-muted mb-0">
        View and manage sanitary supervisor details
      </p>
    </div>

    {/* SEARCH FIELD */}
    <div className="col-12 col-md">
      <div className="input-group flex-nowrap supervisor-search-group">
        <span className="input-group-text bg-white">
          <i className="bi bi-search"></i>
        </span>

        <input
          type="text"
          className="form-control"
          placeholder="Search by supervisor, user ID, mobile or inspector..."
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

    {/* ADD SUPERVISOR BUTTON */}
    <div className="col-12 col-md-auto">
      <button
        type="button"
        className="btn btn-primary w-100"
        onClick={handleOpenAddModal}
      >
        <i className="bi bi-plus-lg me-2"></i>
        Add Supervisor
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
                <th style={{ width: "80px" }}>Sr. No.</th>
                <th>Supervisor Name</th>
                <th>User ID</th>
                <th>Sanitary Inspector</th>
                <th>Prabhag</th>
                <th>Mobile Number</th>
                <th>Status</th>
                <th style={{ width: "140px" }}>Action</th>
              </tr>
            </thead>

            <tbody>
  {filteredSupervisors.length > 0 ? (
    filteredSupervisors.map((supervisor, index) => (
      <tr
        key={supervisor.NUM_CTPTSUPERVISOR_ID || index}
      >
        <td>
          <strong>{index + 1}</strong>
        </td>

        <td>
          <div className="fw-semibold">
            {supervisor.VAR_CTPTSUPERVISOR_NAME || "-"}
          </div>
        </td>
        
        <td>
          {supervisor.VAR_CTPTSUPERVISOR_USERID || "-"}
        </td>

        <td>
          {supervisor.VAR_CTPTSANITINSPCTOR_NAME || "-"}
        </td>

        <td>
          {supervisor.NUM_CTPTSUPERVISOR_WARDID ?? "-"}
        </td>

        <td>
          {supervisor.NUM_CTPTSUPERVISOR_MOBNO ?? "-"}
        </td>

        <td>
              {supervisor.VAR_CTPTSUPERVISOR_FLAG === "A" ? (
                <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2">
                  Active
                </span>
              ) : supervisor.VAR_CTPTSUPERVISOR_FLAG === "I" ? (
                <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-3 py-2">
                  Inactive
                </span>
              ) : (
                <span className="badge bg-secondary-subtle text-secondary border px-3 py-2">
                  Unknown
                </span>
              )}
            </td>

        <td>
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            onClick={() => handleOpenEditModal(supervisor)}
          >
            <i className="bi bi-pencil-square me-1"></i>
            Edit
          </button>
        </td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan="8" className="text-center text-muted py-5">
        <div>
          <i
            className="bi bi-inbox"
            style={{ fontSize: "2rem" }}
          ></i>
          <div className="mt-2">
            {searchTerm
  ? "No matching supervisor records found"
  : "No supervisor records found"}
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
                  <i className="bi bi-person-badge me-2"></i>
                  {editingSupervisor
                    ? "Edit Supervisor"
                    : "Add Supervisor"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleCloseFormModal}
                ></button>
              </div>

              <form onSubmit={handleSubmit(handleSaveSupervisor)}>
                <div className="modal-body">
                  <div className="row g-3">
                    {/* SUPERVISOR NAME */}
                    <div className="col-12">
                      <label className="form-label">
                        Supervisor Name
                        <span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${
                          errors.supervisorName ? "is-invalid" : ""
                        }`}
                        placeholder="Enter supervisor name"
                        {...register("supervisorName", {
                          required: "Supervisor Name is required",
                          validate: (value) =>
                            value.trim().length > 0 ||
                            "Supervisor Name is required",
                        })}
                      />
                      {errors.supervisorName && (
                        <div className="invalid-feedback">
                          {errors.supervisorName.message}
                        </div>
                      )}
                    </div>

                    {/* SUPERVISOR USER ID */}
<div className="col-12">
  <label className="form-label">
    Supervisor User ID
    <span className="text-danger ms-1">*</span>
  </label>

  <input
    type="text"
    readOnly={editingSupervisor}
    className={`form-control ${
      errors.supervisorUserId ? "is-invalid" : ""
    } ${editingSupervisor ? "bg-light" : ""}`}
    placeholder="Enter supervisor user ID"
    {...register("supervisorUserId", {
      required: "Supervisor User ID is required",
    })}
  />

  {errors.supervisorUserId && (
    <div className="invalid-feedback">
      {errors.supervisorUserId.message}
    </div>
  )}
</div>

                    {/* SANITARY INSPECTOR DROPDOWN */}
                    <div className="col-12">
  <label className="form-label">
    Sanitary Inspector
    <span className="text-danger ms-1">*</span>
  </label>

  <select
    className={`form-select ${
      errors.sanitaryInspectorId ? "is-invalid" : ""
    }`}
    {...register("sanitaryInspectorId", {
      required: "Please select Supervisor",
    })}
  >
    <option value="">-- Select Sanitary Inspector --</option>

    {sanitaryInspectors.map((inspector) => (
      <option
        key={inspector.NUM_CTPTSANITINSPCTOR_IID}
        value={inspector.NUM_CTPTSANITINSPCTOR_IID}
      >
        {inspector.VAR_CTPTSANITINSPCTOR_NAME}
      </option>
    ))}
  </select>

  {errors.sanitaryInspectorId && (
    <div className="invalid-feedback">
      {errors.sanitaryInspectorId.message}
    </div>
  )}

  {sanitaryInspectors.length === 0 && (
    <small className="text-muted">
      No Supervisor options available.
    </small>
  )}
</div>

                    {/* MOBILE NUMBER */}
<div className="col-12">
  <label className="form-label">
    Mobile Number
    <span className="text-danger ms-1">*</span>
  </label>

  <input
    type="tel"
    maxLength={10}
    className={`form-control ${
      errors.mobileNo ? "is-invalid" : ""
    }`}
    placeholder="Enter 10 digit mobile number"
    {...register("mobileNo", {
      required: "Mobile Number is required",
      pattern: {
        value: /^[6-9]\d{9}$/,
        message: "Please enter a valid 10 digit mobile number",
      },
    })}
  />

  {errors.mobileNo && (
    <div className="invalid-feedback">
      {errors.mobileNo.message}
    </div>
  )}
</div>

                    {/* PRABHAG DROPDOWN */}
                    <div className="row g-3">

  {/* PRABHAG DROPDOWN */}
  <div className="col-12 col-md-6">
    <label className="form-label">
      Prabhag
      <span className="text-danger ms-1">*</span>
    </label>

  <select
  disabled={editingSupervisor}
  className={`form-select ${
    errors.prabhagId ? "is-invalid" : ""
  }`}
  {...register("prabhagId", {
    required: "Please select Prabhag",
  })}
>
  <option value="">-- Select Prabhag --</option>

  {prabhags.map((prabhag, index) => (
    <option
      key={prabhag.id || index}
      value={prabhag.id ?? ""}
    >
      {prabhag.name}
    </option>
  ))}
</select>

    {errors.prabhagId && (
      <div className="invalid-feedback">
        {errors.prabhagId.message}
      </div>
    )}

    {/* {prabhags.length === 0 && (
      <small className="text-muted">
        No Prabhag options available. Please check the Prabhag API.
      </small>
    )} */}
  </div>

  {/* STATUS DROPDOWN */}
  <div className="col-12 col-md-6">
    <label className="form-label">
      Status
      <span className="text-danger ms-1">*</span>
    </label>

    <select
      className={`form-select ${
        errors.status ? "is-invalid" : ""
      }`}
      {...register("status", {
        required: "Please select status",
      })}
    >
      <option value="A">ACTIVE</option>
      <option value="I">INACTIVE</option>
    </select>

    {errors.status && (
      <div className="invalid-feedback">
        {errors.status.message}
      </div>
    )}
  </div>

</div>

                  </div>
                </div>

                <div className="modal-footer">
                  <button type="submit" className="btn btn-primary">
                    <i className="bi bi-check-lg me-1"></i>
                    {editingSupervisor ? "Update" : "Save"}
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

export default SupervisorList;
