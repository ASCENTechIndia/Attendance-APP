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
  supervisorList: "/supervisor/list",
  prabhagList: "/prabhag/list",
  sanitaryInspectorList: "/sanitary-inspector/list",
  addSupervisor: "/supervisor/add",
  updateSupervisor: "/supervisor/update",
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

const getSupervisorName = (item) =>
  item?.supervisorName ??
  item?.name ??
  item?.VAR_SUPERVISOR_NAME ??
  "-";

const getSupervisorPrabhag = (item) =>
  item?.prabhagName ??
  item?.wardName ??
  item?.VAR_PRABHAG_NAME ??
  item?.prabhag?.name ??
  "-";

const getSanitaryInspectorId = (item) =>
  item?.id ?? item?.inspectorId ?? item?.sanitaryInspectorId ?? item?.NUM_SANITARY_INSPECTOR_ID;

const getSanitaryInspectorName = (item) =>
  item?.sanitaryInspectorName ??
  item?.inspectorName ??
  item?.name ??
  item?.VAR_SANITARY_INSPECTOR_NAME ??
  "-";

const getSupervisorSanitaryInspector = (item) =>
  item?.sanitaryInspectorName ??
  item?.inspectorName ??
  item?.sanitaryInspector?.name ??
  item?.VAR_SANITARY_INSPECTOR_NAME ??
  "-";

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

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      supervisorName: "",
      prabhagId: "",
      sanitaryInspectorId: "",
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
        throw new Error(response?.message || "Failed to fetch supervisors");
      }

      setSupervisors(getArrayFromResponse(response));
    } catch (err) {
      console.error("Error fetching supervisors:", err);
      setSupervisors([]);
      setError(err?.message || "Failed to fetch supervisor list");
    }
  };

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
      const params = new URLSearchParams();
      if (user?.userId) params.append("userId", user.userId);
      if (import.meta.env.VITE_ULBID) {
        params.append("ulbId", import.meta.env.VITE_ULBID);
      }

      const url = params.toString()
        ? `${API_ENDPOINTS.sanitaryInspectorList}?${params.toString()}`
        : API_ENDPOINTS.sanitaryInspectorList;

      const response = await apiClient.get(url);

      if (response?.success === false) {
        throw new Error(response?.message || "Failed to fetch sanitary inspector list");
      }

      setSanitaryInspectors(getArrayFromResponse(response));
    } catch (err) {
      console.error("Error fetching sanitary inspectors:", err);
      setSanitaryInspectors([]);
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
      await Promise.all([fetchSupervisors(), fetchPrabhags(), fetchSanitaryInspectors()]);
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
    setEditingSupervisor(null);
    reset({
      supervisorName: "",
      prabhagId: "",
      sanitaryInspectorId: "",
    });
    setShowFormModal(true);
  };

  const handleOpenEditModal = (supervisor) => {
    setEditingSupervisor(supervisor);
    reset({
      supervisorName: getSupervisorName(supervisor) === "-"
        ? ""
        : getSupervisorName(supervisor),
      prabhagId: String(
        supervisor?.prabhagId ??
        supervisor?.NUM_PRABHAG_ID ??
        supervisor?.prabhag?.id ??
        ""
      ),
      sanitaryInspectorId: String(
        supervisor?.sanitaryInspectorId ??
        supervisor?.inspectorId ??
        supervisor?.NUM_SANITARY_INSPECTOR_ID ??
        supervisor?.sanitaryInspector?.id ??
        ""
      ),
    });
    setShowFormModal(true);
  };

  const handleCloseFormModal = () => {
    setShowFormModal(false);
    setEditingSupervisor(null);
    reset({
      supervisorName: "",
      prabhagId: "",
      sanitaryInspectorId: "",
    });
  };

  const handleSaveSupervisor = async (formData) => {
    try {
      setLoader(true);

      // Change payload keys here if your backend expects different names.
      const payload = {
        supervisorName: formData.supervisorName.trim(),
        prabhagId: Number(formData.prabhagId),
        sanitaryInspectorId: Number(formData.sanitaryInspectorId),
        userId: user?.userId || null,
        ulbId: Number(import.meta.env.VITE_ULBID) || null,
      };

      let response;

      if (editingSupervisor) {
        const supervisorId = getSupervisorId(editingSupervisor);

        if (!supervisorId) {
          throw new Error("Supervisor ID not found. Please check the API field mapping.");
        }

        response = await apiClient.put(
          `${API_ENDPOINTS.updateSupervisor}/${supervisorId}`,
          payload
        );
      } else {
        response = await apiClient.post(API_ENDPOINTS.addSupervisor, payload);
      }

      if (response?.success === false) {
        throw new Error(response?.message || "Unable to save sanitary supervisor");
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
        <div className="panel-header d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <h2 className="h5 mb-1 section-title">
              <i className="bi bi-person-badge me-2" aria-hidden="true"></i>
              <span>Supervisor List ({supervisors.length})</span>
            </h2>
            <p className="text-muted mb-0">
              View and manage sanitary supervisor details
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenAddModal}
          >
            <i className="bi bi-plus-lg me-2"></i>
            Add Supervisor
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
                <th>Supervisor Name</th>
                <th>Sanitary Inspector</th>
                <th>Prabhag</th>
                <th style={{ width: "140px" }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {supervisors.length > 0 ? (
                supervisors.map((supervisor, index) => (
                  <tr key={getSupervisorId(supervisor) || index}>
                    <td>
                      <strong>{index + 1}</strong>
                    </td>
                    <td>
                      <div className="fw-semibold">
                        {getSupervisorName(supervisor)}
                      </div>
                    </td>
                    <td>{getSupervisorSanitaryInspector(supervisor)}</td>
                    <td>{getSupervisorPrabhag(supervisor)}</td>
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
                  <td colSpan="5" className="text-center text-muted py-5">
                    <div>
                      <i
                        className="bi bi-inbox"
                        style={{ fontSize: "2rem" }}
                      ></i>
                      <div className="mt-2">
                        No supervisor records found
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
                          required: "Please select Sanitary Inspector",
                        })}
                      >
                        <option value="">-- Select Sanitary Inspector --</option>
                        {sanitaryInspectors.map((inspector, index) => (
                          <option
                            key={getSanitaryInspectorId(inspector) || index}
                            value={getSanitaryInspectorId(inspector) ?? ""}
                          >
                            {getSanitaryInspectorName(inspector)}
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
                          No Sanitary Inspector options available. Please check the Sanitary Inspector API.
                        </small>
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
                        {prabhags.map((prabhag, index) => (
                          <option
                            key={getPrabhagId(prabhag) || index}
                            value={getPrabhagId(prabhag) ?? ""}
                          >
                            {getPrabhagName(prabhag)}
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
