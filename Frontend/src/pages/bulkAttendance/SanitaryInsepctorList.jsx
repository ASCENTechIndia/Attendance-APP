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
  inspectorList: "/sanitary-inspector/list",
  prabhagList: "/prabhag/list",
  addInspector: "/sanitary-inspector/add",
  updateInspector: "/sanitary-inspector/update",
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
  item?.id ?? item?.inspectorId ?? item?.NUM_SANITARY_INSPECTOR_ID;

const getInspectorName = (item) =>
  item?.sanitaryInspectorName ??
  item?.inspectorName ??
  item?.name ??
  item?.VAR_SANITARY_INSPECTOR_NAME ??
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

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      sanitaryInspectorName: "",
      prabhagId: "",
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
      sanitaryInspectorName: getInspectorName(inspector) === "-"
        ? ""
        : getInspectorName(inspector),
      prabhagId: String(
        inspector?.prabhagId ??
        inspector?.NUM_PRABHAG_ID ??
        inspector?.prabhag?.id ??
        ""
      ),
    });
    setShowFormModal(true);
  };

  const handleCloseFormModal = () => {
    setShowFormModal(false);
    setEditingInspector(null);
    reset({
      sanitaryInspectorName: "",
      prabhagId: "",
    });
  };

  const handleSaveInspector = async (formData) => {
    try {
      setLoader(true);

      // Change payload keys here if your backend expects different names.
      const payload = {
        sanitaryInspectorName: formData.sanitaryInspectorName.trim(),
        prabhagId: Number(formData.prabhagId),
        userId: user?.userId || null,
        ulbId: Number(import.meta.env.VITE_ULBID) || null,
      };

      let response;

      if (editingInspector) {
        const inspectorId = getInspectorId(editingInspector);

        if (!inspectorId) {
          throw new Error("Sanitary Inspector ID not found. Please check the API field mapping.");
        }

        response = await apiClient.put(
          `${API_ENDPOINTS.updateInspector}/${inspectorId}`,
          payload
        );
      } else {
        response = await apiClient.post(API_ENDPOINTS.addInspector, payload);
      }

      if (response?.success === false) {
        throw new Error(response?.message || "Unable to save sanitary inspector");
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
        err?.message || "Something went wrong while saving sanitary inspector"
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
              <span>Sanitary Inspector List ({inspectors.length})</span>
            </h2>
            <p className="text-muted mb-0">
              View and manage sanitary inspector details
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenAddModal}
          >
            <i className="bi bi-plus-lg me-2"></i>
            Add Sanitary Inspector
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
                <th>Sanitary Inspector Name</th>
                <th>Prabhag</th>
                <th style={{ width: "140px" }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {inspectors.length > 0 ? (
                inspectors.map((inspector, index) => (
                  <tr key={getInspectorId(inspector) || index}>
                    <td>
                      <strong>{index + 1}</strong>
                    </td>
                    <td>
                      <div className="fw-semibold">
                        {getInspectorName(inspector)}
                      </div>
                    </td>
                    <td>{getInspectorPrabhag(inspector)}</td>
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
                  <td colSpan="4" className="text-center text-muted py-5">
                    <div>
                      <i
                        className="bi bi-inbox"
                        style={{ fontSize: "2rem" }}
                      ></i>
                      <div className="mt-2">
                        No sanitary inspector records found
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
