import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Sparkles,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Calendar,
  X,
  Edit2,
  Trash2,
  Users,
  MapPin,
  Eye,
  XCircle,
  Check,
  Building2,
  CreditCard,
  DollarSign,
  AlertTriangle,
  Flame,
  Trophy,
  RotateCcw
} from "lucide-react";
import ApartmentPagination from "../../components/common/Pagination";
import BookingDetailModal from "../../components/facilities/BookingDetailModal";
import FacilityFormModal from "../../components/facilities/FacilityFormModal";
import BookingFormModal from "../../components/facilities/BookingFormModal";
import BookingDeleteModal from "../../components/facilities/BookingDeleteModal";
import facilityApi from "../../api/facilityApi";
import residentApi from "../../api/residentApi";
import { toast } from "react-toastify";

function FacilityBookingList() {
  // Tab danh mục: "bookings" (Lịch đặt chỗ) hoặc "facilities" (Danh mục tiện ích)
  const [activeTab, setActiveTab] = useState("bookings");

  const [bookings, setBookings] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modal Thêm lịch đặt chỗ mới (Admin)
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Bộ lọc, tìm kiếm và phân trang
  const [searchTerm, setSearchTerm] = useState("");
  const [filterFacility, setFilterFacility] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Modal Chi tiết
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Modal Thêm / Sửa tiện ích
  const [showFacilityModal, setShowFacilityModal] = useState(false);
  const [editingFacility, setEditingFacility] = useState(null);
  const [facilityForm, setFacilityForm] = useState({
    name: "",
    location: "",
    capacity: "",
    fee: "",
    pricePerHour: "",
    openingTime: "06:00",
    closingTime: "22:00",
    status: "ACTIVE",
    description: "",
  });

  // Modal Xóa
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'booking' | 'facility', item }
  const [deleting, setDeleting] = useState(false);

  // Tải dữ liệu từ Backend
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bookRes, facRes, resRes] = await Promise.allSettled([
        facilityApi.getAllBookings(),
        facilityApi.getAll(),
        residentApi.getAll({ page: 0, size: 500, status: "ACTIVE" }),
      ]);

      if (bookRes.status === "fulfilled") {
        const raw = bookRes.value?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        setBookings(list);
      } else {
        console.warn("Lỗi tải danh sách đặt chỗ:", bookRes.reason);
      }

      if (facRes.status === "fulfilled") {
        const raw = facRes.value?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        setFacilities(list);
      } else {
        console.warn("Lỗi tải danh mục tiện ích:", facRes.reason);
      }

      if (resRes.status === "fulfilled") {
        const raw = resRes.value?.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.content)
          ? raw.content
          : Array.isArray(raw?.data)
          ? raw.data
          : [];
        setResidents(list);
      }
    } catch (err) {
      console.error("Lỗi tải dữ liệu tiện ích:", err);
      toast.error("Không thể tải danh sách tiện ích từ máy chủ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Thống kê nhanh
  const stats = useMemo(() => {
    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === "PENDING").length;
    const confirmed = bookings.filter((b) => b.status === "CONFIRMED" || b.status === "APPROVED").length;
    const completed = bookings.filter((b) => b.status === "COMPLETED").length;
    const cancelled = bookings.filter((b) => b.status === "CANCELLED" || b.status === "REJECTED").length;
    return { total, pending, confirmed, completed, cancelled };
  }, [bookings]);

  // Lọc danh sách Đặt chỗ
  const filteredBookings = useMemo(() => {
    return bookings.filter((item) => {
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        String(item.id).toLowerCase().includes(term) ||
        (item.apartmentCode && item.apartmentCode.toLowerCase().includes(term)) ||
        (item.residentName && item.residentName.toLowerCase().includes(term)) ||
        (item.facilityName && item.facilityName.toLowerCase().includes(term)) ||
        (item.phone && item.phone.includes(term));

      const matchFacility =
        filterFacility === "all" ||
        String(item.facilityId) === filterFacility ||
        item.facilityName === filterFacility;

      let matchStatus = true;
      if (filterStatus !== "all") {
        if (filterStatus === "CONFIRMED") {
          matchStatus = item.status === "CONFIRMED" || item.status === "APPROVED";
        } else {
          matchStatus = item.status === filterStatus;
        }
      }

      return matchSearch && matchFacility && matchStatus;
    }).sort((a, b) => {
      const dateB = new Date(b.createdAt || b.bookingDate || 0).getTime();
      const dateA = new Date(a.createdAt || a.bookingDate || 0).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return (b.id || 0) - (a.id || 0);
    });
  }, [bookings, searchTerm, filterFacility, filterStatus]);

  // Lọc danh sách Tiện ích
  const filteredFacilities = useMemo(() => {
    return facilities.filter((f) => {
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        (f.name && f.name.toLowerCase().includes(term)) ||
        (f.location && f.location.toLowerCase().includes(term)) ||
        (f.description && f.description.toLowerCase().includes(term));

      const matchStatus = filterStatus === "all" || f.status === filterStatus;

      return matchSearch && matchStatus;
    });
  }, [facilities, searchTerm, filterStatus]);

  // Phân trang
  const activeList = activeTab === "bookings" ? filteredBookings : filteredFacilities;
  const totalElements = activeList.length;
  const totalPages = Math.ceil(totalElements / pageSize) || 1;
  const displayItems = activeList.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize
  );

  // Submit tạo lịch đặt chỗ mới từ Admin
  const handleSubmitBooking = async (form, calculation) => {
    if (!form.residentId) {
      toast.warning("Vui lòng chọn cư dân đặt chỗ!");
      return;
    }
    if (!form.facilityId) {
      toast.warning("Vui lòng chọn tiện ích!");
      return;
    }
    if (!calculation.isValidTime) {
      toast.warning(calculation.message || "Khung giờ đặt không hợp lệ!");
      return;
    }

    setSubmittingBooking(true);
    try {
      await facilityApi.createBooking({
        residentId: Number(form.residentId),
        facilityId: Number(form.facilityId),
        bookingDate: form.bookingDate,
        startTime: form.startTime.length === 5 ? `${form.startTime}:00` : form.startTime,
        endTime: form.endTime.length === 5 ? `${form.endTime}:00` : form.endTime,
        status: form.status || "CONFIRMED",
        note: form.note,
      });
      toast.success("Tạo lịch đặt chỗ mới thành công!");
      setShowBookingModal(false);
      loadData();
    } catch (err) {
      console.error("Lỗi tạo lịch đặt chỗ:", err);
      toast.error(err.response?.data?.message || "Không thể tạo lịch đặt chỗ vào lúc này");
    } finally {
      setSubmittingBooking(false);
    }
  };

  // Mở modal thêm tiện ích
  const handleOpenAddFacility = () => {
    setEditingFacility(null);
    setFacilityForm({
      name: "",
      location: "",
      capacity: "30",
      fee: "150000",
      pricePerHour: "150000",
      openingTime: "06:00",
      closingTime: "22:00",
      status: "ACTIVE",
      description: "",
    });
    setShowFacilityModal(true);
  };

  // Mở modal sửa tiện ích
  const handleOpenEditFacility = (fc) => {
    setEditingFacility(fc);
    setFacilityForm({
      name: fc.name || "",
      location: fc.location || "",
      capacity: fc.capacity ? String(fc.capacity) : "",
      fee: fc.fee !== undefined ? String(fc.fee) : "0",
      pricePerHour: fc.fee !== undefined ? String(fc.fee) : "0",
      openingTime: fc.openingTime ? fc.openingTime.substring(0, 5) : "06:00",
      closingTime: fc.closingTime ? fc.closingTime.substring(0, 5) : "22:00",
      status: fc.status || "ACTIVE",
      description: fc.description || "",
    });
    setShowFacilityModal(true);
  };

  // Submit Lưu tiện ích (Thêm mới hoặc Cập nhật)
  const handleSubmitFacility = async (e) => {
    e.preventDefault();
    if (!facilityForm.name.trim()) {
      toast.warning("Vui lòng nhập tên tiện ích!");
      return;
    }
    if (!facilityForm.location.trim()) {
      toast.warning("Vui lòng nhập vị trí khu vực của tiện ích!");
      return;
    }

    const payload = {
      name: facilityForm.name.trim(),
      location: facilityForm.location.trim(),
      capacity: facilityForm.capacity ? Number(facilityForm.capacity) : null,
      fee: Number(facilityForm.fee || facilityForm.pricePerHour) || 0,
      openingTime: facilityForm.openingTime
        ? facilityForm.openingTime.length === 5
          ? `${facilityForm.openingTime}:00`
          : facilityForm.openingTime
        : null,
      closingTime: facilityForm.closingTime
        ? facilityForm.closingTime.length === 5
          ? `${facilityForm.closingTime}:00`
          : facilityForm.closingTime
        : null,
      status: facilityForm.status || "ACTIVE",
      description: facilityForm.description || "",
    };

    try {
      if (editingFacility) {
        await facilityApi.update(editingFacility.id, payload);
        toast.success(`Cập nhật tiện ích "${payload.name}" thành công!`);
      } else {
        await facilityApi.create(payload);
        toast.success(`Thêm mới tiện ích "${payload.name}" thành công!`);
      }
      setShowFacilityModal(false);
      loadData();
    } catch (err) {
      console.error("Lỗi lưu tiện ích:", err);
      toast.error(err.response?.data?.message || "Không thể lưu thông tin tiện ích");
    }
  };

  // Duyệt đơn đặt chỗ
  const handleApprove = async (bk) => {
    try {
      await facilityApi.changeBookingStatus(bk.id, "CONFIRMED");
      toast.success(`Đã phê duyệt yêu cầu đặt chỗ #${bk.id}!`);
      setSelectedBooking(null);
      loadData();
    } catch (err) {
      console.error("Lỗi duyệt đặt chỗ:", err);
      toast.error(err.response?.data?.message || "Không thể phê duyệt đơn đặt chỗ");
    }
  };

  // Từ chối đơn đặt chỗ
  const handleReject = async (bk) => {
    if (!window.confirm(`Bạn có chắc chắn muốn từ chối đơn đặt chỗ #${bk.id} không?`)) return;
    try {
      await facilityApi.changeBookingStatus(bk.id, "REJECTED");
      toast.success(`Đã từ chối đơn đặt chỗ #${bk.id}!`);
      setSelectedBooking(null);
      loadData();
    } catch (err) {
      console.error("Lỗi từ chối đặt chỗ:", err);
      toast.error(err.response?.data?.message || "Không thể từ chối đơn đặt chỗ");
    }
  };

  // Hoàn thành đơn đặt chỗ
  const handleComplete = async (bk) => {
    try {
      await facilityApi.changeBookingStatus(bk.id, "COMPLETED");
      toast.success(`Đã chuyển đơn đặt chỗ #${bk.id} sang hoàn thành!`);
      setSelectedBooking(null);
      loadData();
    } catch (err) {
      console.error("Lỗi hoàn thành đặt chỗ:", err);
      toast.error(err.response?.data?.message || "Không thể cập nhật trạng thái");
    }
  };

  // Xóa mục đã chọn (đơn đặt chỗ hoặc tiện ích)
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "booking") {
        await facilityApi.deleteBooking(deleteTarget.item.id);
        toast.success(`Đã xóa đơn đặt chỗ #${deleteTarget.item.id}!`);
      } else {
        await facilityApi.delete(deleteTarget.item.id);
        toast.success(`Đã xóa tiện ích "${deleteTarget.item.name}"!`);
      }
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error("Lỗi xóa:", err);
      toast.error(err.response?.data?.message || "Không thể xóa bản ghi đã chọn");
    } finally {
      setDeleting(false);
    }
  };

  // Render Status Badge
  const renderStatusBadge = (st) => {
    switch (st) {
      case "CONFIRMED":
      case "APPROVED":
        return <span className="status-pill success"><CheckCircle2 size={12} /> Đã xác nhận</span>;
      case "PENDING":
        return <span className="status-pill warning"><Clock size={12} /> Chờ duyệt</span>;
      case "COMPLETED":
        return <span className="status-pill info"><CheckCircle2 size={12} /> Đã sử dụng</span>;
      case "CANCELLED":
        return <span className="status-pill danger"><X size={12} /> Đã hủy</span>;
      case "REJECTED":
        return <span className="status-pill danger"><XCircle size={12} /> Từ chối</span>;
      default:
        return <span className="status-pill info">{st || "Chờ xử lý"}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* ================= BANNER & TIÊU ĐỀ CHUẨN ================= */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Quản Lý Tiện Ích & Đặt Chỗ</h1>
          <p className="dash-heading-subtitle">
            Hệ thống quản lý dịch vụ tiện ích chung cư, phê duyệt lịch sử dụng và kết chuyển chi phí vào hóa đơn căn hộ.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          {activeTab === "bookings" ? (
            <button
              type="button"
              className="btn-brand-primary"
              onClick={() => setShowBookingModal(true)}
            >
              <Plus size={14} /> Thêm Lịch Đặt Chỗ
            </button>
          ) : (
            <button
              type="button"
              className="btn-brand-primary"
              onClick={handleOpenAddFacility}
            >
              <Plus size={14} /> Thêm Tiện Ích Mới
            </button>
          )}
        </div>
      </div>

      {/* ================= THẺ KPI CHỈ SỐ ĐỒNG BỘ ================= */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tổng Lượt Đặt Chỗ</span>
            <div className="kpi-icon-pill">
              <Calendar size={18} />
            </div>
          </div>
          <div className="kpi-card-number">{stats.total}</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">Toàn bộ hồ sơ đặt chỗ</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Chờ Phê Duyệt</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: stats.pending > 0 ? "var(--ad-warning-bg)" : undefined,
                color: stats.pending > 0 ? "var(--ad-warning)" : undefined,
                border: stats.pending > 0 ? "1px solid var(--ad-warning-border)" : undefined,
              }}
            >
              <Clock size={18} />
            </div>
          </div>
          <div
            className="kpi-card-number"
            style={{ color: stats.pending > 0 ? "var(--ad-warning)" : undefined }}
          >
            {stats.pending}
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              {stats.pending > 0 ? "Cần xét duyệt ngay" : "Không có đơn chờ duyệt"}
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đã Xác Nhận</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: "var(--ad-success-bg)",
                color: "var(--ad-success)",
                border: "1px solid var(--ad-success-border)",
              }}
            >
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-card-number" style={{ color: "var(--ad-success)" }}>
            {stats.confirmed}
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">Lịch đặt hợp lệ sẵn sàng</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tiện Ích Nội Khu</span>
            <div className="kpi-icon-pill">
              <Sparkles size={18} />
            </div>
          </div>
          <div className="kpi-card-number">{facilities.length}</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">
              <strong className="text-emerald-600">
                {facilities.filter((f) => f.status === "ACTIVE").length}
              </strong>{" "}
              tiện ích đang mở cửa
            </span>
          </div>
        </div>
      </div>

      {/* ================= BẢNG DANH SÁCH CHÍNH ================= */}
      <div className="table-section-card">
        {/* Navigation Tabs Header */}
        <div className="facility-nav-wrapper">
          {/* Segmented Pill Tabs */}
          <div className="facility-segmented-tabs">
            <button
              type="button"
              className={`facility-tab-btn ${activeTab === "bookings" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("bookings");
                setCurrentPage(0);
                setFilterStatus("all");
              }}
            >
              <Calendar size={15} />
              <span>Lịch Đặt Chỗ Của Cư Dân</span>
              <span className="facility-tab-badge">{bookings.length}</span>
            </button>

            <button
              type="button"
              className={`facility-tab-btn ${activeTab === "facilities" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("facilities");
                setCurrentPage(0);
                setFilterStatus("all");
              }}
            >
              <Sparkles size={15} />
              <span>Danh Mục Tiện Ích Chung Cư</span>
              <span className="facility-tab-badge">{facilities.length}</span>
            </button>
          </div>

          {/* Nút hành động nhanh bên phải của thanh Tab 
          <div className="flex items-center gap-2">
            {activeTab === "facilities" && (
              <button
                type="button"
                className="btn-brand-primary"
                onClick={handleOpenAddFacility}
                style={{ height: 36, padding: "0 14px", fontSize: 13 }}
              >
                <Plus size={14} /> Thêm Tiện Ích Mới
              </button>
            )}
          </div>*/}
        </div>

        {/* Thanh tìm kiếm & Bộ lọc hiện đại */}
        <div className="table-toolbar-head">
          <div className="toolbar-controls-cluster">
            {/* Hộp tìm kiếm cao cấp */}
            <div className="table-search-input" style={{ width: 290 }}>
              <Search size={14} className="text-stone-400 shrink-0" />
              <input
                type="text"
                placeholder={
                  activeTab === "bookings"
                    ? "Tìm mã đơn, tên cư dân, căn hộ, SĐT..."
                    : "Tìm tên tiện ích, vị trí khu vực..."
                }
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="table-search-clear"
                  title="Xóa tìm kiếm"
                  onClick={() => {
                    setSearchTerm("");
                    setCurrentPage(0);
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Lọc Tiện ích (chỉ áp dụng cho tab bookings) */}
            {activeTab === "bookings" && (
              <select
                className="filter-select"
                value={filterFacility}
                onChange={(e) => {
                  setFilterFacility(e.target.value);
                  setCurrentPage(0);
                }}
              >
                <option value="all">-- Tất cả tiện ích --</option>
                {facilities.map((f) => (
                  <option key={f.id} value={String(f.id)}>
                    {f.name}
                  </option>
                ))}
              </select>
            )}

            {/* Lọc Trạng thái */}
            <select
              className="filter-select"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">-- Tất cả trạng thái --</option>
              {activeTab === "bookings" ? (
                <>
                  <option value="PENDING">Chờ phê duyệt</option>
                  <option value="CONFIRMED">Đã xác nhận</option>
                  <option value="COMPLETED">Đã sử dụng</option>
                  <option value="CANCELLED">Đã hủy</option>
                  <option value="REJECTED">Từ chối</option>
                </>
              ) : (
                <>
                  <option value="ACTIVE">Hoạt động (Sẵn sàng)</option>
                  <option value="MAINTENANCE">Đang bảo trì</option>
                  <option value="INACTIVE">Tạm ngưng phục vụ</option>
                </>
              )}
            </select>

            {/* Nút đặt lại bộ lọc */}
            {(searchTerm || filterStatus !== "all" || (activeTab === "bookings" && filterFacility !== "all")) && (
              <button
                type="button"
                className="filter-reset-btn"
                title="Đặt lại toàn bộ bộ lọc"
                onClick={() => {
                  setSearchTerm("");
                  setFilterFacility("all");
                  setFilterStatus("all");
                  setCurrentPage(0);
                }}
              >
                <RotateCcw size={13} />
                <span>Đặt lại</span>
              </button>
            )}
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Tổng cộng: <strong>{totalElements}</strong> {activeTab === "bookings" ? "lượt đặt chỗ" : "tiện ích"}
          </div>
        </div>

        {/* Nội dung bảng danh sách */}
        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải dữ liệu từ máy chủ...</span>
          </div>
        ) : displayItems.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Sparkles size={26} />
            </div>
            <div className="empty-state-title">
              {activeTab === "bookings" ? "Chưa có lượt đặt chỗ nào" : "Chưa có danh mục tiện ích"}
            </div>
            <p className="empty-state-desc">
              Không tìm thấy bản ghi nào phù hợp với bộ lọc tìm kiếm hiện tại.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              {activeTab === "bookings" ? (
                /* BẢNG 1: LỊCH ĐẶT CHỖ CỦA CƯ DÂN */
                <>
                  <thead>
                    <tr>
                      <th style={{ width: 90 }}>Mã Đơn</th>
                      <th>Tiện Ích Đặt Chỗ</th>
                      <th>Căn Hộ Đăng Ký</th>
                      <th>Ngày & Khung Giờ</th>
                      <th style={{ textAlign: "center", width: 100 }}>Thời Lượng</th>
                      <th>Tổng Phí</th>
                      <th>Trạng Thái</th>
                      <th style={{ textAlign: "right", width: 140 }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayItems.map((item) => {
                      const totalFee = Number(item.totalAmount ?? item.totalFee ?? 0);
                      const timeStr = item.startTime && item.endTime
                        ? `${item.startTime.substring(0, 5)} - ${item.endTime.substring(0, 5)}`
                        : item.timeSlot || "--";

                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedBooking(item)}
                          style={{ cursor: "pointer" }}
                          className="hover:bg-blue-50/40 transition-colors"
                        >
                          <td>
                            <div className="apartment-cell">
                              <span className="apt-badge">#{item.id}</span>
                            </div>
                          </td>
                          <td>
                            <strong className="resident-name-title font-semibold text-stone-900 block">
                              {item.facilityName}
                            </strong>
                            {item.note && (
                              <span className="resident-sub-info line-clamp-1 italic text-stone-500">
                                {item.note}
                              </span>
                            )}
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <span className="apt-badge bg-stone-100 text-stone-800 border-stone-200">
                                {item.apartmentCode || "Chưa gán"}
                              </span>
                              <div>
                                <span className="font-semibold text-xs text-stone-900 block">
                                  {item.residentName || "Cư dân"}
                                </span>
                                {item.phone && (
                                  <span className="resident-sub-info">{item.phone}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="font-semibold text-xs text-stone-900 block">
                              {item.bookingDate}
                            </span>
                            <span className="text-[11px] text-stone-500 font-mono flex items-center gap-1 mt-0.5">
                              <Clock size={11} className="text-stone-400" /> {timeStr}
                            </span>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <span className="text-xs text-stone-700 font-medium">
                              {item.durationHours ? `${item.durationHours} giờ` : "--"}
                            </span>
                          </td>
                          <td>
                            <span className="font-bold text-xs text-emerald-700 font-mono">
                              {totalFee > 0 ? `${totalFee.toLocaleString("vi-VN")} ₫` : "Miễn phí"}
                            </span>
                          </td>
                          <td>{renderStatusBadge(item.status)}</td>
                          <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                className="table-action-btn text-blue-600 hover:text-blue-800"
                                title="Xem chi tiết"
                                onClick={() => setSelectedBooking(item)}
                              >
                                <Eye size={14} />
                              </button>

                              {/* Nút Duyệt / Từ chối nếu PENDING */}
                              {item.status === "PENDING" && (
                                <>
                                  <button
                                    type="button"
                                    className="table-action-btn text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                                    title="Phê duyệt lịch đặt"
                                    onClick={() => handleApprove(item)}
                                  >
                                    <Check size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="table-action-btn text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                                    title="Từ chối lịch đặt"
                                    onClick={() => handleReject(item)}
                                  >
                                    <XCircle size={14} />
                                  </button>
                                </>
                              )}

                              {/* Nút Hoàn thành nếu đã CONFIRMED */}
                              {(item.status === "CONFIRMED" || item.status === "APPROVED") && (
                                <button
                                  type="button"
                                  className="table-action-btn text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50"
                                  title="Đánh dấu đã sử dụng xong"
                                  onClick={() => handleComplete(item)}
                                >
                                  <CheckCircle2 size={14} />
                                </button>
                              )}

                              <button
                                type="button"
                                className="table-action-btn text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                                title="Xóa lịch đặt"
                                onClick={() => setDeleteTarget({ type: "booking", item })}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </>
              ) : (
                /* BẢNG 2: DANH MỤC TIỆN ÍCH CHUNG CƯ */
                <>
                  <thead>
                    <tr>
                      <th>Tên Tiện Ích</th>
                      <th>Vị Trí Khu Vực</th>
                      <th style={{ textAlign: "center" }}>Sức Chứa</th>
                      <th>Giờ Hoạt Động</th>
                      <th>Đơn Giá Thuê</th>
                      <th>Trạng Thái</th>
                      <th>Mô Tả Tiện Ích</th>
                      <th style={{ textAlign: "right", width: 100 }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayItems.map((fc) => {
                      const openStr = fc.openingTime ? fc.openingTime.substring(0, 5) : "06:00";
                      const closeStr = fc.closingTime ? fc.closingTime.substring(0, 5) : "22:00";
                      const feeVal = Number(fc.fee !== undefined ? fc.fee : fc.pricePerHour || 0);

                      return (
                        <tr key={fc.id} className="hover:bg-blue-50/40 transition-colors">
                          <td>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center font-bold text-xs shrink-0">
                                <Sparkles size={14} />
                              </div>
                              <span className="resident-name-title font-semibold text-stone-900">{fc.name}</span>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-1.5 text-xs text-stone-700">
                              <MapPin size={13} className="text-stone-400 shrink-0" />
                              <span>{fc.location || "Chưa rõ"}</span>
                            </div>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <span className="text-xs text-stone-700 font-medium">
                              {fc.capacity ? `${fc.capacity} người` : "--"}
                            </span>
                          </td>
                          <td>
                            <span className="font-mono text-xs font-semibold text-stone-800 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                              {openStr} - {closeStr}
                            </span>
                          </td>
                          <td>
                            <span className="font-bold text-xs text-stone-900 font-mono">
                              {feeVal > 0 ? `${feeVal.toLocaleString("vi-VN")} ₫/h` : "Miễn phí"}
                            </span>
                          </td>
                          <td>
                            {fc.status === "ACTIVE" ? (
                              <span className="status-pill success"><CheckCircle2 size={12} /> Hoạt động</span>
                            ) : fc.status === "MAINTENANCE" ? (
                              <span className="status-pill warning"><AlertTriangle size={12} /> Bảo trì</span>
                            ) : (
                              <span className="status-pill danger"><X size={12} /> Tạm ngưng</span>
                            )}
                          </td>
                          <td>
                            <span className="text-xs text-stone-500 line-clamp-1">
                              {fc.description || "Không có mô tả"}
                            </span>
                          </td>
                          <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                className="table-action-btn text-amber-600 hover:text-amber-800 hover:bg-amber-50"
                                title="Chỉnh sửa tiện ích"
                                onClick={() => handleOpenEditFacility(fc)}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                className="table-action-btn text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                                title="Xóa tiện ích"
                                onClick={() => setDeleteTarget({ type: "facility", item: fc })}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </>
              )}
            </table>

            {/* Phân trang đồng bộ */}
            <ApartmentPagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              loading={loading}
              setCurrentPage={setCurrentPage}
              setPageSize={setPageSize}
            />
          </div>
        )}
      </div>

      {/* ================= MODAL CHI TIẾT ĐẶT CHỖ ================= */}
      <BookingDetailModal
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onApprove={handleApprove}
        onReject={handleReject}
        getStatusBadge={renderStatusBadge}
      />

      {/* ================= MODAL THÊM LỊCH ĐẶT CHỖ MỚI (ADMIN) ================= */}
      <BookingFormModal
        show={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        facilities={facilities}
        residents={residents}
        onSubmit={handleSubmitBooking}
        submitting={submittingBooking}
      />

      {/* ================= MODAL THÊM / SỬA TIỆN ÍCH ================= */}
      <FacilityFormModal
        show={showFacilityModal}
        onClose={() => setShowFacilityModal(false)}
        editingFacility={editingFacility}
        facilityForm={facilityForm}
        setFacilityForm={setFacilityForm}
        onSubmit={handleSubmitFacility}
      />

      {/* ================= MODAL XÁC NHẬN XÓA ================= */}
      <BookingDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />
    </div>
  );
}

export default FacilityBookingList;