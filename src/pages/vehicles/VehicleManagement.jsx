import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Car,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  ShieldAlert,
  AlertCircle,
  ShieldCheck,
  Edit2,
  Trash2,
  Eye,
  CreditCard,
  MapPin,
  Check,
  X,
  Sparkles
} from "lucide-react";
import ApartmentPagination from "../../components/common/Pagination";
import VehicleFormModal from "../../components/vehicles/VehicleFormModal";
import VehicleDetailModal from "../../components/vehicles/VehicleDetailModal";
import VehicleDeleteModal from "../../components/vehicles/VehicleDeleteModal";
import VehicleStatusModal from "../../components/vehicles/VehicleStatusModal";
import vehicleApi, { calculateVehicleMonthlyFee } from "../../api/vehicleApi";
import apartmentApi from "../../api/apartmentApi";
import residentApi from "../../api/residentApi";
import { toast } from "react-toastify";

export default function VehicleManagement() {
  const [vehicles, setVehicles] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [residentsList, setResidentsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Bộ lọc, tìm kiếm, phân trang
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterApartment, setFilterApartment] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [selectedVehicleForDetail, setSelectedVehicleForDetail] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusActionType, setStatusActionType] = useState("APPROVE"); // "APPROVE" | "REJECT" | "LOCK" | "UNLOCK"

  // 1. Tải danh sách xe từ API Backend (hỗ trợ phân trang, tìm kiếm, lọc)
  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: currentPage,
        size: pageSize,
      };
      if (searchTerm.trim()) params.keyword = searchTerm.trim();
      if (filterType !== "all") params.vehicleType = filterType;
      if (filterStatus !== "all") params.status = filterStatus;
      if (filterApartment !== "all") params.apartmentId = filterApartment;

      const res = await vehicleApi.getAll(params);
      const pageData = res?.data?.data || res?.data;

      if (Array.isArray(pageData)) {
        setVehicles(pageData);
        setTotalElements(pageData.length);
        setTotalPages(Math.ceil(pageData.length / pageSize) || 1);
      } else if (pageData?.content && Array.isArray(pageData.content)) {
        setVehicles(pageData.content);
        setTotalElements(pageData.totalElements ?? pageData.content.length);
        setTotalPages(
          pageData.totalPages ??
            (Math.ceil((pageData.totalElements ?? pageData.content.length) / pageSize) || 1)
        );
      } else {
        setVehicles([]);
        setTotalElements(0);
        setTotalPages(1);
      }
    } catch (err) {
      console.error("Lỗi tải danh sách phương tiện từ API:", err);
      const errorMsg =
        err.response?.data?.message || "Không thể tải danh sách phương tiện từ máy chủ.";
      setError(errorMsg);
      setVehicles([]);
      setTotalElements(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filterType, filterStatus, filterApartment, currentPage, pageSize]);

  // 2. Tải danh sách căn hộ để phục vụ bộ lọc và form
  const fetchApartments = useCallback(async () => {
    try {
      const res = await apartmentApi.getAll();
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : raw?.result || raw?.data || raw?.content || [];
      setApartments(list);
    } catch (err) {
      console.error("Lỗi tải căn hộ:", err);
      setApartments([]);
    }
  }, []);

  // 3. Tải danh sách cư dân để phục vụ auto-fill trong modal thêm mới
  const fetchResidents = useCallback(async () => {
    try {
      const res = await residentApi.getAll({ page: 0, size: 200, status: "ACTIVE" });
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : raw?.content || raw?.data || raw?.result || [];
      setResidentsList(list);
    } catch (err) {
      console.warn("Lỗi tải danh sách cư dân:", err);
      setResidentsList([]);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  useEffect(() => {
    fetchApartments();
    fetchResidents();
  }, [fetchApartments, fetchResidents]);

  // Thống kê KPI tổng quan
  const stats = useMemo(() => {
    const list = Array.isArray(vehicles) ? vehicles : [];
    const total = totalElements || list.length;
    const cars = list.filter((v) => v.vehicleType === "CAR").length;
    const bikes = list.filter((v) => v.vehicleType === "MOTORBIKE" || v.vehicleType === "ELECTRIC_BIKE").length;
    const pending = list.filter((v) => v.status === "PENDING").length;
    const active = list.filter((v) => v.status === "ACTIVE").length;

    return { total, cars, bikes, pending, active };
  }, [vehicles, totalElements]);

  // Thêm mới xe
  const handleOpenAdd = () => {
    setEditingVehicle(null);
    setShowFormModal(true);
  };

  // Mở sửa xe
  const handleOpenEdit = (vehicle) => {
    setEditingVehicle(vehicle);
    setShowFormModal(true);
  };

  // Submit form Thêm / Sửa
  const handleSubmitForm = async (formData) => {
    setSubmitting(true);
    try {
      if (editingVehicle) {
        await vehicleApi.update(editingVehicle.id, formData);
        toast.success(`Cập nhật phương tiện "${formData.licensePlate}" thành công!`);
      } else {
        await vehicleApi.createByAdmin(formData);
        toast.success(`Đăng ký xe "${formData.licensePlate}" thành công!`);
      }
      setShowFormModal(false);
      setEditingVehicle(null);
      fetchVehicles();
    } catch (err) {
      console.error("Lỗi lưu thông tin phương tiện:", err);
      const msg =
        err.response?.data?.message ||
        "Không thể lưu thông tin phương tiện. Vui lòng kiểm tra lại!";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Mở modal xác nhận xóa
  const handleOpenDelete = (vehicle) => {
    setDeleteTarget(vehicle);
  };

  // Thực hiện xóa xe
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await vehicleApi.delete(deleteTarget.id);
      toast.success(`Đã hủy đăng ký xe "${deleteTarget.licensePlate}" thành công!`);
      setDeleteTarget(null);
      if (selectedVehicleForDetail?.id === deleteTarget.id) {
        setSelectedVehicleForDetail(null);
      }
      fetchVehicles();
    } catch (err) {
      console.error("Lỗi xóa phương tiện:", err);
      const msg = err.response?.data?.message || "Không thể xóa phương tiện này.";
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  // Mở modal đổi trạng thái (Duyệt, từ chối, khóa, mở khóa)
  const handleOpenStatusAction = (vehicle, actionType) => {
    setStatusTarget(vehicle);
    setStatusActionType(actionType);
  };

  // Xác nhận đổi trạng thái
  const handleConfirmStatusChange = async ({ status, rejectionReason, parkingSlot, cardNumber }) => {
    if (!statusTarget) return;
    setSubmitting(true);
    try {
      await vehicleApi.changeStatus(statusTarget.id, status);

      if (parkingSlot || cardNumber) {
        try {
          await vehicleApi.update(statusTarget.id, {
            parkingSlot: parkingSlot || statusTarget.parkingSlot,
            cardNumber: cardNumber || statusTarget.cardNumber,
          });
        } catch (updateErr) {
          console.warn("Không thể cập nhật thêm vị trí/thẻ từ:", updateErr);
        }
      }

      if (status === "ACTIVE") {
        toast.success(`Đã duyệt & kích hoạt thẻ cho xe "${statusTarget.licensePlate}"!`);
      } else if (status === "REJECTED") {
        toast.info(`Đã từ chối yêu cầu đăng ký xe "${statusTarget.licensePlate}".`);
      } else if (status === "INACTIVE") {
        toast.warning(`Đã tạm khóa thẻ của xe "${statusTarget.licensePlate}".`);
      }

      setStatusTarget(null);
      if (selectedVehicleForDetail?.id === statusTarget.id) {
        setSelectedVehicleForDetail((prev) => ({
          ...prev,
          status,
          rejectionReason,
          parkingSlot: parkingSlot || prev.parkingSlot,
          cardNumber: cardNumber || prev.cardNumber,
        }));
      }
      fetchVehicles();
    } catch (err) {
      console.error("Lỗi đổi trạng thái phương tiện:", err);
      const msg = err.response?.data?.message || "Không thể cập nhật trạng thái phương tiện.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Render Badge loại xe
  const renderTypePill = (type) => {
    switch (type) {
      case "CAR":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Car size={13} /> Ô tô
          </span>
        );
      case "MOTORBIKE":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            🏍️ Xe máy
          </span>
        );
      case "ELECTRIC_BIKE":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            ⚡ Xe điện
          </span>
        );
      case "BICYCLE":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-200">
            🚲 Xe đạp
          </span>
        );
      default:
        return <span className="status-pill warning">{type || "Khác"}</span>;
    }
  };

  // Render Badge trạng thái chuẩn hệ thống
  const renderStatusBadge = (status) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={12} /> Hoạt động
          </span>
        );
      case "PENDING":
        return (
          <span className="status-pill warning">
            <Clock size={12} /> Chờ duyệt
          </span>
        );
      case "INACTIVE":
        return (
          <span className="status-pill danger">
            <ShieldAlert size={12} /> Tạm khóa
          </span>
        );
      case "REJECTED":
        return (
          <span className="status-pill danger">
            <AlertCircle size={12} /> Từ chối
          </span>
        );
      default:
        return <span className="status-pill">{status || "Chưa rõ"}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* ================= TIÊU ĐỀ & HÀNH ĐỘNG ================= */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Quản Lý Thẻ Ra Vào & Phương Tiện Hầm Xe</h1>
          <p className="dash-heading-subtitle">
            Hệ thống kiểm soát phương tiện cư dân, duyệt đăng ký xe mới, kích hoạt / khóa thẻ RFID và đồng bộ vị trí đỗ hầm B1/B2.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={fetchVehicles}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          <button
            type="button"
            className="btn-brand-primary"
            onClick={handleOpenAdd}
          >
            <Plus size={14} /> Đăng Ký Xe Mới
          </button>
        </div>
      </div>

      {/* Thông báo lỗi nếu có */}
      {error && (
        <div className="error-banner-box">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className="underline font-semibold text-xs ml-4"
            onClick={fetchVehicles}
          >
            Thử kết nối lại
          </button>
        </div>
      )}

      {/* ================= THẺ THỐNG KÊ KPI CHUẨN ADMIN DASHBOARD ================= */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tổng Phương Tiện</span>
            <div className="kpi-icon-pill">
              <Car size={16} />
            </div>
          </div>
          <div className="kpi-card-number">{stats.total}</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">
              <strong className="text-emerald-600">{stats.active}</strong> phương tiện đang hoạt động hợp lệ
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Ô Tô (Hầm B1)</span>
            <div className="kpi-icon-pill">
              <Car size={16} />
            </div>
          </div>
          <div className="kpi-card-number">{stats.cars}</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              Đơn giá niêm yết: <strong>1.200.000 ₫</strong> / tháng
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Xe Máy & Xe Điện</span>
            <div className="kpi-icon-pill">
              <Sparkles size={16} />
            </div>
          </div>
          <div className="kpi-card-number">{stats.bikes}</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              Khu vực đỗ hầm B2 & trụ sạc nhanh thông minh
            </span>
          </div>
        </div>

        <div
          className="kpi-card cursor-pointer"
          style={{
            borderColor: stats.pending > 0 ? "var(--ad-warning)" : undefined,
            backgroundColor: stats.pending > 0 ? "var(--ad-warning-bg)" : undefined,
          }}
          onClick={() => {
            setFilterStatus(filterStatus === "PENDING" ? "all" : "PENDING");
            setCurrentPage(0);
          }}
          title="Bấm để lọc nhanh các xe đang chờ duyệt"
        >
          <div className="kpi-card-head">
            <span className="kpi-card-title">Yêu Cầu Chờ Duyệt</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: stats.pending > 0 ? "var(--ad-warning-border)" : undefined,
                color: stats.pending > 0 ? "var(--ad-warning)" : undefined,
              }}
            >
              <Clock size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number"
            style={{ color: stats.pending > 0 ? "var(--ad-warning)" : undefined }}
          >
            {stats.pending}
          </div>
          <div className="kpi-card-meta">
            <span
              className="text-xs font-semibold"
              style={{ color: stats.pending > 0 ? "var(--ad-warning)" : "var(--ad-text-muted)" }}
            >
              {stats.pending > 0 ? "Cần xét duyệt chỗ đỗ & cấp thẻ" : "Không có yêu cầu chờ xử lý"}
            </span>
          </div>
        </div>
      </div>

      {/* ================= BẢNG DỮ LIỆU & TOOLBAR ================= */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="toolbar-controls-cluster">
            {/* Tìm kiếm */}
            <div className="table-search-input" style={{ width: 280 }}>
              <Search size={14} className="text-stone-400" />
              <input
                type="text"
                placeholder="Tìm biển số, chủ xe, căn hộ, SĐT..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="text-stone-400 hover:text-stone-700 mr-1"
                  onClick={() => setSearchTerm("")}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Lọc loại xe */}
            <select
              className="filter-select"
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">Tất cả loại xe</option>
              <option value="CAR">Ô tô (Hầm B1)</option>
              <option value="MOTORBIKE">Xe máy (Hầm B2)</option>
              <option value="ELECTRIC_BIKE">Xe điện (Khu sạc B2)</option>
              <option value="BICYCLE">Xe đạp</option>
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
              <option value="PENDING">Chờ xét duyệt</option>
              <option value="INACTIVE">Tạm khóa thẻ</option>
              <option value="REJECTED">Bị từ chối</option>
            </select>

            {/* Lọc căn hộ */}
            {apartments.length > 0 && (
              <select
                className="filter-select"
                value={filterApartment}
                onChange={(e) => {
                  setFilterApartment(e.target.value);
                  setCurrentPage(0);
                }}
              >
                <option value="all">Tất cả căn hộ</option>
                {apartments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.apartmentCode || a.apartmentNumber || `Căn hộ #${a.id}`}
                  </option>
                ))}
              </select>
            )}

            {(searchTerm || filterType !== "all" || filterStatus !== "all" || filterApartment !== "all") && (
              <button
                type="button"
                className="text-xs text-rose-600 hover:underline px-2 font-medium"
                onClick={() => {
                  setSearchTerm("");
                  setFilterType("all");
                  setFilterStatus("all");
                  setFilterApartment("all");
                  setCurrentPage(0);
                }}
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Tổng cộng: <strong>{totalElements}</strong> phương tiện
          </div>
        </div>

        {/* Nội dung bảng hoặc Trạng thái tải / rỗng */}
        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách phương tiện & thẻ xe...</span>
          </div>
        ) : vehicles.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Car size={26} />
            </div>
            <div className="empty-state-title">Chưa có phương tiện đăng ký</div>
            <p className="empty-state-desc">
              Không tìm thấy phương tiện nào phù hợp với điều kiện tìm kiếm. Bạn có thể nhấn vào nút <strong>"Đăng Ký Xe Mới"</strong> để cấp chỗ đỗ và thẻ ra vào cho cư dân.
            </p>
            <button
              type="button"
              className="btn-brand-primary mt-2"
              onClick={handleOpenAdd}
            >
              <Plus size={14} /> Đăng Ký Xe Ngay
            </button>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th style={{ width: 140 }}>Biển Số Xe</th>
                  <th>Loại Phương Tiện</th>
                  <th>Căn Hộ & Chủ Sở Hữu</th>
                  <th>Hãng Xe & Màu Sắc</th>
                  <th>Vị Trí Đỗ & Thẻ RFID</th>
                  <th>Phí Giữ Xe / Tháng</th>
                  <th>Trạng Thái</th>
                  <th style={{ textAlign: "right" }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => {
                  const monthlyFee = calculateVehicleMonthlyFee(v.vehicleType);
                  return (
                    <tr
                      key={v.id}
                      onClick={() => setSelectedVehicleForDetail(v)}
                      style={{ cursor: "pointer" }}
                      className="hover:bg-stone-50 transition-colors"
                    >
                      {/* Biển số xe */}
                      <td>
                        <div className="apartment-cell">
                          <span className="inline-block border border-stone-800 bg-stone-900 text-white font-mono font-bold px-2.5 py-1 rounded shadow-sm text-xs tracking-wider">
                            {v.licensePlate}
                          </span>
                        </div>
                      </td>

                      {/* Loại xe */}
                      <td>{renderTypePill(v.vehicleType)}</td>

                      {/* Căn hộ & Chủ xe */}
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="apt-badge">{v.apartmentCode || "N/A"}</span>
                          <div>
                            <span className="resident-name-title">
                              {v.residentName || "Chưa gán chủ"}
                            </span>
                            <span className="resident-sub-info">
                              {v.residentPhone || v.buildingName || "Căn hộ chính"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Hãng xe & Màu */}
                      <td>
                        <span className="resident-name-title">
                          {v.brand || "--"}
                        </span>
                        <span className="resident-sub-info">
                          Màu: {v.color || "Tiêu chuẩn"}
                        </span>
                      </td>

                      {/* Vị trí đỗ & Thẻ RFID */}
                      <td>
                        <div className="flex items-center gap-1.5 text-xs text-stone-800 font-medium">
                          <MapPin size={12} className="text-stone-400 shrink-0" />
                          <span>{v.parkingSlot || "Chờ phân bổ ô đỗ"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-mono text-stone-500 mt-0.5">
                          <CreditCard size={12} className="text-stone-400 shrink-0" />
                          <span>{v.cardNumber || "Chưa gán mã thẻ"}</span>
                        </div>
                      </td>

                      {/* Phí tháng */}
                      <td>
                        <span className="amount-value text-stone-900">
                          {monthlyFee.toLocaleString("vi-VN")} ₫
                        </span>
                        <span className="block text-[11px] text-stone-400">/ tháng</span>
                      </td>

                      {/* Trạng thái */}
                      <td>{renderStatusBadge(v.status)}</td>

                      {/* Nút hành động */}
                      <td onClick={(e) => e.stopPropagation()} style={{ textAlign: "right" }}>
                        <div className="flex items-center justify-end gap-1">
                          {/* Nút Duyệt nhanh nếu PENDING */}
                          {v.status === "PENDING" && (
                            <>
                              <button
                                type="button"
                                className="table-action-btn text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                                title="Duyệt & kích hoạt thẻ xe"
                                onClick={() => handleOpenStatusAction(v, "APPROVE")}
                              >
                                <Check size={14} />
                              </button>
                              <button
                                type="button"
                                className="table-action-btn text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                                title="Từ chối yêu cầu đăng ký"
                                onClick={() => handleOpenStatusAction(v, "REJECT")}
                              >
                                <X size={14} />
                              </button>
                            </>
                          )}

                          {/* Nút Khóa thẻ nếu ACTIVE */}
                          {v.status === "ACTIVE" && (
                            <button
                              type="button"
                              className="table-action-btn text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                              title="Tạm khóa thẻ RFID"
                              onClick={() => handleOpenStatusAction(v, "LOCK")}
                            >
                              <ShieldAlert size={14} />
                            </button>
                          )}

                          {/* Nút Mở khóa thẻ nếu INACTIVE */}
                          {v.status === "INACTIVE" && (
                            <button
                              type="button"
                              className="table-action-btn text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                              title="Kích hoạt lại thẻ RFID"
                              onClick={() => handleOpenStatusAction(v, "UNLOCK")}
                            >
                              <ShieldCheck size={14} />
                            </button>
                          )}

                          {/* Xem chi tiết */}
                          <button
                            type="button"
                            className="table-action-btn text-stone-600 hover:text-stone-900"
                            title="Xem chi tiết hồ sơ xe"
                            onClick={() => setSelectedVehicleForDetail(v)}
                          >
                            <Eye size={14} />
                          </button>

                          {/* Sửa thông tin */}
                          <button
                            type="button"
                            className="table-action-btn text-blue-600 hover:text-blue-700"
                            title="Chỉnh sửa thông tin xe"
                            onClick={() => handleOpenEdit(v)}
                          >
                            <Edit2 size={14} />
                          </button>

                          {/* Xóa xe */}
                          <button
                            type="button"
                            className="table-action-btn text-rose-600 hover:text-rose-700"
                            title="Hủy đăng ký / Xóa xe"
                            onClick={() => handleOpenDelete(v)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Phân trang */}
        <ApartmentPagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          loading={loading}
          setCurrentPage={setCurrentPage}
          setPageSize={setPageSize}
        />
      </div>

      {/* ================= CÁC MODAL NGHIỆP VỤ ================= */}
      {/* 1. Modal Thêm / Sửa Phương Tiện */}
      <VehicleFormModal
        isOpen={showFormModal}
        onClose={() => {
          setShowFormModal(false);
          setEditingVehicle(null);
        }}
        onSubmit={handleSubmitForm}
        editingItem={editingVehicle}
        apartments={apartments}
        residentsList={residentsList}
        submitting={submitting}
      />

      {/* 2. Modal Chi Tiết Phương Tiện */}
      <VehicleDetailModal
        vehicle={selectedVehicleForDetail}
        onClose={() => setSelectedVehicleForDetail(null)}
        onOpenEdit={handleOpenEdit}
        onOpenDelete={handleOpenDelete}
        onOpenStatus={handleOpenStatusAction}
      />

      {/* 3. Modal Xác Nhận Xóa */}
      <VehicleDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />

      {/* 4. Modal Đổi Trạng Thái (Duyệt / Từ chối / Khóa thẻ) */}
      <VehicleStatusModal
        target={statusTarget}
        actionType={statusActionType}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusChange}
        submitting={submitting}
      />
    </div>
  );
}
