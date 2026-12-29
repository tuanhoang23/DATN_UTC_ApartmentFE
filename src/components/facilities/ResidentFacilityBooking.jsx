import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Sparkles,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  X,
  Plus,
  RefreshCw,
  AlertTriangle,
  Flame,
  Trophy,
  CreditCard,
  Search,
  Waves,
  Dumbbell,
  XCircle
} from "lucide-react";
import facilityApi from "../../api/facilityApi";
import ConfirmModal from "../common/ConfirmModal";
import { toast } from "react-toastify";

export default function ResidentFacilityBooking({ 
  apartmentId = null,
  apartmentCode = "",
  residentName = "" 
}) {
  const [facilities, setFacilities] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [cancelBookingId, setCancelBookingId] = useState(null);
  const [cancellingBooking, setCancellingBooking] = useState(false);

  // Tìm kiếm & lọc Tiện ích + Lịch đặt
  const [facilityFilter, setFacilityFilter] = useState("ALL"); // ALL | ACTIVE | FREE
  const [facilitySearch, setFacilitySearch] = useState("");
  const [bookingTab, setBookingTab] = useState("ALL"); // ALL | PENDING | CONFIRMED | HISTORY

  // Khung giờ bận (đã bị đặt) trong ngày được chọn
  const [busySlots, setBusySlots] = useState([]);
  const [loadingBusySlots, setLoadingBusySlots] = useState(false);

  // Form đặt chỗ
  const [bookingForm, setBookingForm] = useState({
    facilityId: "",
    bookingDate: new Date().toISOString().split("T")[0],
    startTime: "09:00",
    endTime: "11:00",
    note: "",
  });

  // Đóng modal bằng phím Escape (Accessibility)
  useEffect(() => {
    if (!showBookingModal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowBookingModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showBookingModal]);

  // Tải danh sách tiện ích & lịch đặt của tôi từ Backend
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [facRes, bookRes] = await Promise.allSettled([
        facilityApi.getAll(),
        facilityApi.getMyBookings(),
      ]);

      if (facRes.status === "fulfilled") {
        const raw = facRes.value?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        setFacilities(list);
      }

      if (bookRes.status === "fulfilled") {
        const raw = bookRes.value?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        const sortedBookings = [...list].sort((a, b) => {
          const dateB = new Date(b.createdAt || b.bookingDate || 0).getTime();
          const dateA = new Date(a.createdAt || a.bookingDate || 0).getTime();
          if (dateB !== dateA) return dateB - dateA;
          return (b.id || 0) - (a.id || 0);
        });
        setMyBookings(sortedBookings);
      }
    } catch (err) {
      console.warn("Lỗi tải dữ liệu tiện ích:", err);
      toast.error("Không thể tải dữ liệu tiện ích lúc này");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Tải danh sách giờ đã đặt của tiện ích theo ngày
  const fetchBusySlots = useCallback(async (facilityId, date) => {
    if (!facilityId || !date) {
      setBusySlots([]);
      return;
    }
    setLoadingBusySlots(true);
    try {
      const res = await facilityApi.getBusySlots(facilityId, date);
      const raw = res?.data;
      const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
      setBusySlots(list);
    } catch (err) {
      console.warn("Lỗi tải khung giờ đã đặt:", err);
      setBusySlots([]);
    } finally {
      setLoadingBusySlots(false);
    }
  }, []);

  useEffect(() => {
    if (showBookingModal && bookingForm.facilityId && bookingForm.bookingDate) {
      fetchBusySlots(bookingForm.facilityId, bookingForm.bookingDate);
    }
  }, [showBookingModal, bookingForm.facilityId, bookingForm.bookingDate, fetchBusySlots]);

  // Thống kê nhanh của Cư Dân
  const residentStats = useMemo(() => {
    const totalBookings = myBookings.length;
    const pendingBookings = myBookings.filter((b) => b.status === "PENDING").length;
    const confirmedBookings = myBookings.filter(
      (b) => b.status === "CONFIRMED" || b.status === "APPROVED" || b.status === "BOOKED"
    ).length;

    const totalConfirmedFee = myBookings
      .filter((b) => b.status === "CONFIRMED" || b.status === "APPROVED" || b.status === "BOOKED")
      .reduce((sum, b) => sum + Number(b.totalAmount ?? b.totalFee ?? 0), 0);

    const activeFacilitiesCount = facilities.filter((f) => f.status === "ACTIVE").length;
    const freeFacilitiesCount = facilities.filter(
      (f) => Number(f.fee !== undefined ? f.fee : f.pricePerHour || 0) === 0
    ).length;

    return {
      totalBookings,
      pendingBookings,
      confirmedBookings,
      totalConfirmedFee,
      activeFacilitiesCount,
      freeFacilitiesCount,
    };
  }, [myBookings, facilities]);

  // Lọc danh sách tiện ích
  const filteredFacilities = useMemo(() => {
    return facilities.filter((fac) => {
      const feeVal = Number(fac.fee !== undefined ? fac.fee : fac.pricePerHour || 0);
      if (facilityFilter === "ACTIVE" && fac.status !== "ACTIVE") return false;
      if (facilityFilter === "FREE" && feeVal > 0) return false;
      if (facilitySearch.trim()) {
        const kw = facilitySearch.trim().toLowerCase();
        const match =
          String(fac.name || "").toLowerCase().includes(kw) ||
          String(fac.location || "").toLowerCase().includes(kw) ||
          String(fac.description || "").toLowerCase().includes(kw);
        if (!match) return false;
      }
      return true;
    });
  }, [facilities, facilityFilter, facilitySearch]);

  // Lọc danh sách lịch đặt của căn hộ
  const filteredBookings = useMemo(() => {
    return myBookings.filter((b) => {
      if (bookingTab === "PENDING") return b.status === "PENDING";
      if (bookingTab === "CONFIRMED") {
        return b.status === "CONFIRMED" || b.status === "APPROVED" || b.status === "BOOKED";
      }
      if (bookingTab === "HISTORY") {
        return b.status === "COMPLETED" || b.status === "CANCELLED" || b.status === "REJECTED";
      }
      return true;
    });
  }, [myBookings, bookingTab]);

  // Phân loại Icon & Tone màu semantic theo loại tiện ích
  const getFacilityVisual = (name = "") => {
    const lower = name.toLowerCase();
    if (lower.includes("tennis") || lower.includes("thể thao") || lower.includes("bóng") || lower.includes("cầu lông")) {
      return {
        icon: <Trophy size={18} />,
        badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
        category: "Thể thao",
      };
    }
    if (lower.includes("bbq") || lower.includes("nướng") || lower.includes("tiệc")) {
      return {
        icon: <Flame size={18} />,
        badgeBg: "bg-amber-50 text-amber-700 border-amber-200",
        category: "Ẩm thực & Tiệc",
      };
    }
    if (lower.includes("bơi") || lower.includes("hồ") || lower.includes("spa")) {
      return {
        icon: <Waves size={18} />,
        badgeBg: "bg-sky-50 text-sky-700 border-sky-200",
        category: "Thư giãn",
      };
    }
    if (lower.includes("gym") || lower.includes("yoga") || lower.includes("fitness")) {
      return {
        icon: <Dumbbell size={18} />,
        badgeBg: "bg-purple-50 text-purple-700 border-purple-200",
        category: "Thể hình",
      };
    }
    if (lower.includes("cộng đồng") || lower.includes("sinh hoạt") || lower.includes("hội")) {
      return {
        icon: <Users size={18} />,
        badgeBg: "bg-blue-50 text-blue-700 border-blue-200",
        category: "Cộng đồng",
      };
    }
    return {
      icon: <Sparkles size={18} />,
      badgeBg: "bg-stone-100 text-stone-800 border-stone-200",
      category: "Tiện ích nội khu",
    };
  };

  // Mở modal đặt cho 1 tiện ích cụ thể
  const handleOpenBookForFacility = (fac) => {
    if (fac.status && fac.status !== "ACTIVE") {
      toast.warning(`Tiện ích "${fac.name}" hiện đang bảo trì hoặc tạm ngưng phục vụ!`);
      return;
    }

    setSelectedFacility(fac);
    const openH = fac.openingTime ? fac.openingTime.substring(0, 5) : "08:00";
    let endH = "10:00";
    if (fac.openingTime) {
      const [h, m] = openH.split(":").map(Number);
      const endHour = Math.min(22, h + 2);
      endH = `${String(endHour).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }

    setBookingForm({
      facilityId: fac.id,
      bookingDate: new Date().toISOString().split("T")[0],
      startTime: openH,
      endTime: endH,
      note: "",
    });
    setShowBookingModal(true);
  };

  // Áp dụng nhanh thời lượng (1h / 2h / 3h từ giờ bắt đầu)
  const handleApplyDurationPreset = (hoursToAdd) => {
    if (!bookingForm.startTime) return;
    const [sh, sm] = bookingForm.startTime.split(":").map(Number);
    const totalEndMins = Math.min(23 * 60 + 45, sh * 60 + sm + hoursToAdd * 60);
    const eh = Math.floor(totalEndMins / 60);
    const em = totalEndMins % 60;
    setBookingForm((prev) => ({
      ...prev,
      endTime: `${String(eh).padStart(2, "0")}:${String(em).padStart(2, "0")}`,
    }));
  };

  // Tính toán thời lượng và chi phí tạm tính
  const calculation = useMemo(() => {
    if (!bookingForm.startTime || !bookingForm.endTime) {
      return { hours: 0, total: 0, isValidTime: false, message: "" };
    }

    const [sh, sm] = bookingForm.startTime.split(":").map(Number);
    const [eh, em] = bookingForm.endTime.split(":").map(Number);
    const startMinutes = sh * 60 + sm;
    const endMinutes = eh * 60 + em;

    if (endMinutes <= startMinutes) {
      return {
        hours: 0,
        total: 0,
        isValidTime: false,
        message: "Giờ kết thúc phải sau giờ bắt đầu",
      };
    }

    const diffHours = Math.round(((endMinutes - startMinutes) / 60) * 100) / 100;
    const unitFee = Number(
      selectedFacility?.fee !== undefined ? selectedFacility.fee : selectedFacility?.pricePerHour || 0
    );
    const total = diffHours * unitFee;

    if (selectedFacility?.openingTime) {
      const openStr = selectedFacility.openingTime.substring(0, 5);
      if (bookingForm.startTime < openStr) {
        return {
          hours: diffHours,
          total,
          isValidTime: false,
          message: `Tiện ích chỉ mở cửa từ ${openStr}`,
        };
      }
    }

    if (selectedFacility?.closingTime) {
      const closeStr = selectedFacility.closingTime.substring(0, 5);
      if (bookingForm.endTime > closeStr) {
        return {
          hours: diffHours,
          total,
          isValidTime: false,
          message: `Tiện ích đóng cửa lúc ${closeStr}`,
        };
      }
    }

    return { hours: diffHours, total, isValidTime: true, message: "" };
  }, [bookingForm.startTime, bookingForm.endTime, selectedFacility]);

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!bookingForm.facilityId) {
      toast.warning("Vui lòng chọn tiện ích!");
      return;
    }
    if (!bookingForm.bookingDate || !bookingForm.startTime || !bookingForm.endTime) {
      toast.warning("Vui lòng chọn đầy đủ ngày và giờ đặt chỗ!");
      return;
    }
    if (!calculation.isValidTime) {
      toast.warning(calculation.message || "Khung giờ đặt không hợp lệ!");
      return;
    }

    setSubmitting(true);
    try {
      await facilityApi.createBooking({
        apartmentId: apartmentId ? Number(apartmentId) : null,
        facilityId: Number(bookingForm.facilityId),
        bookingDate: bookingForm.bookingDate,
        startTime:
          bookingForm.startTime.length === 5 ? `${bookingForm.startTime}:00` : bookingForm.startTime,
        endTime:
          bookingForm.endTime.length === 5 ? `${bookingForm.endTime}:00` : bookingForm.endTime,
        note: bookingForm.note,
      });

      toast.success("Đặt chỗ tiện ích thành công! Ban Quản Lý đã ghi nhận lịch của bạn.");
      setShowBookingModal(false);
      loadData();
    } catch (err) {
      console.error("Lỗi đặt chỗ:", err);
      toast.error(err.response?.data?.message || "Không thể đặt chỗ tiện ích vào lúc này");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = (id) => {
    setCancelBookingId(id);
  };

  const handleConfirmCancelBooking = async () => {
    if (!cancelBookingId) return;
    setCancellingBooking(true);
    try {
      await facilityApi.cancelBooking(cancelBookingId);
      toast.success("Đã hủy đơn đặt chỗ thành công!");
      setCancelBookingId(null);
      loadData();
    } catch (err) {
      console.error("Lỗi hủy đặt chỗ:", err);
      toast.error(err.response?.data?.message || "Không thể hủy đơn đặt chỗ");
    } finally {
      setCancellingBooking(false);
    }
  };

  const renderStatusBadge = (st) => {
    switch (st) {
      case "CONFIRMED":
      case "APPROVED":
      case "BOOKED":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={11} /> Đã xác nhận
          </span>
        );
      case "PENDING":
        return (
          <span className="status-pill warning">
            <Clock size={11} /> Chờ duyệt
          </span>
        );
      case "COMPLETED":
        return (
          <span className="status-pill info">
            <CheckCircle2 size={11} /> Đã sử dụng
          </span>
        );
      case "CANCELLED":
        return (
          <span className="status-pill danger">
            <XCircle size={11} /> Đã hủy
          </span>
        );
      case "REJECTED":
        return (
          <span className="status-pill danger">
            <XCircle size={11} /> Từ chối
          </span>
        );
      default:
        return <span className="status-pill info">{st || "Chờ xử lý"}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* ================= BANNER & HÀNH ĐỘNG ================= */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Khám Phá Tiện Ích Nội Khu & Đặt Chỗ</h1>
          <p className="dash-heading-subtitle">
            Đăng ký sử dụng tiện ích cho căn hộ <strong>{apartmentCode || "--"}</strong> • Cư dân:{" "}
            <strong>{residentName || "Cư dân"}</strong>. Phí dịch vụ tự động tổng hợp vào hóa đơn tháng.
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
          <button
            type="button"
            className="btn-brand-primary"
            onClick={() => {
              const firstActive = facilities.find((f) => f.status === "ACTIVE") || facilities[0];
              if (firstActive) {
                handleOpenBookForFacility(firstActive);
              } else {
                toast.info("Hiện chưa có tiện ích nào đang hoạt động");
              }
            }}
          >
            <Plus size={14} /> Đặt Tiện Ích Mới
          </button>
        </div>
      </div>

      {/* ================= THẺ KPI CHỈ SỐ ================= */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tiện Ích Đang Mở</span>
            <div className="kpi-icon-pill">
              <Sparkles size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums">
            {residentStats.activeFacilitiesCount}
            <span className="text-xs text-stone-400 font-normal ml-1.5">/ {facilities.length}</span>
          </div>
          <div className="kpi-card-meta">
            <span>{residentStats.freeFacilitiesCount} tiện ích miễn phí cư dân</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Lịch Đặt Căn Hộ</span>
            <div className="kpi-icon-pill">
              <Calendar size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums">{residentStats.totalBookings}</div>
          <div className="kpi-card-meta">
            <span>
              <strong className="text-emerald-700">{residentStats.confirmedBookings}</strong> lượt đã xác nhận
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đang Chờ Duyệt</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: residentStats.pendingBookings > 0 ? "var(--ad-warning-bg)" : undefined,
                color: residentStats.pendingBookings > 0 ? "var(--ad-warning)" : undefined,
                borderColor: residentStats.pendingBookings > 0 ? "var(--ad-warning-border)" : undefined,
              }}
            >
              <Clock size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number tabular-nums"
            style={{ color: residentStats.pendingBookings > 0 ? "var(--ad-warning)" : undefined }}
          >
            {residentStats.pendingBookings}
          </div>
          <div className="kpi-card-meta">
            <span>{residentStats.pendingBookings > 0 ? "BQL đang xét duyệt lịch" : "Không có đơn chờ"}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Phí Đã Xác Nhận</span>
            <div className="kpi-icon-pill">
              <CreditCard size={16} />
            </div>
          </div>
          <div className="kpi-card-number font-mono tabular-nums text-emerald-700">
            {residentStats.totalConfirmedFee.toLocaleString("vi-VN")} ₫
          </div>
          <div className="kpi-card-meta">
            <span>Kết chuyển vào hóa đơn tháng</span>
          </div>
        </div>
      </div>

      {/* ================= DANH SÁCH TIỆN ÍCH HOẠT ĐỘNG ================= */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="box-title-group">
            <h3 className="flex items-center gap-2">
              <Sparkles size={16} className="text-stone-800" />
              Danh Mục Tiện Ích Nội Khu ({filteredFacilities.length})
            </h3>
            <p>Chọn không gian sinh hoạt phù hợp và đặt lịch trực tuyến theo khung giờ thực tế</p>
          </div>

          <div className="table-filter-group">
            <div className="segmented-pill-tabs">
              <button
                type="button"
                className={`seg-tab-btn ${facilityFilter === "ALL" ? "active" : ""}`}
                onClick={() => setFacilityFilter("ALL")}
              >
                Tất cả ({facilities.length})
              </button>
              <button
                type="button"
                className={`seg-tab-btn ${facilityFilter === "ACTIVE" ? "active" : ""}`}
                onClick={() => setFacilityFilter("ACTIVE")}
              >
                Mở cửa ({residentStats.activeFacilitiesCount})
              </button>
              <button
                type="button"
                className={`seg-tab-btn ${facilityFilter === "FREE" ? "active" : ""}`}
                onClick={() => setFacilityFilter("FREE")}
              >
                Miễn phí ({residentStats.freeFacilitiesCount})
              </button>
            </div>

            <div className="table-search-input">
              <Search size={14} className="text-stone-400 shrink-0" />
              <input
                type="text"
                placeholder="Tìm tên tiện ích, vị trí..."
                value={facilitySearch}
                onChange={(e) => setFacilitySearch(e.target.value)}
                aria-label="Tìm kiếm tiện ích nội khu"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách tiện ích nội khu...</span>
          </div>
        ) : filteredFacilities.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Sparkles size={26} />
            </div>
            <div className="empty-state-title">Không tìm thấy tiện ích phù hợp</div>
            <p className="empty-state-desc">
              Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm để xem toàn bộ tiện ích đang phục vụ trong tòa nhà.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Tiện ích nội khu</th>
                  <th>Vị trí</th>
                  <th>Giờ phục vụ</th>
                  <th>Sức chứa</th>
                  <th>Phí sử dụng</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredFacilities.map((fac) => {
                  const openStr = fac.openingTime ? fac.openingTime.substring(0, 5) : "06:00";
                  const closeStr = fac.closingTime ? fac.closingTime.substring(0, 5) : "22:00";
                  const feeVal = Number(fac.fee !== undefined ? fac.fee : fac.pricePerHour || 0);
                  const isAvailable = fac.status === "ACTIVE";
                  const visual = getFacilityVisual(fac.name);

                  return (
                    <tr key={fac.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${visual.badgeBg}`}
                          >
                            {visual.icon}
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-stone-400 block leading-tight">
                              {visual.category}
                            </span>
                            <div className="font-bold text-sm text-stone-900 leading-snug">
                              {fac.name}
                            </div>
                            {fac.description && (
                              <div
                                className="text-[11.5px] text-stone-500 mt-0.5 max-w-[280px] truncate"
                                title={fac.description}
                              >
                                {fac.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700">
                          <MapPin size={13} className="text-stone-400 shrink-0" />
                          {fac.location || "Khu nội khu"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-stone-800 tabular-nums">
                          <Clock size={13} className="text-stone-400 shrink-0" />
                          {openStr} – {closeStr}
                        </span>
                      </td>

                      <td className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs text-stone-700 tabular-nums">
                          <Users size={13} className="text-stone-400 shrink-0" />
                          {fac.capacity ? `${fac.capacity} người` : "Không giới hạn"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap">
                        {feeVal > 0 ? (
                          <span className="font-bold text-xs text-stone-900 font-mono tabular-nums">
                            {feeVal.toLocaleString("vi-VN")} ₫
                            <span className="font-sans font-normal text-stone-500">/giờ</span>
                          </span>
                        ) : (
                          <span className="status-pill success">Miễn phí</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap">
                        <span
                          className={`status-pill ${
                            isAvailable ? "success" : fac.status === "MAINTENANCE" ? "warning" : "danger"
                          }`}
                        >
                          {isAvailable ? "Mở cửa" : fac.status === "MAINTENANCE" ? "Bảo trì" : "Tạm khóa"}
                        </span>
                      </td>

                      <td style={{ textAlign: "right" }} className="whitespace-nowrap">
                        <button
                          type="button"
                          className={
                            isAvailable
                              ? "btn-brand-primary"
                              : "btn-secondary opacity-50 cursor-not-allowed"
                          }
                          style={{ padding: "6px 12px", fontSize: 12 }}
                          disabled={!isAvailable}
                          onClick={() => handleOpenBookForFacility(fac)}
                        >
                          <Calendar size={13} /> {isAvailable ? "Đặt Chỗ Ngay" : "Tạm Ngưng"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= LỊCH ĐẶT CỦA BẠN ================= */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="box-title-group">
            <h3 className="flex items-center gap-2">
              <Calendar size={16} className="text-stone-800" />
              Lịch Đặt Tiện Ích Của Căn Hộ ({filteredBookings.length})
            </h3>
            <p>
              Theo dõi trạng thái phê duyệt và lịch sử sử dụng tiện ích của căn hộ{" "}
              <strong>{apartmentCode || "--"}</strong>
            </p>
          </div>

          <div className="segmented-pill-tabs">
            <button
              type="button"
              className={`seg-tab-btn ${bookingTab === "ALL" ? "active" : ""}`}
              onClick={() => setBookingTab("ALL")}
            >
              Tất cả ({myBookings.length})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${bookingTab === "PENDING" ? "active" : ""}`}
              onClick={() => setBookingTab("PENDING")}
            >
              Chờ duyệt ({residentStats.pendingBookings})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${bookingTab === "CONFIRMED" ? "active" : ""}`}
              onClick={() => setBookingTab("CONFIRMED")}
            >
              Đã xác nhận ({residentStats.confirmedBookings})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${bookingTab === "HISTORY" ? "active" : ""}`}
              onClick={() => setBookingTab("HISTORY")}
            >
              Lịch sử
            </button>
          </div>
        </div>

        <div className="data-table-responsive">
          <table className="modern-table">
            <thead>
              <tr>
                <th style={{ width: 90 }}>Mã Đơn</th>
                <th>Tiện Ích Đặt Chỗ</th>
                <th>Ngày Sử Dụng</th>
                <th>Khung Giờ</th>
                <th style={{ textAlign: "center", width: 100 }}>Thời Lượng</th>
                <th>Tổng Phí</th>
                <th>Ghi Chú</th>
                <th>Trạng Thái</th>
                <th style={{ textAlign: "right", width: 110 }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-stone-400 text-xs">
                    Chưa có lượt đặt tiện ích nào trong danh mục này.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const feeVal = Number(b.totalAmount ?? b.totalFee ?? 0);
                  const timeStr =
                    b.startTime && b.endTime
                      ? `${b.startTime.substring(0, 5)} – ${b.endTime.substring(0, 5)}`
                      : b.timeSlot || "--";
                  const canCancel =
                    b.status === "PENDING" || b.status === "CONFIRMED" || b.status === "BOOKED";

                  return (
                    <tr key={b.id}>
                      <td>
                        <span className="apt-badge font-mono">#{b.id}</span>
                      </td>
                      <td>
                        <span className="resident-name-title">{b.facilityName || "Tiện ích"}</span>
                        {b.location && <span className="resident-sub-info">{b.location}</span>}
                      </td>
                      <td>
                        <span className="font-semibold text-xs text-stone-900 tabular-nums">
                          {b.bookingDate ? new Date(b.bookingDate).toLocaleDateString("vi-VN") : "--"}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs font-mono tabular-nums font-medium text-stone-800 inline-flex items-center gap-1">
                          <Clock size={11} className="text-stone-400" /> {timeStr}
                        </span>
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <span className="text-xs text-stone-700 font-medium tabular-nums">
                          {b.durationHours ? `${b.durationHours} giờ` : "--"}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs font-bold font-mono tabular-nums text-emerald-700">
                          {feeVal > 0 ? `${feeVal.toLocaleString("vi-VN")} ₫` : "Miễn phí"}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs text-stone-500 line-clamp-1 italic max-w-[180px]" title={b.note || b.notes}>
                          {b.note || b.notes || "--"}
                        </span>
                      </td>
                      <td>{renderStatusBadge(b.status)}</td>
                      <td style={{ textAlign: "right" }}>
                        {canCancel && (
                          <button
                            type="button"
                            className="btn-secondary text-rose-600 hover:bg-rose-50 border-rose-200"
                            style={{ padding: "5px 10px", fontSize: 12 }}
                            onClick={() => handleCancelBooking(b.id)}
                          >
                            Hủy đặt
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= MODAL ĐĂNG KÝ ĐẶT CHỖ ================= */}
      {showBookingModal && (
        <div className="modal-overlay" onClick={() => setShowBookingModal(false)}>
          <div
            className="modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 560 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
          >
            <div className="modal-header">
              <div className="flex items-center gap-2.5">
                <div className="kpi-icon-pill" style={{ width: 32, height: 32 }}>
                  <Calendar size={16} />
                </div>
                <div>
                  <h3 id="booking-modal-title">Đăng Ký Đặt Tiện Ích Nội Khu</h3>
                  <p className="text-xs text-stone-500 font-normal">
                    Kiểm tra khung giờ trống và xác nhận lịch sử dụng tiện ích
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="table-action-btn"
                onClick={() => setShowBookingModal(false)}
                aria-label="Đóng cửa sổ đặt chỗ"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitBooking}>
              <div className="modal-body">
                {/* Chọn tiện ích */}
                <div className="form-field-group">
                  <label htmlFor="booking-facility-select">
                    Chọn Tiện Ích <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="booking-facility-select"
                    className="form-control-input"
                    value={bookingForm.facilityId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setBookingForm({ ...bookingForm, facilityId: id });
                      const found = facilities.find((f) => String(f.id) === String(id));
                      setSelectedFacility(found || null);
                    }}
                    required
                  >
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.location || "Nội khu"}) —{" "}
                        {Number(f.fee || f.pricePerHour || 0) > 0
                          ? `${Number(f.fee || f.pricePerHour).toLocaleString("vi-VN")} ₫/h`
                          : "Miễn phí"}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Thông tin tiện ích đã chọn */}
                {selectedFacility && (
                  <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs space-y-1.5 text-stone-700">
                    <div className="flex items-center justify-between">
                      <span>
                        Giờ phục vụ:{" "}
                        <strong className="font-mono text-stone-900">
                          {selectedFacility.openingTime?.substring(0, 5) || "06:00"} –{" "}
                          {selectedFacility.closingTime?.substring(0, 5) || "22:00"}
                        </strong>
                      </span>
                      <span>
                        Đơn giá:{" "}
                        <strong className="font-mono text-stone-900">
                          {Number(selectedFacility.fee || 0) > 0
                            ? `${Number(selectedFacility.fee).toLocaleString("vi-VN")} ₫/giờ`
                            : "Miễn phí"}
                        </strong>
                      </span>
                    </div>
                    {selectedFacility.capacity && (
                      <div>
                        Sức chứa khuyến nghị: <strong className="text-stone-900">{selectedFacility.capacity} người</strong>
                      </div>
                    )}
                  </div>
                )}

                {/* Chọn ngày */}
                <div className="form-field-group">
                  <label htmlFor="booking-date-input">
                    Ngày Sử Dụng <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="booking-date-input"
                    type="date"
                    required
                    min={new Date().toISOString().split("T")[0]}
                    className="form-control-input"
                    value={bookingForm.bookingDate}
                    onChange={(e) => setBookingForm({ ...bookingForm, bookingDate: e.target.value })}
                  />
                </div>

                {/* Khung giờ đã bận trong ngày */}
                <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs">
                  <div className="font-semibold text-stone-800 flex items-center gap-1.5 mb-1.5">
                    <Clock size={13} className="text-stone-500" />
                    Khung giờ đã đặt trong ngày{" "}
                    {bookingForm.bookingDate
                      ? new Date(bookingForm.bookingDate).toLocaleDateString("vi-VN")
                      : ""}
                    :
                  </div>
                  {loadingBusySlots ? (
                    <div className="text-stone-400 text-[11px] italic">Đang kiểm tra lịch trống...</div>
                  ) : busySlots.length === 0 ? (
                    <div className="text-emerald-700 font-medium text-[11px] flex items-center gap-1.5">
                      <CheckCircle2 size={13} /> Cả ngày còn trống! Bạn có thể chọn khung giờ bất kỳ trong giờ phục vụ.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {busySlots.map((s, idx) => (
                        <span
                          key={idx}
                          className="status-pill danger font-mono"
                        >
                          Đã kín: {s.startTime?.substring(0, 5)} – {s.endTime?.substring(0, 5)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Khung giờ bắt đầu - kết thúc + Preset thời lượng */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-700">Chọn nhanh thời lượng:</span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3].map((hrs) => (
                        <button
                          key={hrs}
                          type="button"
                          onClick={() => handleApplyDurationPreset(hrs)}
                          className="px-2.5 py-0.5 text-[11px] font-semibold rounded-md bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 transition-colors"
                        >
                          +{hrs} giờ
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-field-group">
                      <label htmlFor="booking-start-time">
                        Giờ Bắt Đầu <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="booking-start-time"
                        type="time"
                        required
                        className="form-control-input font-mono"
                        value={bookingForm.startTime}
                        onChange={(e) => setBookingForm({ ...bookingForm, startTime: e.target.value })}
                      />
                    </div>

                    <div className="form-field-group">
                      <label htmlFor="booking-end-time">
                        Giờ Kết Thúc <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="booking-end-time"
                        type="time"
                        required
                        className="form-control-input font-mono"
                        value={bookingForm.endTime}
                        onChange={(e) => setBookingForm({ ...bookingForm, endTime: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Box tính tiền & cảnh báo */}
                {!calculation.isValidTime && calculation.message ? (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>{calculation.message}</span>
                  </div>
                ) : (
                  <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs flex items-center justify-between text-emerald-900">
                    <span>
                      Thời lượng dự kiến: <strong className="tabular-nums">{calculation.hours} giờ</strong>
                    </span>
                    <span>
                      Tổng phí tạm tính:{" "}
                      <strong className="text-sm font-mono tabular-nums text-emerald-800">
                        {calculation.total.toLocaleString("vi-VN")} ₫
                      </strong>
                    </span>
                  </div>
                )}

                {/* Ghi chú */}
                <div className="form-field-group">
                  <label htmlFor="booking-note-textarea">Ghi Chú Hoặc Yêu Cầu Kèm Theo</label>
                  <textarea
                    id="booking-note-textarea"
                    rows={3}
                    placeholder="VD: Tổ chức tiệc sinh nhật gia đình khoảng 6 người, cần thêm bàn ghế..."
                    className="form-control-textarea"
                    value={bookingForm.note}
                    onChange={(e) => setBookingForm({ ...bookingForm, note: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowBookingModal(false)}
                  disabled={submitting}
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="btn-brand-primary"
                  disabled={submitting || !calculation.isValidTime}
                >
                  <CheckCircle2 size={14} /> {submitting ? "Đang gửi đơn..." : "Xác Nhận Đặt Chỗ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác Nhận Hủy Đặt Chỗ */}
      <ConfirmModal
        show={Boolean(cancelBookingId)}
        onClose={() => setCancelBookingId(null)}
        onConfirm={handleConfirmCancelBooking}
        loading={cancellingBooking}
        type="danger"
        title="Xác Nhận Hủy Đặt Chỗ"
        message={`Bạn có chắc chắn muốn hủy đơn đặt chỗ #${cancelBookingId} không?`}
        warningText="Khung giờ đã đặt sẽ được giải phóng lại cho cư dân khác."
        confirmText="Đồng ý hủy"
        cancelText="Giữ lại"
      />
    </div>
  );
}
