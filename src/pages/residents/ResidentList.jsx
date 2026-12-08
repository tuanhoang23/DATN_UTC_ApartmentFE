import React, { useCallback, useState, useEffect, useMemo } from "react";
import {
  Users,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Edit2,
  Trash2,
  AlertCircle,
  X,
  Phone,
  Mail,
  CheckCircle,
  Home,
  CreditCard,
  UserCheck,
  Calendar
} from "lucide-react";
import residentApi from "../../api/residentApi";
import ApartmentPagination from "../../components/common/Pagination";
import ResidentFormModal from "../../components/residents/ResidentFormModal";
import ResidentDeleteModal from "../../components/residents/ResidentDeleteModal";
import ResidentDetailModal from "../../components/residents/ResidentDetailModal";
import ConfirmModal from "../../components/common/ConfirmModal";
import { toast } from "react-toastify";

function ResidentList() {
  // State dữ liệu trực tiếp từ Backend - KHÔNG BỊA RA DỮ LIỆU GIẢ
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Bộ lọc & Tìm kiếm & Phân trang
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterResidenceType, setFilterResidenceType] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // State Modal Chi Tiết Cư Dân khi bấm vào dòng
  const [selectedResidentForDetail, setSelectedResidentForDetail] = useState(null);

  // State Modal Thêm / Sửa
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const initialForm = {
    fullName: "",
    phone: "",
    email: "",
    citizenId: "", // CCCD/CMND
    apartmentCode: "",
    dateOfBirth: "",
    gender: "MALE", // MALE, FEMALE, OTHER
    residenceType: "PERMANENT_RESIDENCE", // PERMANENT_RESIDENCE (Thường trú), TEMPORARY_RESIDENCE (Tạm trú)
    moveInDate: "",
    notes: "",
  };
  const [formData, setFormData] = useState(initialForm);

  // Modal Xóa
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Modal Khôi phục (thay thế window.confirm)
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [restoring, setRestoring] = useState(false);

  // Gọi API lấy dữ liệu cư dân từ Backend (lấy đầy đủ để lọc mượt mà không giật màn hình)
  const loadResidents = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await residentApi.getAll({ page: 0, size: 1000 });
      const data = res?.data;

      if (Array.isArray(data)) {
        setResidents(data);
      } else if (data?.content && Array.isArray(data.content)) {
        setResidents(data.content);
      } else if (data?.data && Array.isArray(data.data)) {
        setResidents(data.data);
      } else {
        setResidents([]);
      }
    } catch (error) {
      console.error("Lỗi tải danh sách cư dân:", error);
      setError(
        error.response?.data?.message ??
        "Không thể tải danh sách cư dân từ máy chủ Backend."
      );
      setResidents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResidents();
  }, [loadResidents]);

  // Thống kê nhanh số lượng cư dân theo loại cư trú
  const residenceTypeCounts = useMemo(() => {
    const list = Array.isArray(residents) ? residents : [];
    let permanent = 0;
    let temporary = 0;
    let unknown = 0;
    list.forEach((r) => {
      const type = String(r.residenceType || "").toUpperCase();
      if (
        type === "PERMANENT_RESIDENCE" ||
        type === "PERMANENT" ||
        r.residenceType === "Thường trú"
      ) {
        permanent++;
      } else if (
        type === "TEMPORARY_RESIDENCE" ||
        type === "TEMPORARY" ||
        r.residenceType === "Tạm trú"
      ) {
        temporary++;
      } else {
        unknown++;
      }
    });
    return { permanent, temporary, unknown, total: list.length };
  }, [residents]);

  // Bộ lọc dữ liệu cư dân (loại cư trú, trạng thái, tìm kiếm từ khóa)
  const filteredResidents = useMemo(() => {
    const list = Array.isArray(residents) ? residents : [];
    return list.filter((item) => {
      // 1. Lọc theo Loại cư trú (residenceType)
      if (filterResidenceType && filterResidenceType !== "all") {
        const rawType = String(item.residenceType || "").toUpperCase();
        if (filterResidenceType === "PERMANENT_RESIDENCE") {
          const isPermanent =
            rawType === "PERMANENT_RESIDENCE" ||
            rawType === "PERMANENT" ||
            item.residenceType === "Thường trú";
          if (!isPermanent) return false;
        } else if (filterResidenceType === "TEMPORARY_RESIDENCE") {
          const isTemporary =
            rawType === "TEMPORARY_RESIDENCE" ||
            rawType === "TEMPORARY" ||
            item.residenceType === "Tạm trú";
          if (!isTemporary) return false;
        } else if (filterResidenceType === "UNKNOWN") {
          const isUnknown =
            !rawType ||
            rawType === "UNKNOWN" ||
            rawType === "NULL" ||
            item.residenceType === "Chưa xác định";
          if (!isUnknown) return false;
        }
      }

      // 2. Lọc theo Trạng thái (status)
      if (filterStatus && filterStatus !== "all") {
        const rawStatus = String(item.status || "").toUpperCase();
        if (filterStatus === "ACTIVE" && rawStatus !== "ACTIVE") return false;
        if (filterStatus === "INACTIVE" && rawStatus !== "INACTIVE") return false;
      }

      // 3. Tìm kiếm theo từ khóa (searchTerm)
      const term = searchTerm.toLowerCase().trim();
      if (term) {
        const name = (item.fullName || item.name || "").toLowerCase();
        const phone = (item.phone || "").toLowerCase();
        const email = (item.email || "").toLowerCase();
        const citizenId = (item.citizenId || item.identityCard || "").toLowerCase();
        const aptCode = (item.apartmentCode || "").toLowerCase();
        const matches =
          name.includes(term) ||
          phone.includes(term) ||
          email.includes(term) ||
          citizenId.includes(term) ||
          aptCode.includes(term);
        if (!matches) return false;
      }

      return true;
    });
  }, [residents, filterResidenceType, filterStatus, searchTerm]);

  // Phân trang
  const totalElements = filteredResidents.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
  const safePage = currentPage >= totalPages ? 0 : Math.max(0, currentPage);
  const displayResidents = useMemo(() => {
    return filteredResidents.slice(safePage * pageSize, (safePage + 1) * pageSize);
  }, [filteredResidents, safePage, pageSize]);

  // Mở modal Thêm mới
  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData(initialForm);
    setShowModal(true);
  };

  // Mở modal Chỉnh sửa
  const handleOpenEdit = (item) => {
    if (item.id == null) {
      toast.error("Không tìm thấy ID cư dân. Vui lòng tải lại danh sách!");
      return;
    }

    setEditingItem(item);
    setFormData({
      fullName: item.fullName || item.name || "",
      phone: item.phone || "",
      email: item.email || "",
      citizenId: item.citizenId || "",
      apartmentCode: item.apartmentCode || "",
      dateOfBirth: item.dateOfBirth
        ? item.dateOfBirth.substring(0, 10)
        : "",
      gender: item.gender || "MALE",
      residenceType: item.residenceType || "UNKNOWN",
      moveInDate: item.moveInDate
        ? item.moveInDate.substring(0, 10)
        : "",
      notes: item.notes || item.description || "",
    });

    setShowModal(true);
  };

  // Mở modal xác nhận Khôi phục (thay thế window.confirm)
  const handleOpenRestore = (item) => {
    if (!item || item.id == null) {
      toast.error("Không tìm thấy ID cư dân!");
      return;
    }
    const currentStatus = String(item.status || "").toUpperCase();
    if (currentStatus !== "INACTIVE") {
      toast.info(`Cư dân "${item.fullName || item.name}" hiện đang Hoạt Động (${item.status || "ACTIVE"}), không cần khôi phục.`);
      return;
    }
    setRestoreTarget(item);
  };

  // Xác nhận Khôi phục cư dân
  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    setRestoring(true);
    try {
      await residentApi.restore(restoreTarget.id);
      toast.success(`Khôi phục cư dân ${restoreTarget.fullName || restoreTarget.name} thành công!`);
      setRestoreTarget(null);
      await loadResidents();
    } catch (err) {
      console.error("Lỗi khôi phục cư dân:", err);
      toast.error(
        err.response?.data?.message ||
        "Không thể khôi phục cư dân. Vui lòng thử lại!"
      );
    } finally {
      setRestoring(false);
    }
  };

  // Submit Form tạo hoặc cập nhật
  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitting(true);
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        citizenId: formData.citizenId.trim(),
        gender: formData.gender || "MALE",
        residenceType: formData.residenceType?.trim() || "PERMANENT_RESIDENCE",
        dateOfBirth: formData.dateOfBirth ? formData.dateOfBirth : null,
        moveInDate: formData.moveInDate ? formData.moveInDate : null,
        notes: formData.notes?.trim() || "",
      };

      if (editingItem) {
        await residentApi.update(editingItem.id, payload);
        toast.success("Cập nhật hồ sơ cư dân thành công!");
      } else {
        await residentApi.create(payload);
        toast.success("Thêm mới hồ sơ cư dân vào hệ thống thành công!");
      }
      setShowModal(false);
      await loadResidents();
    } catch (err) {
      console.error("Lỗi khi lưu cư dân:", err);
      toast.error(
        err.response?.data?.message ||
        "Không thể lưu dữ liệu cư dân lên Backend. Vui lòng kiểm tra lại!"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Xác nhận Xóa cư dân
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await residentApi.delete(deleteTarget.id);
      toast.success("Đã xóa hồ sơ cư dân khỏi hệ thống!");
      setDeleteTarget(null);
      loadResidents();
    } catch (err) {
      console.error("Lỗi khi xóa cư dân:", err);
      toast.error(
        err.response?.data?.message ||
        "Không thể xóa cư dân từ Backend. Vui lòng kiểm tra lại!"
      );
    } finally {
      setDeleting(false);
    }
  };

  // Render badge loại cư trú
  const renderResidenceBadge = (type) => {
    switch (type) {
      case "PERMANENT_RESIDENCE":
      case "PERMANENT":
      case "Thường trú":
        return <span className="status-pill success">Thường trú</span>;
      case "TEMPORARY_RESIDENCE":
      case "TEMPORARY":
      case "Tạm trú":
        return <span className="status-pill info">Tạm trú</span>;
      case "UNKNOWN":
        return <span className="status-pill warning">Chưa xác định</span>;
      default:
        return <span className="status-pill warning">{type || "Chưa xác định"}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* Tiêu đề & Hành động */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Quản Lý Hồ Sơ Cư Dân</h1>
          <p className="dash-heading-subtitle">
            Hệ thống quản lý nhân khẩu, thông tin liên lạc và tình trạng cư trú thực tế kết nối trực tiếp với Backend.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={loadResidents}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          <button
            type="button"
            className="btn-brand-primary"
            onClick={handleOpenAdd}
          >
            <Plus size={14} /> Thêm Cư Dân
          </button>
        </div>
      </div>

      {/* Thông báo lỗi nếu Backend chưa sẵn sàng */}
      {error && (
        <div className="error-banner-box">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className="underline font-semibold text-xs ml-4"
            onClick={loadResidents}
          >
            Thử kết nối lại
          </button>
        </div>
      )}

      {/* Bảng Dữ Liệu & Toolbar */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="toolbar-controls-cluster">
            {/* Tìm kiếm */}
            <div className="table-search-input" style={{ width: 260 }}>
              <Search size={14} className="text-stone-400" />
              <input
                type="text"
                placeholder="Tìm tên, SĐT, CCCD, số phòng..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
            </div>

            {/* Lọc loại cư trú */}
            <select
              className="filter-select"
              value={filterResidenceType}
              onChange={(e) => {
                setFilterResidenceType(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">Tất cả loại cư trú ({residenceTypeCounts.total})</option>
              <option value="PERMANENT_RESIDENCE">
                Thường trú ({residenceTypeCounts.permanent})
              </option>
              <option value="TEMPORARY_RESIDENCE">
                Tạm trú ({residenceTypeCounts.temporary})
              </option>
              {residenceTypeCounts.unknown > 0 && (
                <option value="UNKNOWN">
                  Chưa xác định ({residenceTypeCounts.unknown})
                </option>
              )}
            </select>

            {/* Lọc trạng thái */}
            <select
              className="filter-select"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="INACTIVE">Ngừng hoạt động</option>
            </select>

            {/* Nút Xóa nhanh bộ lọc khi đang có điều kiện lọc */}
            {(searchTerm || filterResidenceType !== "all" || filterStatus !== "all") && (
              <button
                type="button"
                className="btn-secondary text-xs py-1.5 px-2.5 flex items-center gap-1 text-stone-600 hover:text-stone-900"
                onClick={() => {
                  setSearchTerm("");
                  setFilterResidenceType("all");
                  setFilterStatus("all");
                  setCurrentPage(0);
                }}
                title="Xóa tất cả bộ lọc"
              >
                <X size={13} /> Xóa lọc
              </button>
            )}
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Tổng cộng: <strong>{totalElements}</strong> cư dân
          </div>
        </div>

        {/* Nội dung bảng hoặc Trạng thái tải / rỗng */}
        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách cư dân từ Backend...</span>
          </div>
        ) : displayResidents.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Users size={26} />
            </div>
            {residents.length > 0 ? (
              <>
                <div className="empty-state-title">Không tìm thấy cư dân phù hợp</div>
                <p className="empty-state-desc">
                  Không có kết quả nào khớp với bộ lọc hiện tại (Loại cư trú:{" "}
                  <strong>
                    {filterResidenceType === "PERMANENT_RESIDENCE"
                      ? "Thường trú"
                      : filterResidenceType === "TEMPORARY_RESIDENCE"
                      ? "Tạm trú"
                      : filterResidenceType === "UNKNOWN"
                      ? "Chưa xác định"
                      : "Tất cả"}
                  </strong>
                  ).
                </p>
                <button
                  type="button"
                  className="btn-secondary mt-2"
                  onClick={() => {
                    setSearchTerm("");
                    setFilterResidenceType("all");
                    setFilterStatus("all");
                    setCurrentPage(0);
                  }}
                >
                  <RefreshCw size={14} /> Xóa bộ lọc
                </button>
              </>
            ) : (
              <>
                <div className="empty-state-title">Chưa có hồ sơ cư dân</div>
                <p className="empty-state-desc">
                  Chưa có dữ liệu nhân khẩu nào trong hệ thống.
                  Bạn có thể nhấn vào nút <strong>"Thêm Cư Dân"</strong> để nhập hồ sơ cư dân.
                </p>
                <button
                  type="button"
                  className="btn-brand-primary mt-2"
                  onClick={handleOpenAdd}
                >
                  <Plus size={14} /> Thêm Cư Dân Ngay
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Họ Và Tên</th>
                  <th>Căn Hộ Lưu Trú</th>
                  <th>Số Điện Thoại & Email</th>
                  <th>Số CCCD / CMND</th>
                  <th>Loại Cư Trú</th>
                  <th>Ngày Chuyển Vào</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {displayResidents.map((item) => (
                  <tr
                    key={item.id || item.nationalId || item.phone}
                    onClick={() => setSelectedResidentForDetail(item)}
                    style={{ cursor: "pointer" }}
                    className="hover:bg-stone-50 transition-colors"
                  >
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center font-bold text-xs text-stone-900">
                          {(item.fullName || item.name || "U").substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="resident-name-title">
                            {item.fullName || item.name}
                          </span>
                          <span className="resident-sub-info">
                            {item.gender === "FEMALE" ? "Nữ" : item.gender === "MALE" ? "Nam" : "Khác"}
                            {item.dateOfBirth ? ` • ${item.dateOfBirth.substring(0, 10)}` : ""}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="apartment-cell">
                        <span className="apt-badge">
                          {item.apartmentCode || "Chưa vào ở"}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-stone-900 flex items-center gap-1.5 text-xs">
                          <Phone size={12} className="text-stone-400" />
                          {item.phone || "--"}
                        </span>
                        {item.email && (
                          <span className="text-stone-400 flex items-center gap-1.5 text-xs">
                            <Mail size={12} />
                            {item.email}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="font-mono text-xs font-semibold text-stone-800">
                        {item.citizenId || item.identityCard || "--"}
                      </span>
                    </td>
                    <td>{renderResidenceBadge(item.residenceType)}</td>
                    <td>
                      <span className="text-xs text-stone-500">
                        {item.moveInDate ? item.moveInDate.substring(0, 10) : "--"}
                      </span>
                    </td>
                    <td>
                     {item.status === "ACTIVE" ? (
                        <span className="status-pill success">Active</span>
                      ) : item.status === "INACTIVE" ? (
                        <span className="status-pill danger">Inactive</span>
                      ) : (
                        <span className="status-pill info">{item.status || "Chưa xác định"}</span>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="table-action-btn"
                          title="Chỉnh sửa hồ sơ"
                          onClick={() => handleOpenEdit(item)}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="table-action-btn text-rose-600 hover:text-rose-700"
                          title="Xóa cư dân"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 size={14} />
                       
                        </button>
                        <button
                          type="button"
                          className={`table-action-btn ${
                            String(item.status || "").toUpperCase() === "INACTIVE"
                              ? "text-emerald-600 hover:text-emerald-700 bg-emerald-50"
                              : "text-stone-300 hover:text-stone-500"
                          }`}
                          title={
                            String(item.status || "").toUpperCase() === "INACTIVE"
                              ? "Khôi phục cư dân"
                              : "Cư dân đang hoạt động (không cần khôi phục)"
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenRestore(item);
                          }}
                        >
                          <RefreshCw size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ApartmentPagination
              currentPage={safePage}
              totalPages={totalPages}
              pageSize={pageSize}
              loading={loading}
              setCurrentPage={setCurrentPage}
              setPageSize={setPageSize}
            />
          </div>
        )}
      </div>

      {/* ================= MODAL THÊM / SỬA CƯ DÂN ================= */}
      <ResidentFormModal
        show={showModal}
        onClose={() => setShowModal(false)}
        editingItem={editingItem}
        formData={formData}
        setFormData={setFormData}
        submitting={submitting}
        onSubmit={handleSubmit}
      />

      {/* ================= MODAL XÁC NHẬN XÓA ================= */}
      <ResidentDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        deleting={deleting}
      />

      {/* ================= MODAL XÁC NHẬN KHÔI PHỤC ================= */}
      <ConfirmModal
        show={Boolean(restoreTarget)}
        onClose={() => setRestoreTarget(null)}
        onConfirm={handleConfirmRestore}
        title="Xác Nhận Khôi Phục Cư Dân"
        message={`Bạn có chắc chắn muốn khôi phục hồ sơ cư dân ${restoreTarget?.fullName || restoreTarget?.name}?`}
        confirmText="Khôi Phục"
        type="info"
        loading={restoring}
      />

      {/* ================= MODAL CHI TIẾT HỒ SƠ CƯ DÂN ================= */}
      <ResidentDetailModal
        resident={selectedResidentForDetail}
        onClose={() => setSelectedResidentForDetail(null)}
        onOpenEdit={handleOpenEdit}
        onRestore={handleOpenRestore}
        renderResidenceBadge={renderResidenceBadge}
      />
    </div>
  );
}

export default ResidentList;