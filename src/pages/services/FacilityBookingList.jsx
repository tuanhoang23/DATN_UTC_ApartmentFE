import React, { useState, useMemo } from "react";
import {
  Sparkles,
  Plus,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Calendar,
  X,
  Edit2,
  Trash2,
  Users,
  MapPin,
  AlertCircle
} from "lucide-react";
import ApartmentPagination from "../../components/common/Pagination";
import BookingDetailModal from "../../components/facilities/BookingDetailModal";
import BookingFormModal from "../../components/facilities/BookingFormModal";
import FacilityFormModal from "../../components/facilities/FacilityFormModal";
import BookingDeleteModal from "../../components/facilities/BookingDeleteModal";
import { toast } from "react-toastify";

// Danh mục các tiện ích chung cư
const initialFacilities = [
  {
    id: 1,
    name: "Vườn Nướng BBQ Sân Thượng",
    location: "Tầng 30 - Tháp A",
    capacity: "20 - 30 người / chòi",
    pricePerHour: 200000,
    openTime: "16:00 - 22:00",
    status: "ACTIVE",
    description: "Khu nướng ngoài trời view toàn cảnh thành phố, trang bị sẵn bếp than và bàn ghế tiệc.",
  },
  {
    id: 2,
    name: "Phòng Sinh Hoạt Cộng Đồng",
    location: "Tầng 2 - Tháp B",
    capacity: "50 - 100 người",
    pricePerHour: 300000,
    openTime: "08:00 - 21:00",
    status: "ACTIVE",
    description: "Hội trường đa năng phục vụ hội nghị cư dân, tiệc sinh nhật và sự kiện tòa nhà.",
  },
  {
    id: 3,
    name: "Sân Tennis Ngoài Trời",
    location: "Khuôn viên công viên",
    capacity: "4 - 8 người",
    pricePerHour: 150000,
    openTime: "06:00 - 21:00",
    status: "ACTIVE",
    description: "Sân tiêu chuẩn thi đấu, có hệ thống đèn chiếu sáng ban đêm cao áp.",
  },
  {
    id: 4,
    name: "Bể Bơi Vô Cực",
    location: "Tầng 5 - Khối đế",
    capacity: "50 người",
    pricePerHour: 0,
    openTime: "06:00 - 20:00",
    status: "ACTIVE",
    description: "Bể bơi nước ấm 4 mùa có khu vực bơi riêng cho trẻ em, miễn phí cho cư dân.",
  },
];

// Danh sách phiếu đặt chỗ tiện ích của cư dân
const initialMockBookings = [
  {
    id: "BK-9021",
    facilityName: "Vườn Nướng BBQ Sân Thượng",
    apartmentCode: "B-1403",
    residentName: "Đỗ Quốc Huy",
    phone: "0908.222.111",
    bookingDate: "25/10/2026",
    timeSlot: "18:00 - 21:00 (3 Giờ)",
    guestCount: 15,
    depositAmount: 500000,
    totalFee: 600000,
    status: "APPROVED", // PENDING (Chờ duyệt) | APPROVED (Đã duyệt) | COMPLETED (Đã sử dụng) | CANCELLED (Hủy)
    notes: "Tiệc sinh nhật gia đình, yêu cầu chuẩn bị thêm 2 vỉ nướng than.",
    createdAt: "20/10/2026 15:30",
  },
  {
    id: "BK-9020",
    facilityName: "Sân Tennis Ngoài Trời",
    apartmentCode: "A-1204",
    residentName: "Nguyễn Văn An",
    phone: "0903.123.456",
    bookingDate: "24/10/2026",
    timeSlot: "06:00 - 08:00 (2 Giờ)",
    guestCount: 4,
    depositAmount: 0,
    totalFee: 300000,
    status: "APPROVED",
    notes: "Đánh giao lưu câu lạc bộ sáng thứ 7.",
    createdAt: "21/10/2026 08:00",
  },
  {
    id: "BK-9019",
    facilityName: "Phòng Sinh Hoạt Cộng Đồng",
    apartmentCode: "A-0305",
    residentName: "Lê Hoàng Long",
    phone: "0988.777.666",
    bookingDate: "26/10/2026",
    timeSlot: "09:00 - 12:00 (3 Giờ)",
    guestCount: 40,
    depositAmount: 1000000,
    totalFee: 900000,
    status: "PENDING",
    notes: "Họp câu lạc bộ người cao tuổi tòa nhà.",
    createdAt: "21/10/2026 10:15",
  },
  {
    id: "BK-9018",
    facilityName: "Vườn Nướng BBQ Sân Thượng",
    apartmentCode: "B-0802",
    residentName: "Trần Thị Mai",
    phone: "0912.888.999",
    bookingDate: "23/10/2026",
    timeSlot: "17:30 - 20:30 (3 Giờ)",
    guestCount: 10,
    depositAmount: 500000,
    totalFee: 600000,
    status: "PENDING",
    notes: "Đăng ký chòi nướng số 2 view hoàng hôn.",
    createdAt: "21/10/2026 14:00",
  },
  {
    id: "BK-9015",
    facilityName: "Sân Tennis Ngoài Trời",
    apartmentCode: "A-0708",
    residentName: "Vũ Hoài Thu",
    phone: "0977.444.333",
    bookingDate: "18/10/2026",
    timeSlot: "17:00 - 19:00 (2 Giờ)",
    guestCount: 4,
    depositAmount: 0,
    totalFee: 300000,
    status: "COMPLETED",
    notes: "Đã sử dụng và bàn giao sân sạch sẽ.",
    createdAt: "16/10/2026 09:20",
  },
];

