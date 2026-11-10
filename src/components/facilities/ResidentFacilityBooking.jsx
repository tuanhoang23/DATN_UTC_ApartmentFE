import React, { useState, useEffect, useCallback } from "react";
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
  AlertCircle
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
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Mở modal đặt cho 1 tiện ích cụ thể
  const handleOpenBookForFacility = (fac) => {
    setSelectedFacility(fac);
    setBookingForm({
      facilityId: fac.id,
      bookingDate: new Date().toISOString().split("T")[0],
      startTime: fac.openingTime ? fac.openingTime.substring(0, 5) : "08:00",
      endTime: fac.openingTime ? "10:00" : "10:00",
      note: "",
    });
    setShowBookingModal(true);
  };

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
    if (bookingForm.startTime >= bookingForm.endTime) {
      toast.warning("Giờ kết thúc phải sau giờ bắt đầu!");
      return;
    }

    setSubmitting(true);
    try {
      await facilityApi.createBooking({
        facilityId: Number(bookingForm.facilityId),
        bookingDate: bookingForm.bookingDate,
        startTime: bookingForm.startTime.length === 5 ? `${bookingForm.startTime}:00` : bookingForm.startTime,
        endTime: bookingForm.endTime.length === 5 ? `${bookingForm.endTime}:00` : bookingForm.endTime,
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
      toast.success("Đã hủy đơn đặt chỗ!");
      loadData();
    } catch (err) {
      console.error("Lỗi hủy đặt chỗ:", err);
      toast.error(err.response?.data?.message || "Không thể hủy đơn đặt chỗ");
    }
  };

  return (
    <div className="space-y-6">
      {/* ================= BANNER ================= */}
      <div className="dash-hero-banner">
        <div>
          <h1 className="dash-heading-title">Tiện Ích Chung Cư & Đặt Chỗ</h1>
          <p className="dash-heading-subtitle">
            Khám phá và đăng ký sử dụng các tiện ích nội khu: Bể bơi, Sân thể thao, Vườn nướng BBQ và Phòng sinh hoạt cộng đồng.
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

      {/* ================= DANH SÁCH TIỆN ÍCH HOẠT ĐỘNG ================= */}
      <div>
        <h2 className="text-base font-bold text-stone-900 mb-3 flex items-center gap-2">
          <Sparkles size={18} className="text-blue-600" />
          Tiện Ích Đang Hoạt Động ({facilities.length})
        </h2>

        {loading ? (
          <div className="surface-box p-10 text-center text-stone-400 text-xs">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-stone-600" />
            Đang tải dữ liệu tiện ích...
          </div>
        ) : facilities.length === 0 ? (
          <div className="surface-box p-10 text-center text-stone-400 text-xs">
            Hiện chưa có tiện ích nào được tạo trên hệ thống.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {facilities.map((fac) => (
              <div
                key={fac.id}
                className="surface-box p-4 hover:shadow-md transition flex flex-col justify-between border border-stone-200 rounded-xl"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-bold text-base text-stone-900">{fac.name}</h3>
                    <span className="status-pill success">
                      {fac.status === "ACTIVE" ? "Mở cửa" : fac.status || "Hoạt động"}
                    </span>
                  </div>

                  {fac.description && (
                    <p className="text-xs text-stone-500 mb-3 leading-relaxed line-clamp-2">
                      {fac.description}
                    </p>
                  )}

                  <div className="space-y-1.5 text-xs text-stone-600 border-t border-stone-100 pt-2.5">
                    {fac.location && (
                      <div className="flex items-center gap-1.5">
                        <MapPin size={13} className="text-stone-400 shrink-0" />
                        <span>Vị trí: <strong>{fac.location}</strong></span>
                      </div>
                    )}
                    {fac.capacity && (
                      <div className="flex items-center gap-1.5">
                        <Users size={13} className="text-stone-400 shrink-0" />
                        <span>Sức chứa: <strong>{fac.capacity} người</strong></span>
                      </div>
                    )}
                    {(fac.openingTime || fac.closingTime) && (
                      <div className="flex items-center gap-1.5">
                        <Clock size={13} className="text-stone-400 shrink-0" />
                        <span>
                          Giờ mở cửa:{" "}
                          <strong>
                            {fac.openingTime ? fac.openingTime.substring(0, 5) : "06:00"} -{" "}
                            {fac.closingTime ? fac.closingTime.substring(0, 5) : "22:00"}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-stone-400 block">Biểu phí:</span>
                    <strong className="text-xs font-bold text-stone-900 font-mono">
                      {Number(fac.fee) > 0 ? `${Number(fac.fee).toLocaleString("vi-VN")} ₫ / lượt` : "Miễn phí cư dân"}
                    </strong>
                  </div>
                  <button
                    type="button"
                    className="btn-brand-primary text-xs py-1.5 px-3"
                    onClick={() => handleOpenBookForFacility(fac)}
                  >
                    <Calendar size={13} /> Đặt Chỗ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ================= LỊCH ĐẶT CHỖ CỦA CƯ DÂN ================= */}
      <div className="table-section-card">
        <div className="dash-hero-banner mb-0 border-b border-stone-200 rounded-none bg-transparent">
          <div>
            <h2 className="dash-heading-title">Lịch Đặt Tiện Ích Của Bạn ({myBookings.length})</h2>
            <p className="dash-heading-subtitle">
              Danh sách các lượt đặt tiện ích đã gửi lên Ban Quản Lý tòa nhà.
            </p>
          </div>
        </div>

        <div className="data-table-responsive">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Mã Đơn</th>
                <th>Tên Tiện Ích</th>
                <th>Ngày Đặt</th>
                <th>Khung Giờ</th>
                <th>Ghi Chú</th>
                <th>Trạng Thái</th>
                <th style={{ textAlign: "right" }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {myBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-stone-400 text-xs">
                    Bạn chưa có đơn đặt tiện ích nào.
                  </td>
                </tr>
              ) : (
                myBookings.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <span className="font-mono text-xs font-semibold bg-stone-100 px-2 py-0.5 rounded text-stone-800">
                        BOOK-{b.id}
                      </span>
                    </td>
                    <td>
                      <strong className="text-stone-900 text-xs">{b.facilityName || "Tiện ích"}</strong>
                      {b.location && <div className="text-[11px] text-stone-400">{b.location}</div>}
                    </td>
                    <td>
                      <span className="text-xs text-stone-700">
                        {b.bookingDate ? new Date(b.bookingDate).toLocaleDateString("vi-VN") : "--"}
                      </span>
                    </td>
                    <td>
                      <span className="text-xs font-mono font-medium text-stone-800">
                        {b.startTime ? b.startTime.substring(0, 5) : "--"} - {b.endTime ? b.endTime.substring(0, 5) : "--"}
                      </span>
                    </td>
                    <td>
                      <span className="text-xs text-stone-500 line-clamp-1">{b.note || "--"}</span>
                    </td>
                    <td>
                      {b.status === "BOOKED" || b.status === "APPROVED" ? (
                        <span className="status-pill success"><CheckCircle2 size={12} /> Đã xác nhận</span>
                      ) : b.status === "CANCELLED" ? (
                        <span className="status-pill"><X size={12} /> Đã hủy</span>
                      ) : (
                        <span className="status-pill warning"><Clock size={12} /> {b.status}</span>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {(b.status === "BOOKED" || b.status === "APPROVED" || b.status === "PENDING") && (
                        <button
                          type="button"
                          className="text-xs text-rose-600 hover:text-rose-800 hover:underline font-medium"
                          onClick={() => handleCancelBooking(b.id)}
                        >
                          Hủy đặt chỗ
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= MODAL ĐĂNG KÝ ĐẶT CHỖ ================= */}
      {showBookingModal && (
        <div className="modal-overlay" onClick={() => setShowBookingModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <Calendar size={18} className="text-stone-800" />
                <h3 className="font-semibold text-base text-stone-900">
                  Đăng Ký Đặt Tiện Ích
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
                        {f.name} ({f.location || "Nội khu"}) - {Number(f.fee) > 0 ? `${Number(f.fee).toLocaleString()} ₫` : "Miễn phí"}
                      </option>
                    ))}
                  </select>
                </div>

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

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Giờ Bắt Đầu <span className="text-rose-500">*</span></label>
                    <input
                      type="time"
                      required
                      className="form-control-input"
                      value={bookingForm.startTime}
                      onChange={(e) => setBookingForm({ ...bookingForm, startTime: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Giờ Kết Thúc <span className="text-rose-500">*</span></label>
                    <input
                      type="time"
                      required
                      className="form-control-input"
                      value={bookingForm.endTime}
                      onChange={(e) => setBookingForm({ ...bookingForm, endTime: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-field-group">
                  <label>Ghi Chú Yêu Cầu Thêm</label>
                  <textarea
                    rows={3}
                    placeholder="VD: Tổ chức sinh nhật gia đình khoảng 6 người..."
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
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn-brand-primary"
                  disabled={submitting}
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
