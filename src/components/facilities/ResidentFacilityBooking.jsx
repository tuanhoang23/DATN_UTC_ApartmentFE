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
  AlertCircle,
  AlertTriangle,
  Info,
  Flame,
  Trophy,
  CreditCard,
  Building2
} from "lucide-react";
import facilityApi from "../../api/facilityApi";
import { toast } from "react-toastify";

export default function ResidentFacilityBooking({ apartmentCode = "", residentName = "" }) {
  const [facilities, setFacilities] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState(null);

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
        setMyBookings(list);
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

  // Gọi tải busy slots khi đổi tiện ích hoặc đổi ngày trong form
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

    // Tổng tiền các đơn đã xác nhận
    const totalConfirmedFee = myBookings
      .filter((b) => b.status === "CONFIRMED" || b.status === "APPROVED" || b.status === "BOOKED")
      .reduce((sum, b) => sum + Number(b.totalAmount ?? b.totalFee ?? 0), 0);

    const activeFacilitiesCount = facilities.filter((f) => f.status === "ACTIVE").length;

    return {
      totalBookings,
      pendingBookings,
      confirmedBookings,
      totalConfirmedFee,
      activeFacilitiesCount,
    };
  }, [myBookings, facilities]);

  // Icon tiện ích tương ứng
  const getFacilityIcon = (name = "") => {
    const lower = name.toLowerCase();
    if (lower.includes("tennis") || lower.includes("thể thao") || lower.includes("bóng")) {
      return <Trophy size={18} />;
    }
    if (lower.includes("bbq") || lower.includes("nướng") || lower.includes("tiệc")) {
      return <Flame size={18} />;
    }
    if (lower.includes("cộng đồng") || lower.includes("sinh hoạt") || lower.includes("hội")) {
      return <Users size={18} />;
    }
    return <Sparkles size={18} />;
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
    const unitFee = Number(selectedFacility?.fee !== undefined ? selectedFacility.fee : selectedFacility?.pricePerHour || 0);
    const total = diffHours * unitFee;

    // Kiểm tra giờ mở/đóng cửa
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

  // Submit đặt chỗ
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
        facilityId: Number(bookingForm.facilityId),
        bookingDate: bookingForm.bookingDate,
        startTime:
          bookingForm.startTime.length === 5
            ? `${bookingForm.startTime}:00`
            : bookingForm.startTime,
        endTime:
          bookingForm.endTime.length === 5
            ? `${bookingForm.endTime}:00`
            : bookingForm.endTime,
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

  // Cư dân hủy đặt chỗ
  const handleCancelBooking = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn hủy đơn đặt chỗ này không?")) return;
    try {
      await facilityApi.cancelBooking(id);
      toast.success("Đã hủy đơn đặt chỗ thành công!");
      loadData();
    } catch (err) {
      console.error("Lỗi hủy đặt chỗ:", err);
      toast.error(err.response?.data?.message || "Không thể hủy đơn đặt chỗ");
    }
  };

  // Render Status Badge
  const renderStatusBadge = (st) => {
    switch (st) {
      case "CONFIRMED":
      case "APPROVED":
      case "BOOKED":
        return <span className="status-pill success"><CheckCircle2 size={12} /> Đã xác nhận</span>;
      case "PENDING":
        return <span className="status-pill warning"><Clock size={12} /> Chờ duyệt</span>;
      case "COMPLETED":
        return <span className="status-pill info"><CheckCircle2 size={12} /> Đã sử dụng</span>;
      case "CANCELLED":
        return <span className="status-pill danger"><X size={12} /> Đã hủy</span>;
      case "REJECTED":
        return <span className="status-pill danger"><X size={12} /> Từ chối</span>;
      default:
        return <span className="status-pill info">{st || "Chờ xử lý"}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* ================= BANNER & HÀNH ĐỘNG ================= */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Tiện Ích Nội Khu & Đặt Chỗ Trực Tuyến</h1>
          <p className="dash-heading-subtitle">
            Khám phá và đăng ký sử dụng tiện ích căn hộ <strong>{apartmentCode || "--"}</strong> • Cư dân: <strong>{residentName || "Cư dân"}</strong>. Phí dịch vụ tự động cộng vào hóa đơn tháng.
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
              if (facilities.length > 0) {
                handleOpenBookForFacility(facilities[0]);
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
            <span className="kpi-card-title">Tiện Ích Đang Mở Cửa</span>
            <div className="kpi-icon-pill">
              <Sparkles size={18} />
            </div>
          </div>
          <div className="kpi-card-number">
            {residentStats.activeFacilitiesCount} <span className="text-xs text-stone-400 font-normal">/ {facilities.length}</span>
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">Sẵn sàng phục vụ cư dân</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Lịch Đặt Của Căn Hộ</span>
            <div className="kpi-icon-pill">
              <Calendar size={18} />
            </div>
          </div>
          <div className="kpi-card-number">{residentStats.totalBookings}</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">
              <strong className="text-emerald-600">{residentStats.confirmedBookings}</strong> lượt đã xác nhận
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đang Chờ BQL Duyệt</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: residentStats.pendingBookings > 0 ? "var(--ad-warning-bg)" : undefined,
                color: residentStats.pendingBookings > 0 ? "var(--ad-warning)" : undefined,
                border: residentStats.pendingBookings > 0 ? "1px solid var(--ad-warning-border)" : undefined,
              }}
            >
              <Clock size={18} />
            </div>
          </div>
          <div
            className="kpi-card-number"
            style={{ color: residentStats.pendingBookings > 0 ? "var(--ad-warning)" : undefined }}
          >
            {residentStats.pendingBookings}
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              {residentStats.pendingBookings > 0 ? "BQL đang xử lý đơn" : "Không có đơn chờ"}
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Phí Tiện Ích Đã Duyệt</span>
            <div className="kpi-icon-pill">
              <CreditCard size={18} />
            </div>
          </div>
          <div className="kpi-card-number font-mono text-emerald-700">
            {residentStats.totalConfirmedFee.toLocaleString("vi-VN")} ₫
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">Cộng vào hóa đơn tháng</span>
          </div>
        </div>
      </div>

      {/* ================= DANH SÁCH TIỆN ÍCH HOẠT ĐỘNG ================= */}
      <div className="surface-box p-5">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-200">
          <div>
            <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wide flex items-center gap-2">
              <Sparkles size={16} className="text-blue-600" />
              Khám Phá Tiện Ích Nội Khu ({facilities.length})
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Chọn tiện ích bạn muốn sử dụng và nhấn "Đặt Chỗ Ngay" để đăng ký thời gian phù hợp.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner-box py-12">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải dữ liệu tiện ích...</span>
          </div>
        ) : facilities.length === 0 ? (
          <div className="empty-state-box py-10">
            <div className="empty-icon-shield">
              <Sparkles size={26} />
            </div>
            <div className="empty-state-title">Chưa có tiện ích nào</div>
            <p className="empty-state-desc">Ban Quản Lý chưa mở tiện ích công cộng nào trên hệ thống.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {facilities.map((fac) => {
              const openStr = fac.openingTime ? fac.openingTime.substring(0, 5) : "06:00";
              const closeStr = fac.closingTime ? fac.closingTime.substring(0, 5) : "22:00";
              const feeVal = Number(fac.fee !== undefined ? fac.fee : fac.pricePerHour || 0);
              const isAvailable = fac.status === "ACTIVE";

              return (
                <div
                  key={fac.id}
                  className="surface-box p-4 hover:shadow-md transition-all flex flex-col justify-between border border-stone-200 rounded-xl bg-white"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center font-bold text-xs shrink-0">
                          {getFacilityIcon(fac.name)}
                        </div>
                        <h3 className="font-bold text-sm text-stone-900 leading-snug">{fac.name}</h3>
                      </div>
                      <span
                        className={`status-pill ${
                          isAvailable ? "success" : fac.status === "MAINTENANCE" ? "warning" : "danger"
                        }`}
                      >
                        {isAvailable ? "Mở cửa" : fac.status === "MAINTENANCE" ? "Bảo trì" : "Tạm khóa"}
                      </span>
                    </div>

                    {fac.description && (
                      <p className="text-xs text-stone-500 mb-3 leading-relaxed line-clamp-2">
                        {fac.description}
                      </p>
                    )}

                    <div className="space-y-2 text-xs text-stone-600 border-t border-stone-100 pt-3">
                      {fac.location && (
                        <div className="flex items-center gap-2">
                          <MapPin size={13} className="text-stone-400 shrink-0" />
                          <span>Vị trí: <strong>{fac.location}</strong></span>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <Clock size={13} className="text-stone-400 shrink-0" />
                        <span>Giờ phục vụ: <strong>{openStr} - {closeStr}</strong></span>
                      </div>

                      {fac.capacity && (
                        <div className="flex items-center gap-2">
                          <Users size={13} className="text-stone-400 shrink-0" />
                          <span>Sức chứa: <strong>{fac.capacity} người</strong></span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-stone-100 pt-3 mt-4 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-stone-400">Đơn giá thuê</div>
                      <div className="font-bold text-sm text-stone-900 font-mono">
                        {feeVal > 0 ? `${feeVal.toLocaleString("vi-VN")} ₫/h` : "Miễn phí"}
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`btn-brand-primary text-xs px-3.5 py-1.5 ${
                        !isAvailable ? "opacity-50 cursor-not-allowed bg-stone-300 border-stone-300 text-stone-600" : ""
                      }`}
                      disabled={!isAvailable}
                      onClick={() => handleOpenBookForFacility(fac)}
                    >
                      <Calendar size={13} /> {isAvailable ? "Đặt Chỗ Ngay" : "Tạm Ngưng"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ================= LỊCH ĐẶT CỦA BẠN ================= */}
      <div className="surface-box">
        <div className="tabs-header border-b border-stone-200 flex items-center justify-between px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wide flex items-center gap-2">
              <Calendar size={15} className="text-blue-600" />
              Lịch Đặt Tiện Ích Của Căn Hộ ({myBookings.length})
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Danh sách các lượt đăng ký sử dụng dịch vụ nội khu của căn hộ <strong>{apartmentCode || "--"}</strong>.
            </p>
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
                <th>Tổng Phí Tạm Tính</th>
                <th>Ghi Chú</th>
                <th>Trạng Thái</th>
                <th style={{ textAlign: "right", width: 110 }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {myBookings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-stone-400 text-xs">
                    Căn hộ của bạn chưa có lượt đặt tiện ích nào. Nhấn <strong>"Đặt Tiện Ích Mới"</strong> để đăng ký!
                  </td>
                </tr>
              ) : (
                myBookings.map((b) => {
                  const feeVal = Number(b.totalAmount ?? b.totalFee ?? 0);
                  const timeStr = b.startTime && b.endTime
                    ? `${b.startTime.substring(0, 5)} - ${b.endTime.substring(0, 5)}`
                    : b.timeSlot || "--";
                  const canCancel =
                    b.status === "PENDING" || b.status === "CONFIRMED" || b.status === "BOOKED";

                  return (
                    <tr key={b.id} className="hover:bg-blue-50/40 transition-colors">
                      <td>
                        <div className="apartment-cell">
                          <span className="apt-badge">#{b.id}</span>
                        </div>
                      </td>
                      <td>
                        <strong className="resident-name-title font-semibold text-stone-900 block">
                          {b.facilityName || "Tiện ích"}
                        </strong>
                        {b.location && <div className="resident-sub-info">{b.location}</div>}
                      </td>
                      <td>
                        <span className="font-semibold text-xs text-stone-900 block">
                          {b.bookingDate}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs font-mono font-medium text-stone-800 flex items-center gap-1">
                          <Clock size={11} className="text-stone-400" /> {timeStr}
                        </span>
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <span className="text-xs text-stone-700 font-medium">
                          {b.durationHours ? `${b.durationHours} giờ` : "--"}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs font-bold font-mono text-emerald-700">
                          {feeVal > 0 ? `${feeVal.toLocaleString("vi-VN")} ₫` : "Miễn phí"}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs text-stone-500 line-clamp-1 italic">
                          {b.note || b.notes || "--"}
                        </span>
                      </td>
                      <td>{renderStatusBadge(b.status)}</td>
                      <td style={{ textAlign: "right" }}>
                        {canCancel && (
                          <button
                            type="button"
                            className="btn-secondary text-xs px-2.5 py-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                            onClick={() => handleCancelBooking(b.id)}
                            title="Hủy đơn đặt chỗ này"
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
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <Calendar size={18} className="text-blue-600" />
                <h3 className="font-semibold text-base text-stone-900">
                  Đăng Ký Đặt Tiện Ích Nội Khu
                </h3>
              </div>
              <button
                type="button"
                className="table-action-btn"
                onClick={() => setShowBookingModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitBooking}>
              <div className="modal-body space-y-4">
                {/* Chọn tiện ích */}
                <div className="form-field-group">
                  <label>Chọn Tiện Ích <span className="text-rose-500">*</span></label>
                  <select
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
                        {f.name} ({f.location || "Nội khu"}) -{" "}
                        {Number(f.fee || f.pricePerHour || 0) > 0
                          ? `${Number(f.fee || f.pricePerHour).toLocaleString()} ₫/h`
                          : "Miễn phí"}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Thông tin tiện ích đã chọn */}
                {selectedFacility && (
                  <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-lg text-xs space-y-1 text-blue-900">
                    <div className="flex items-center justify-between">
                      <span>Giờ phục vụ: <strong>{selectedFacility.openingTime?.substring(0, 5) || "06:00"} - {selectedFacility.closingTime?.substring(0, 5) || "22:00"}</strong></span>
                      <span>Đơn giá: <strong>{Number(selectedFacility.fee || 0).toLocaleString()} ₫/giờ</strong></span>
                    </div>
                    {selectedFacility.capacity && (
                      <div>Sức chứa khuyến nghị: <strong>{selectedFacility.capacity} người</strong></div>
                    )}
                  </div>
                )}

                {/* Chọn ngày */}
                <div className="form-field-group">
                  <label>Ngày Sử Dụng <span className="text-rose-500">*</span></label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split("T")[0]}
                    className="form-control-input"
                    value={bookingForm.bookingDate}
                    onChange={(e) => setBookingForm({ ...bookingForm, bookingDate: e.target.value })}
                  />
                </div>

                {/* Khung giờ đã bận trong ngày */}
                <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs">
                  <div className="font-semibold text-stone-800 flex items-center gap-1.5 mb-1.5">
                    <Clock size={13} className="text-stone-500" />
                    Lịch đã có người đặt trong ngày {bookingForm.bookingDate}:
                  </div>
                  {loadingBusySlots ? (
                    <div className="text-stone-400 text-[11px] italic">Đang kiểm tra lịch trống...</div>
                  ) : busySlots.length === 0 ? (
                    <div className="text-emerald-700 font-medium text-[11px] flex items-center gap-1">
                      <CheckCircle2 size={12} /> Cả ngày đang còn trống! Bạn có thể chọn bất kỳ giờ nào.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {busySlots.map((s, idx) => (
                        <span
                          key={idx}
                          className="bg-rose-100 text-rose-800 border border-rose-200 px-2 py-0.5 rounded text-[11px] font-mono font-semibold"
                        >
                          Đã kín: {s.startTime?.substring(0, 5)} - {s.endTime?.substring(0, 5)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Khung giờ bắt đầu - kết thúc */}
                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Giờ Bắt Đầu <span className="text-rose-500">*</span></label>
                    <input
                      type="time"
                      required
                      className="form-control-input font-mono"
                      value={bookingForm.startTime}
                      onChange={(e) => setBookingForm({ ...bookingForm, startTime: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Giờ Kết Thúc <span className="text-rose-500">*</span></label>
                    <input
                      type="time"
                      required
                      className="form-control-input font-mono"
                      value={bookingForm.endTime}
                      onChange={(e) => setBookingForm({ ...bookingForm, endTime: e.target.value })}
                    />
                  </div>
                </div>

                {/* Box tính tiền & cảnh báo */}
                {!calculation.isValidTime && calculation.message ? (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>{calculation.message}</span>
                  </div>
                ) : (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs flex items-center justify-between text-emerald-900">
                    <div>
                      <span>Thời lượng: <strong>{calculation.hours} giờ</strong></span>
                    </div>
                    <div>
                      <span>Tổng phí tạm tính: <strong className="text-sm font-mono text-emerald-800">{calculation.total.toLocaleString("vi-VN")} ₫</strong></span>
                    </div>
                  </div>
                )}

                {/* Ghi chú */}
                <div className="form-field-group">
                  <label>Ghi Chú Hoặc Yêu Cầu Kèm Theo</label>
                  <textarea
                    rows={2}
                    placeholder="VD: Tổ chức tiệc sinh nhật gia đình khoảng 6 người..."
                    className="form-control-input py-2"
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
    </div>
  );
}
