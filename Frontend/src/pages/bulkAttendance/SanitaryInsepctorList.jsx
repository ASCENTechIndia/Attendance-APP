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
 * Update the field mappings in getInspectorId(), getInspectorName(),
 * getInspectorPrabhag(), getPrabhagId(), and getPrabhagName()
 * according to your API response.
 */
const API_ENDPOINTS = {
  inspectorList: "/bulk-attendance/bulkAttendanceSIList-web",
  prabhagList: "/bulk-attendance/prabhagList-dropdown",
  saveInspector: "/bulk-attendance/bulkAttendanceConfigSIIns",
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
const getInspectorId = (item) =>
  item?.id ?? item?.inspectorId ?? item?.NUM_CTPTSANITINSPCTOR_IID;

const getInspectorULBId = (item) => item?.NUM_CTPTSANITINSPCTOR_ULBID;

const getInspectorName = (item) =>
  item?.sanitaryInspectorName ??
  item?.inspectorName ??
  item?.name ??
  item?.VAR_CTPTSANITINSPCTOR_NAME  ??
  "-";

const getInspectorPrabhag = (item) =>
  item?.prabhagName ??
  item?.wardName ??
  item?.VAR_PRABHAG_NAME ??
  item?.prabhag?.name ??
  "-";

const getPrabhagId = (item) =>
  item?.id ?? item?.prabhagId ?? item?.NUM_PRABHAG_ID;

const getPrabhagName = (item) =>
  item?.prabhagName ??
  item?.wardName ??
  item?.name ??
  item?.VAR_PRABHAG_NAME ??
  "-";

const SanitaryInspectorList = () => {
  const { user } = useAuth();
  const { setLoader } = useLoader();

  const [inspectors, setInspectors] = useState([]);
  const [prabhags, setPrabhags] = useState([]);
  const [error, setError] = useState("");

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingInspector, setEditingInspector] = useState(null);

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
  userId: "",
  sanitaryInspectorName: "",
  mobileNo: "",
  prabhagId: "",
  status: "Y",
},
});

  const showResponse = (type, title, message) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    setIsModalOpen(true);
  };

  const fetchInspectors = async () => {
    try {
      setError("");

      const params = new URLSearchParams();
      if (user?.userId) params.append("userId", user.userId);
      if (import.meta.env.VITE_ULBID) {
        params.append("ulbId", import.meta.env.VITE_ULBID);
      }

      const url = params.toString()
        ? `${API_ENDPOINTS.inspectorList}?${params.toString()}`
        : API_ENDPOINTS.inspectorList;

      const response = await apiClient.get(url);

      if (response?.success === false) {
        throw new Error(response?.message || "Failed to fetch sanitary inspectors");
      }

      setInspectors(getArrayFromResponse(response));
    } catch (err) {
      console.error("Error fetching sanitary inspectors:", err);
      setInspectors([]);
      setError(err?.message || "Failed to fetch sanitary inspector list");
    }
  };

  const filteredInspectors = inspectors.filter((inspector) => {
  const search = searchTerm.trim().toLowerCase();

  return (
    String(inspector.VAR_CTPTSANITINSPCTOR_NAME || "")
      .toLowerCase()
      .includes(search) ||

    String(inspector.VAR_CTPTSANITINSPCTOR_ID || "")
      .toLowerCase()
      .includes(search) ||

    String(inspector.NUM_CTPTSANITINSPCTOR_MOBNO || "")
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

  const fetchScreenData = async () => {
    try {
      setLoader(true);
      await Promise.all([fetchInspectors(), fetchPrabhags()]);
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
    setEditingInspector(null);
    reset({
      sanitaryInspectorName: "",
      prabhagId: "",
    });
    setShowFormModal(true);
  };

 const handleOpenEditModal = (inspector) => {
  setEditingInspector(inspector);

 reset({
  userId: inspector.VAR_CTPTSANITINSPCTOR_ID || "",
  sanitaryInspectorName:
    inspector.VAR_CTPTSANITINSPCTOR_NAME || "",
  mobileNo: String(
    inspector.NUM_CTPTSANITINSPCTOR_MOBNO ?? ""
  ),
  prabhagId: String(
    inspector.NUM_CTPTSANITINSPCTOR_WARDID ?? ""
  ),
  status:
    inspector.VAR_CTPTSANITINSPCTOR_FLAG ??
    "Y",
  ulbId:  inspector.NUM_CTPTSANITINSPCTOR_ULBID  
});

  setShowFormModal(true);
};

const handleCloseFormModal = () => {
  setShowFormModal(false);
  setEditingInspector(null);

 reset({
  userId: "",
  sanitaryInspectorName: "",
  mobileNo: "",
  prabhagId: "",
  status: "Y",
});
};

 const handleSaveInspector = async (formData) => {
  try {
    setLoader(true);

    const inspectorId = editingInspector
      ? getInspectorId(editingInspector)
      : null;

    if (editingInspector && inspectorId == null) {
      throw new Error("Sanitary Inspector ID not found");
    }

    const payload = {

      loginUserId : "ADMIN",

      mappingUserId: formData.userId.trim(),

      uniqueId:
        inspectorId == null ? null : Number(inspectorId),

      ulbId: getInspectorULBId(editingInspector) || Number(import.meta.env.VITE_ULBID),

      name: formData.sanitaryInspectorName.trim(),

      mobileNo: Number(formData.mobileNo),

      prabhag: Number(formData.prabhagId) || 1,

      mode: editingInspector ? 2 : 1,

      flag: formData.status,

      ipAddress: null,

      source: "WEB"
    };

    const response = await apiClient.post(
      API_ENDPOINTS.saveInspector,
      payload
    );

    if (response?.success === false) {
      throw new Error(
        response?.message || "Unable to save sanitary inspector"
      );
    }

    handleCloseFormModal();

    await fetchInspectors();

    showResponse(
      "success",
      "Success",
      response?.message ||
        (editingInspector
          ? "Sanitary Inspector updated successfully"
          : "Sanitary Inspector added successfully")
    );

  } catch (err) {
    console.error("Error saving sanitary inspector:", err);

    showResponse(
      "error",
      "Error",
      err?.response?.data?.message ||
        err?.message ||
        "Something went wrong while saving sanitary inspector"
    );
  } finally {
    setLoader(false);
  }
};

  return (
    <Layout>
      <div className="panel">
        {/* HEADER */}
      {/* RESPONSIVE HEADER */}
<div className="panel-header inspector-header">
  <div className="row align-items-center g-3">

    {/* TITLE */}
    <div className="col-12 col-lg-auto">
      <h2 className="h5 mb-1 section-title">
        <i className="bi bi-person-badge me-2" aria-hidden="true"></i>
        Sanitary Inspector List ({filteredInspectors.length})
      </h2>

      <p className="text-muted mb-0">
        View and manage sanitary inspector details
      </p>
    </div>

    {/* SEARCH FIELD */}
    <div className="col-12 col-md">
      <div className="input-group flex-nowrap inspector-search-group">
        <span className="input-group-text bg-white">
          <i className="bi bi-search"></i>
        </span>

        <input
          type="text"
          className="form-control"
          placeholder="Search by name, user ID or mobile number..."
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

    {/* ADD INSPECTOR BUTTON */}
    <div className="col-12 col-md-auto">
      <button
        type="button"
        className="btn btn-primary w-100"
        onClick={handleOpenAddModal}
      >
        <i className="bi bi-plus-lg me-2"></i>
        Add Sanitary Inspector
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
        <th>Sanitary Inspector Name</th>
        <th>User Id</th>
        <th>Prabhag</th>
        <th>Mobile Number</th>
        <th>Status</th>
        <th>Action</th>
      </tr>
    </thead>

    <tbody>
      {filteredInspectors.length > 0 ? (
        filteredInspectors.map((inspector, index) => (
          <tr key={inspector.NUM_CTPTSANITINSPCTOR_IID || index}>
            <td>
              <strong>{index + 1}</strong>
            </td>

            <td>
              <div className="fw-semibold">
                {inspector.VAR_CTPTSANITINSPCTOR_NAME || "-"}
              </div>
            </td>

            <td>
              {inspector.VAR_CTPTSANITINSPCTOR_ID ?? "-"}
            </td>

            <td>
              {inspector.NUM_CTPTSANITINSPCTOR_WARDID ?? "-"}
            </td>

            <td>
              {inspector.NUM_CTPTSANITINSPCTOR_MOBNO ?? "-"}
            </td>

            {/* STATUS BADGE */}
            <td>
              {inspector.VAR_CTPTSANITINSPCTOR_FLAG === "Y" ? (
                <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2">
                  Active
                </span>
              ) : inspector.VAR_CTPTSANITINSPCTOR_FLAG === "N" ? (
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
                onClick={() => handleOpenEditModal(inspector)}
              >
                <i className="bi bi-pencil-square me-1"></i>
                Edit
              </button>
            </td>
          </tr>
        ))
      ) : (
        <tr>
          <td colSpan="7" className="text-center text-muted py-5">
            <div>
              <i
                className="bi bi-inbox"
                style={{ fontSize: "2rem" }}
              ></i>
              <div className="mt-2">
  {searchTerm
    ? "No matching sanitary inspector records found"
    : "No sanitary inspector records found"}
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
                  {editingInspector
                    ? "Edit Sanitary Inspector"
                    : "Add Sanitary Inspector"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleCloseFormModal}
                ></button>
              </div>

              <form onSubmit={handleSubmit(handleSaveInspector)}>
  <div className="modal-body">
    <div className="row g-3">

      {/* SANITARY INSPECTOR NAME */}
      <div className="col-12">
        <label className="form-label">
          Sanitary Inspector Name
          <span className="text-danger ms-1">*</span>
        </label>

        <input
          type="text"
          className={`form-control ${
            errors.sanitaryInspectorName ? "is-invalid" : ""
          }`}
          placeholder="Enter sanitary inspector name"
          {...register("sanitaryInspectorName", {
            required: "Sanitary Inspector Name is required",
            validate: (value) =>
              value.trim().length > 0 ||
              "Sanitary Inspector Name is required",
          })}
        />

        {errors.sanitaryInspectorName && (
          <div className="invalid-feedback">
            {errors.sanitaryInspectorName.message}
          </div>
        )}
      </div>

      {/* USER ID */}
<div className="col-12">
  <label className="form-label">
    User ID
    <span className="text-danger ms-1">*</span>
  </label>

  <input
    type="text"
    readOnly={!!editingInspector}
    className={`form-control ${
      errors.userId ? "is-invalid" : ""
    } ${editingInspector ? "bg-light" : ""}`}
    placeholder="Enter User ID"
    {...register("userId", {
      required: "User ID is required",
      validate: (value) =>
        value.trim().length > 0 || "User ID is required",
    })}
  />

  {errors.userId && (
    <div className="invalid-feedback">
      {errors.userId.message}
    </div>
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
          maxLength="10"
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
      <div className="col-12">
        <label className="form-label">
          Prabhag
          <span className="text-danger ms-1">*</span>
        </label>

        <select
          className={`form-select ${
            errors.prabhagId ? "is-invalid" : ""
          }`}
          {...register("prabhagId", {
            required: "Please select Prabhag",
          })}
        >
          <option value="">-- Select Prabhag --</option>
          {prabhags.map((prabhag) => (
            <option
              key={prabhag.id}
              value={prabhag.id}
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

        {prabhags.length === 0 && (
          <small className="text-muted">
            No Prabhag options available. Please check the Prabhag API.
          </small>
        )}
      </div>

      {/* STATUS DROPDOWN */}
<div className="col-12">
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
    <option value="Y">ACTIVE</option>
    <option value="N">INACTIVE</option>
  </select>

  {errors.status && (
    <div className="invalid-feedback">s
      {errors.status.message}
    </div>
  )}
</div>

    </div>
  </div>

  <div className="modal-footer">
    <button type="submit" className="btn btn-primary">
      <i className="bi bi-check-lg me-1"></i>
      {editingInspector ? "Update" : "Save"}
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

export default SanitaryInspectorList;