function FacilityBookingList() {
  // Tab danh mục đồng bộ: "bookings" (Lịch đặt chỗ) hoặc "facilities" (Danh mục tiện ích)
  const [activeTab, setActiveTab] = useState("bookings");

  const [bookings, setBookings] = useState(initialMockBookings);
  const [facilities, setFacilities] = useState(initialFacilities);
  const [loading, setLoading] = useState(false);

  // Bộ lọc, tìm kiếm và phân trang
  const [searchTerm, setSearchTerm] = useState("");
  const [filterFacility, setFilterFacility] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Modal Chi tiết
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Modal Tạo / Sửa
  const [showModal, setShowModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [formData, setFormData] = useState({
    facilityName: "Vườn Nướng BBQ Sân Thượng",
    apartmentCode: "",
    residentName: "",
    phone: "",
    bookingDate: "",
    timeSlot: "18:00 - 21:00",
    guestCount: 6,
    depositAmount: 500000,
    totalFee: 600000,
    status: "PENDING",
    notes: "",
  });

  // Modal Thêm / Sửa tiện ích
  const [showFacilityModal, setShowFacilityModal] = useState(false);
  const [editingFacility, setEditingFacility] = useState(null);
  const [facilityForm, setFacilityForm] = useState({
    name: "",
    location: "",
    capacity: "",
    pricePerHour: "",
    openTime: "",
    status: "ACTIVE",
    description: "",
  });

  // Modal Xóa
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'booking' | 'facility', item }

  // Lọc danh sách Đặt chỗ
  const filteredBookings = useMemo(() => {
    return bookings.filter((item) => {
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        item.id.toLowerCase().includes(term) ||
        item.apartmentCode.toLowerCase().includes(term) ||
        item.residentName.toLowerCase().includes(term) ||
        item.facilityName.toLowerCase().includes(term);

      const matchFacility = filterFacility === "all" || item.facilityName === filterFacility;
      const matchStatus = filterStatus === "all" || item.status === filterStatus;

      return matchSearch && matchFacility && matchStatus;
    });
  }, [bookings, searchTerm, filterFacility, filterStatus]);

  // Lọc danh sách Tiện ích
  const filteredFacilities = useMemo(() => {
    return facilities.filter((f) => {
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        f.name.toLowerCase().includes(term) ||
        f.location.toLowerCase().includes(term) ||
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

  // Mở modal tạo mới đặt chỗ
  const handleOpenAddBooking = () => {
    setEditingBooking(null);
    setFormData({
      facilityName: facilities[0]?.name || "Vườn Nướng BBQ Sân Thượng",
      apartmentCode: "",
      residentName: "",
      phone: "",
      bookingDate: "25/10/2026",
      timeSlot: "18:00 - 21:00",
      guestCount: 8,
      depositAmount: 500000,
      totalFee: 600000,
      status: "APPROVED",
      notes: "",
    });
    setShowModal(true);
  };

  // Mở modal sửa đặt chỗ
  const handleOpenEditBooking = (item) => {
    setEditingBooking(item);
    setFormData({
      facilityName: item.facilityName,
      apartmentCode: item.apartmentCode,
      residentName: item.residentName,
      phone: item.phone,
      bookingDate: item.bookingDate,
      timeSlot: item.timeSlot,
      guestCount: item.guestCount,
      depositAmount: item.depositAmount,
      totalFee: item.totalFee,
      status: item.status,
      notes: item.notes || "",
    });
    setShowModal(true);
  };

  // Submit Lưu đặt chỗ
  const handleSubmitBooking = (e) => {
    e.preventDefault();
    if (!formData.apartmentCode.trim()) {
      toast.warning("Vui lòng nhập mã căn hộ!");
      return;
    }

    if (editingBooking) {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === editingBooking.id
            ? {
                ...b,
                ...formData,
                guestCount: Number(formData.guestCount),
                depositAmount: Number(formData.depositAmount),
                totalFee: Number(formData.totalFee),
              }
            : b
        )
      );
      toast.success("Cập nhật thông tin đặt chỗ thành công!");
    } else {
      const nextId = `BK-${Math.floor(9000 + Math.random() * 900)}`;
      const newBk = {
        id: nextId,
        ...formData,
        guestCount: Number(formData.guestCount),
        depositAmount: Number(formData.depositAmount),
        totalFee: Number(formData.totalFee),
        createdAt: new Date().toLocaleString("vi-VN"),
      };
      setBookings((prev) => [newBk, ...prev]);
      toast.success("Đăng ký đặt chỗ tiện ích thành công!");
    }
    setShowModal(false);
  };

  // Mở modal thêm tiện ích
  const handleOpenAddFacility = () => {
    setEditingFacility(null);
    setFacilityForm({
      name: "",
      location: "",
      capacity: "20 - 30 người",
      pricePerHour: "150000",
      openTime: "08:00 - 21:00",
      status: "ACTIVE",
      description: "",
    });
    setShowFacilityModal(true);
  };

  // Mở modal sửa tiện ích
  const handleOpenEditFacility = (fc) => {
    setEditingFacility(fc);
    setFacilityForm({
      name: fc.name,
      location: fc.location,
      capacity: fc.capacity,
      pricePerHour: String(fc.pricePerHour),
      openTime: fc.openTime,
      status: fc.status,
      description: fc.description || "",
    });
    setShowFacilityModal(true);
  };

  // Submit Lưu tiện ích
  const handleSubmitFacility = (e) => {
    e.preventDefault();
    if (!facilityForm.name.trim()) {
      toast.warning("Vui lòng nhập tên tiện ích!");
      return;
    }

    if (editingFacility) {
      setFacilities((prev) =>
        prev.map((f) =>
          f.id === editingFacility.id
            ? {
                ...f,
                ...facilityForm,
                pricePerHour: Number(facilityForm.pricePerHour) || 0,
              }
            : f
        )
      );
      toast.success("Cập nhật thông tin tiện ích thành công!");
    } else {
      const nextId = facilities.length > 0 ? Math.max(...facilities.map((f) => f.id)) + 1 : 1;
      const newFc = {
        id: nextId,
        ...facilityForm,
        pricePerHour: Number(facilityForm.pricePerHour) || 0,
      };
      setFacilities((prev) => [newFc, ...prev]);
      toast.success("Thêm tiện ích mới thành công!");
    }
    setShowFacilityModal(false);
  };

  // Duyệt nhanh
  const handleApprove = (bk) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bk.id ? { ...b, status: "APPROVED" } : b))
    );
    setSelectedBooking(null);
    toast.success(`Đã phê duyệt yêu cầu đặt chỗ ${bk.id}!`);
  };

  // Xóa
  const handleConfirmDelete = () => {
    if (!deleteTarget) return;

    if (deleteTarget.type === "booking") {
      setBookings((prev) => prev.filter((b) => b.id !== deleteTarget.item.id));
      toast.success(`Đã xóa phiếu đặt chỗ ${deleteTarget.item.id}!`);
    } else {
      setFacilities((prev) => prev.filter((f) => f.id !== deleteTarget.item.id));
      toast.success(`Đã xóa tiện ích "${deleteTarget.item.name}"!`);
    }
    setDeleteTarget(null);
  };

  // Render Status Badge
  const renderStatusBadge = (st) => {
    switch (st) {
      case "APPROVED":
        return <span className="status-pill success">Đã duyệt</span>;
      case "PENDING":
        return <span className="status-pill warning">Chờ duyệt</span>;
      case "COMPLETED":
        return <span className="status-pill info">Đã sử dụng</span>;
      case "CANCELLED":
        return <span className="status-pill danger">Đã hủy</span>;
      default:
        return <span className="status-pill info">{st}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* Tiêu đề & Hành động chuẩn hệ thống */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Quản Lý Tiện Ích & Đặt Chỗ</h1>
          <p className="dash-heading-subtitle">
            Hệ thống quản lý dịch vụ tiện ích chung cư, phê duyệt lịch sử dụng và biểu phí dịch vụ cho cư dân.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 300);
            }}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          {activeTab === "bookings" ? (
            <button type="button" className="btn-brand-primary" onClick={handleOpenAddBooking}>
              <Plus size={14} /> Đăng Ký Đặt Chỗ
            </button>
          ) : (
            <button type="button" className="btn-brand-primary" onClick={handleOpenAddFacility}>
              <Plus size={14} /> Thêm Tiện Ích Mới
            </button>
          )}
        </div>
      </div>

      {/* Bảng Dữ Liệu & Toolbar - Đồng bộ 100% với các màn hình chính */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="toolbar-controls-cluster">
            {/* Bộ chọn danh mục Tab đồng bộ */}
            <select
              className="filter-select font-semibold"
              value={activeTab}
              onChange={(e) => {
                setActiveTab(e.target.value);
                setCurrentPage(0);
                setSearchTerm("");
              }}
              style={{ fontWeight: 600, color: "var(--ad-ink)" }}
            >
              <option value="bookings">Lịch đặt chỗ của cư dân ({bookings.length})</option>
              <option value="facilities">Danh mục tiện ích chung cư ({facilities.length})</option>
            </select>

            {/* Tìm kiếm */}
            <div className="table-search-input" style={{ width: 280 }}>
              <Search size={14} className="text-stone-400" />
              <input
                type="text"
                placeholder={
                  activeTab === "bookings"
                    ? "Tìm mã phiếu, căn hộ, tiện ích..."
                    : "Tìm tên tiện ích, vị trí..."
                }
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
            </div>

            {/* Lọc Tiện ích (khi ở Tab Đặt chỗ) */}
            {activeTab === "bookings" && (
              <select
                className="filter-select"
                value={filterFacility}
                onChange={(e) => {
                  setFilterFacility(e.target.value);
                  setCurrentPage(0);
                }}
              >
                <option value="all">Tất cả tiện ích</option>
                {facilities.map((f) => (
                  <option key={f.id} value={f.name}>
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
              <option value="all">Tất cả trạng thái</option>
              {activeTab === "bookings" ? (
                <>
                  <option value="PENDING">Chờ phê duyệt</option>
                  <option value="APPROVED">Đã phê duyệt</option>
                  <option value="COMPLETED">Đã sử dụng</option>
                </>
              ) : (
                <>
                  <option value="ACTIVE">Đang hoạt động</option>
                  <option value="MAINTENANCE">Đang bảo trì</option>
                </>
              )}
            </select>
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Tổng cộng: <strong>{totalElements}</strong> {activeTab === "bookings" ? "lượt đặt chỗ" : "tiện ích"}
          </div>
        </div>

        {/* Nội dung bảng danh sách */}
        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải dữ liệu...</span>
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
                      <th>Mã Phiếu</th>
                      <th>Tiện Ích Đặt Chỗ</th>
                      <th>Căn Hộ Đăng Ký</th>
                      <th>Ngày & Khung Giờ</th>
                      <th>Số Khách</th>
                      <th>Phí Dịch Vụ</th>
                      <th>Trạng Thái</th>
                      <th style={{ textAlign: "right" }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayItems.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedBooking(item)}
                        style={{ cursor: "pointer" }}
                        className="hover:bg-stone-50 transition-colors"
                      >
                        <td>
                          <span className="font-mono text-xs font-semibold bg-stone-100 px-2.5 py-1 rounded text-stone-800 border border-stone-200">
                            {item.id}
                          </span>
                        </td>
                        <td>
                          <span className="resident-name-title">{item.facilityName}</span>
                          <span className="resident-sub-info line-clamp-1">{item.notes}</span>
                        </td>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <div className="apartment-cell">
                              <span className="apt-badge">{item.apartmentCode}</span>
                            </div>
                            <div>
                              <span className="font-semibold text-xs text-stone-900">{item.residentName}</span>
                              <span className="resident-sub-info">{item.phone}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="font-semibold text-xs text-stone-900">{item.bookingDate}</span>
                          <span className="block text-[11px] text-stone-400">{item.timeSlot}</span>
                        </td>
                        <td>
                          <span className="text-xs text-stone-700">{item.guestCount} người</span>
                        </td>
                        <td>
                          <span className="font-bold text-xs text-stone-900 font-mono">
                            {item.totalFee.toLocaleString()} ₫
                          </span>
                        </td>
                        <td>{renderStatusBadge(item.status)}</td>
                        <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              className="table-action-btn"
                              title="Chỉnh sửa đặt chỗ"
                              onClick={() => handleOpenEditBooking(item)}
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              type="button"
                              className="table-action-btn text-rose-600 hover:text-rose-700"
                              title="Xóa đặt chỗ"
                              onClick={() => setDeleteTarget({ type: "booking", item })}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              ) : (
                /* BẢNG 2: DANH MỤC TIỆN ÍCH CHUNG CƯ */
                <>
                  <thead>
                    <tr>
                      <th>Tên Tiện Ích</th>
                      <th>Vị Trí Khu Vực</th>
                      <th>Sức Chứa</th>
                      <th>Giờ Hoạt Động</th>
                      <th>Đơn Giá Thuê</th>
                      <th>Trạng Thái</th>
                      <th>Mô Tả Tiện Ích</th>
                      <th style={{ textAlign: "right" }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayItems.map((fc) => (
                      <tr key={fc.id} className="hover:bg-stone-50 transition-colors">
                        <td>
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center font-bold text-stone-800 text-xs">
                              <Sparkles size={14} />
                            </div>
                            <span className="resident-name-title">{fc.name}</span>
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-1.5 text-xs text-stone-700">
                            <MapPin size={13} className="text-stone-400" />
                            <span>{fc.location}</span>
                          </div>
                        </td>
                        <td>
                          <span className="text-xs text-stone-700">{fc.capacity}</span>
                        </td>
                        <td>
                          <span className="font-mono text-xs font-semibold text-stone-800 bg-stone-100 px-2 py-0.5 rounded">
                            {fc.openTime}
                          </span>
                        </td>
                        <td>
                          <span className="font-bold text-xs text-stone-900 font-mono">
                            {fc.pricePerHour > 0 ? `${fc.pricePerHour.toLocaleString()} ₫/h` : "Miễn phí"}
                          </span>
                        </td>
                        <td>
                          <span className="status-pill success">
                            {fc.status === "ACTIVE" ? "Hoạt động" : "Bảo trì"}
                          </span>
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
                              className="table-action-btn"
                              title="Chỉnh sửa tiện ích"
                              onClick={() => handleOpenEditFacility(fc)}
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              type="button"
                              className="table-action-btn text-rose-600 hover:text-rose-700"
                              title="Xóa tiện ích"
                              onClick={() => setDeleteTarget({ type: "facility", item: fc })}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
            </table>

            {/* Phân trang đồng bộ 100% */}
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
        getStatusBadge={renderStatusBadge}
      />

      {/* ================= MODAL THÊM / SỬA ĐẶT CHỖ ================= */}
      <BookingFormModal
        show={showModal}
        onClose={() => setShowModal(false)}
        editingItem={editingBooking}
        formData={formData}
        setFormData={setFormData}
        facilities={facilities}
        onSubmit={handleSubmitBooking}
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
      />
    </div>
  );
}

export default FacilityBookingList;