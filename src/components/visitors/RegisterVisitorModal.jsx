import React, { useState, useEffect } from "react";
import {
  UserPlus,
  X,
  User,
  Phone,
  CreditCard,
  Calendar,
  Clock,
  FileText,
  Info,
  Sparkles,
  Home
} from "lucide-react";
import guestPassApi from "../../api/guestPassApi";

export default function RegisterVisitorModal({
  isOpen,
  onClose,
  onSubmit,
  submitting,
  apartmentCode = "Căn hộ",
}) {
  const today = new Date().toISOString().split("T")[0];

  const getInitialForm = () => ({
    visitorName: "",
    visitorPhone: "",
    visitorCitizenId: "",
    visitDate: today,
    expectedCheckInTime: "08:30",
    expectedCheckOutTime: "18:00",
    note: "",
  });

  const [formData, setFormData] = useState(getInitialForm);
  const [formErrors, setFormErrors] = useState({});
  const [frequentVisitors, setFrequentVisitors] = useState([]);

  useEffect(() => {
    if (!isOpen) return;
    setFormData(getInitialForm());
    setFormErrors({});
    guestPassApi
      .getMyVisitors()
      .then((res) => {
        const raw = res?.data?.data || res?.data;
        if (Array.isArray(raw)) {
          setFrequentVisitors(raw.slice(0, 6));
        }
      })
      .catch(() => {
        setFrequentVisitors([]);
      });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleSelectFrequentVisitor = (v) => {
    setFormData((prev) => ({
      ...prev,
      visitorName: v.fullName || "",
      visitorPhone: v.phone || "",
      visitorCitizenId: v.citizenId || "",
    }));
    setFormErrors({});
  };

  const handleQuickTimePreset = (start, end) => {
    setFormData((prev) => ({
      ...prev,
      expectedCheckInTime: start,
      expectedCheckOutTime: end,
    }));
    setFormErrors((prev) => ({ ...prev, timeRange: null }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = {};

    if (!formData.visitorName.trim()) {
      errors.visitorName = "Vui lòng nhập họ và tên khách đến thăm";
    }

    const cleanPhone = formData.visitorPhone.trim().replace(/[\s.-]/g, "");
    if (!cleanPhone) {
      errors.visitorPhone = "Vui lòng nhập số điện thoại của khách";
    } else if (!/^[0-9+]{8,15}$/.test(cleanPhone)) {
      errors.visitorPhone = "Số điện thoại không hợp lệ (8–15 chữ số)";
    }

    if (
      formData.expectedCheckInTime &&
      formData.expectedCheckOutTime &&
      formData.expectedCheckOutTime <= formData.expectedCheckInTime
    ) {
      errors.timeRange = "Giờ về dự kiến phải sau giờ đến dự kiến";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const payload = {
      visitorName: formData.visitorName.trim(),
      visitorPhone: cleanPhone,
      visitorCitizenId: formData.visitorCitizenId.trim() || null,
      visitDate: formData.visitDate,
      expectedCheckIn: formData.expectedCheckInTime
        ? `${formData.visitDate}T${formData.expectedCheckInTime}:00`
        : null,
      expectedCheckOut: formData.expectedCheckOutTime
        ? `${formData.visitDate}T${formData.expectedCheckOutTime}:00`
        : null,
      note: formData.note.trim() || null,
    };

    onSubmit(payload);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 580 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-visitor-title"
      >
        <div className="modal-header">
          <div className="flex items-center gap-2.5">
            <div className="kpi-icon-pill" style={{ width: 32, height: 32 }}>
              <UserPlus size={16} />
            </div>
            <div>
              <h3 id="register-visitor-title">Đăng Ký Khách Đến Thăm & Cấp Mã QR</h3>
              <p className="text-xs text-stone-500 font-normal">
                Tạo thẻ điện tử ra vào cổng tự động cho người thân, bạn bè hoặc đối tác
              </p>
            </div>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
            aria-label="Đóng cửa sổ đăng ký khách"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {/* Banner căn hộ */}
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl flex items-center justify-between text-xs">
              <span className="text-stone-600 flex items-center gap-1.5 font-medium">
                <Home size={14} className="text-stone-500" />
                Khách đến thăm căn hộ:
              </span>
              <span className="apt-badge">{apartmentCode}</span>
            </div>

            {/* Chọn nhanh khách quen nếu có */}
            {frequentVisitors.length > 0 && (
              <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
                <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-stone-700">
                  <Sparkles size={13} className="text-amber-600" />
                  Chọn nhanh khách quen từng đến căn hộ:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {frequentVisitors.map((v) => {
                    const isSelected =
                      formData.visitorPhone === v.phone && formData.visitorName === v.fullName;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSelectFrequentVisitor(v)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                          isSelected
                            ? "bg-stone-900 text-white border-stone-900"
                            : "bg-white text-stone-700 border-stone-300 hover:border-stone-500"
                        }`}
                      >
                        {v.fullName} ({v.phone})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Thông tin khách */}
            <div className="form-field-group">
              <label htmlFor="vis-name" className="flex items-center gap-1.5">
                <User size={13} className="text-stone-500" />
                Họ và tên khách <span className="text-rose-500">*</span>
              </label>
              <input
                id="vis-name"
                type="text"
                name="visitorName"
                value={formData.visitorName}
                onChange={handleChange}
                placeholder="Ví dụ: Nguyễn Văn Hoàng"
                aria-invalid={Boolean(formErrors.visitorName)}
                className="form-control-input"
                style={{ borderColor: formErrors.visitorName ? "#dc2626" : undefined }}
                required
              />
              {formErrors.visitorName && (
                <span className="text-xs text-rose-600 font-medium" role="alert">
                  {formErrors.visitorName}
                </span>
              )}
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label htmlFor="vis-phone" className="flex items-center gap-1.5">
                  <Phone size={13} className="text-stone-500" />
                  Số điện thoại <span className="text-rose-500">*</span>
                </label>
                <input
                  id="vis-phone"
                  type="tel"
                  name="visitorPhone"
                  value={formData.visitorPhone}
                  onChange={handleChange}
                  placeholder="0912 345 678"
                  aria-invalid={Boolean(formErrors.visitorPhone)}
                  className="form-control-input"
                  style={{ borderColor: formErrors.visitorPhone ? "#dc2626" : undefined }}
                  required
                />
                {formErrors.visitorPhone && (
                  <span className="text-xs text-rose-600 font-medium" role="alert">
                    {formErrors.visitorPhone}
                  </span>
                )}
              </div>

              <div className="form-field-group">
                <label htmlFor="vis-cccd" className="flex items-center gap-1.5">
                  <CreditCard size={13} className="text-stone-500" />
                  Số CCCD / CMND <span className="text-stone-400 font-normal">(Tuỳ chọn)</span>
                </label>
                <input
                  id="vis-cccd"
                  type="text"
                  name="visitorCitizenId"
                  value={formData.visitorCitizenId}
                  onChange={handleChange}
                  placeholder="12 số căn cước"
                  className="form-control-input"
                />
              </div>
            </div>

            {/* Ngày & khung giờ dự kiến */}
            <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-semibold text-stone-900 flex items-center gap-1.5">
                  <Calendar size={13} className="text-stone-600" />
                  Thời gian hẹn dự kiến
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "Sáng", s: "08:00", e: "12:00" },
                    { label: "Chiều", s: "13:30", e: "17:30" },
                    { label: "Tối", s: "18:00", e: "22:00" },
                    { label: "Cả ngày", s: "08:00", e: "21:00" },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleQuickTimePreset(preset.s, preset.e)}
                      className="px-2.5 py-0.5 text-[11px] font-medium rounded-md bg-white border border-stone-300 text-stone-700 hover:bg-stone-100"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="form-field-group">
                  <label htmlFor="vis-date" className="text-[11.5px] text-stone-600">
                    Ngày đến
                  </label>
                  <input
                    id="vis-date"
                    type="date"
                    name="visitDate"
                    min={today}
                    value={formData.visitDate}
                    onChange={handleChange}
                    className="form-control-input"
                    required
                  />
                </div>

                <div className="form-field-group">
                  <label htmlFor="vis-in" className="text-[11.5px] text-stone-600 flex items-center gap-1">
                    <Clock size={11} /> Giờ đến
                  </label>
                  <input
                    id="vis-in"
                    type="time"
                    name="expectedCheckInTime"
                    value={formData.expectedCheckInTime}
                    onChange={(e) => {
                      handleChange(e);
                      setFormErrors((prev) => ({ ...prev, timeRange: null }));
                    }}
                    className="form-control-input font-mono"
                  />
                </div>

                <div className="form-field-group">
                  <label htmlFor="vis-out" className="text-[11.5px] text-stone-600 flex items-center gap-1">
                    <Clock size={11} /> Giờ về
                  </label>
                  <input
                    id="vis-out"
                    type="time"
                    name="expectedCheckOutTime"
                    value={formData.expectedCheckOutTime}
                    onChange={(e) => {
                      handleChange(e);
                      setFormErrors((prev) => ({ ...prev, timeRange: null }));
                    }}
                    className="form-control-input font-mono"
                  />
                </div>
              </div>

              {formErrors.timeRange && (
                <span className="text-xs text-rose-600 font-medium block" role="alert">
                  {formErrors.timeRange}
                </span>
              )}
            </div>

            {/* Ghi chú */}
            <div className="form-field-group">
              <label htmlFor="vis-note" className="flex items-center gap-1.5">
                <FileText size={13} className="text-stone-500" />
                Biển số xe & Ghi chú thêm <span className="text-stone-400 font-normal">(Tuỳ chọn)</span>
              </label>
              <textarea
                id="vis-note"
                name="note"
                rows={2}
                value={formData.note}
                onChange={handleChange}
                placeholder="Ví dụ: Xe máy Wave 29B1-12345, giao đồ nội thất, bạn đến chơi..."
                className="form-control-textarea"
              />
            </div>

            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-start gap-2 text-[11.5px] text-blue-900 leading-relaxed">
              <Info size={15} className="shrink-0 text-blue-600 mt-0.5" />
              <span>
                Ngay sau khi xác nhận, hệ thống sẽ tạo một <strong>Thẻ Khách Điện Tử kèm mã QR riêng biệt</strong> để bạn gửi thẳng cho khách qua Zalo hoặc tin nhắn.
              </span>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="btn-brand-primary"
            >
              {submitting ? "Đang cấp mã..." : "Cấp Thẻ Khách QR"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
