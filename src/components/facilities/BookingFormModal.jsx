import React, { useState, useEffect, useMemo } from "react";
import { Calendar, Clock, Sparkles, Users, AlertCircle, X, Search } from "lucide-react";
import facilityApi from "../../api/facilityApi";

export default function BookingFormModal({
  show,
  onClose,
  facilities = [],
  residents = [],
  onSubmit,
  submitting = false,
}) {
  const todayStr = new Date().toISOString().split("T")[0];

  const [residentSearch, setResidentSearch] = useState("");
  const [form, setForm] = useState({
    residentId: "",
    facilityId: "",
    bookingDate: todayStr,
    startTime: "08:00",
    endTime: "10:00",
    status: "CONFIRMED",
    note: "",
  });

  const [busySlots, setBusySlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const activeFacilities = useMemo(
    () => facilities.filter((f) => !f.status || f.status === "ACTIVE"),
    [facilities]
  );

  // Reset form khi mở modal
  useEffect(() => {
    if (show) {
      setResidentSearch("");
      setForm({
        residentId: "",
        facilityId: activeFacilities[0]?.id ? String(activeFacilities[0].id) : "",
        bookingDate: todayStr,
        startTime: "08:00",
        endTime: "10:00",
        status: "CONFIRMED",
        note: "",
      });
      setBusySlots([]);
    }
  }, [show, activeFacilities, todayStr]);

  // Tải khung giờ đã bận khi đổi tiện ích hoặc ngày đặt
  useEffect(() => {
    if (!show || !form.facilityId || !form.bookingDate) {
      setBusySlots([]);
      return;
    }
    let cancelled = false;
    const fetchBusy = async () => {
      setLoadingSlots(true);
      try {
        const res = await facilityApi.getBusySlots(form.facilityId, form.bookingDate);
        const raw = res?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        if (!cancelled) setBusySlots(list);
      } catch {
        if (!cancelled) setBusySlots([]);
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    };
    fetchBusy();
    return () => {
      cancelled = true;
    };
  }, [show, form.facilityId, form.bookingDate]);

  // Lọc cư dân không phân biệt hoa thường theo tên, mã căn hộ, SĐT
  const filteredResidents = useMemo(() => {
    const term = residentSearch.toLowerCase().trim();
    if (!term) return residents;
    return residents.filter((r) => {
      const name = (r.fullName || r.name || "").toLowerCase();
      const apt = (r.apartmentCode || "").toLowerCase();
      const phone = (r.phone || "").toLowerCase();
      return name.includes(term) || apt.includes(term) || phone.includes(term);
    });
  }, [residents, residentSearch]);

  const selectedFacility = useMemo(
    () => facilities.find((f) => String(f.id) === String(form.facilityId)) || null,
    [facilities, form.facilityId]
  );

  // Tính thời lượng & chi phí dự kiến
  const calculation = useMemo(() => {
    if (!form.startTime || !form.endTime) {
      return { hours: 0, total: 0, isValidTime: false, message: "Vui lòng chọn khung giờ" };
    }
    const [sh, sm] = form.startTime.split(":").map(Number);
    const [eh, em] = form.endTime.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (endMin <= startMin) {
      return { hours: 0, total: 0, isValidTime: false, message: "Giờ kết thúc phải sau giờ bắt đầu" };
    }

    const diffHours = Math.round(((endMin - startMin) / 60) * 100) / 100;
    const unitFee = Number(selectedFacility?.fee || 0);
    const total = Math.round(unitFee * diffHours);

    if (selectedFacility?.openingTime) {
      const openStr = selectedFacility.openingTime.substring(0, 5);
      const [oh, om] = openStr.split(":").map(Number);
      if (startMin < oh * 60 + om) {
        return {
          hours: diffHours,
          total,
          isValidTime: false,
          message: `Tiện ích mở cửa từ ${openStr}`,
        };
      }
    }
    if (selectedFacility?.closingTime) {
      const closeStr = selectedFacility.closingTime.substring(0, 5);
      const [ch, cm] = closeStr.split(":").map(Number);
      if (endMin > ch * 60 + cm) {
        return {
          hours: diffHours,
          total,
          isValidTime: false,
          message: `Tiện ích đóng cửa lúc ${closeStr}`,
        };
      }
    }

    return { hours: diffHours, total, isValidTime: true, message: "" };
  }, [form.startTime, form.endTime, selectedFacility]);

  if (!show) return null;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit(form, calculation);
  };

  return (
    <div className="modal-overlay" onClick={() => !submitting && onClose()}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 560 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">
              Thêm Lịch Đặt Chỗ Mới
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={() => onClose()}
            disabled={submitting}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit}>
          <div className="modal-body space-y-3">
            {/* Chọn cư dân */}
            <div className="resident-search-panel">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                  <Users size={13} className="text-stone-600" />
                  Cư Dân Đặt Chỗ <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-stone-500">
                  {filteredResidents.length} cư dân phù hợp
                </span>
              </div>

              <div className="resident-search-input-wrap mb-2">
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  placeholder="Tìm nhanh theo tên, căn hộ hoặc SĐT..."
                  className="form-control-input"
                  style={{ paddingLeft: 32, height: 34, minHeight: 34, fontSize: 12.5 }}
                  value={residentSearch}
                  onChange={(e) => setResidentSearch(e.target.value)}
                />
              </div>

              <select
                className="form-control-input bg-white"
                required
                value={form.residentId}
                onChange={(e) => setForm({ ...form, residentId: e.target.value })}
              >
                <option value="">-- Chọn cư dân đặt tiện ích --</option>
                {filteredResidents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName || r.name}
                    {r.apartmentCode ? ` • Căn ${r.apartmentCode}` : ""}
                    {r.phone ? ` (${r.phone})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Chọn tiện ích & Trạng thái */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>
                  Tiện Ích Sử Dụng <span className="text-rose-500">*</span>
                </label>
                <select
                  className="form-control-input"
                  required
                  value={form.facilityId}
                  onChange={(e) => setForm({ ...form, facilityId: e.target.value })}
                >
                  <option value="">-- Chọn tiện ích --</option>
                  {activeFacilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({Number(f.fee || 0).toLocaleString("vi-VN")} ₫/h)
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field-group">
                <label>Trạng Thái Ban Đầu</label>
                <select
                  className="form-control-input"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="CONFIRMED">Đã xác nhận (Duyệt luôn)</option>
                  <option value="PENDING">Chờ phê duyệt</option>
                </select>
              </div>
            </div>

            {selectedFacility && (
              <div className="px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-600 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Sparkles size={13} className="text-stone-700" />
                  <strong>{selectedFacility.location || "Nội khu"}</strong>
                </span>
                <span>
                  Giờ mở cửa:{" "}
                  <strong>
                    {selectedFacility.openingTime
                      ? selectedFacility.openingTime.substring(0, 5)
                      : "06:00"}{" "}
                    -{" "}
                    {selectedFacility.closingTime
                      ? selectedFacility.closingTime.substring(0, 5)
                      : "22:00"}
                  </strong>
                </span>
              </div>
            )}

            {/* Ngày & Khung giờ */}
            <div className="form-grid-2" style={{ gridTemplateColumns: "1.2fr 1fr 1fr" }}>
              <div className="form-field-group">
                <label>
                  Ngày Đặt Chỗ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  className="form-control-input"
                  value={form.bookingDate}
                  onChange={(e) => setForm({ ...form, bookingDate: e.target.value })}
                />
              </div>

              <div className="form-field-group">
                <label>
                  Bắt Đầu <span className="text-rose-500">*</span>
                </label>
                <input
                  type="time"
                  required
                  className="form-control-input"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                />
              </div>

              <div className="form-field-group">
                <label>
                  Kết Thúc <span className="text-rose-500">*</span>
                </label>
                <input
                  type="time"
                  required
                  className="form-control-input"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                />
              </div>
            </div>

            {/* Khung giờ đã có người đặt */}
            {form.facilityId && form.bookingDate && (
              <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-lg text-xs">
                <div className="font-semibold text-stone-700 flex items-center gap-1.5 mb-1">
                  <Clock size={12} /> Khung giờ đã có lịch đặt trong ngày:
                </div>
                {loadingSlots ? (
                  <span className="text-stone-400">Đang kiểm tra lịch trống...</span>
                ) : busySlots.length === 0 ? (
                  <span className="text-emerald-700 font-medium">
                    Trống hoàn toàn — chưa có lịch đặt nào.
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {busySlots.map((slot, idx) => (
                      <span
                        key={slot.id || idx}
                        className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded font-mono text-[11px]"
                      >
                        {slot.startTime?.substring(0, 5)} - {slot.endTime?.substring(0, 5)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tạm tính chi phí hoặc cảnh báo */}
            {!calculation.isValidTime ? (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{calculation.message}</span>
              </div>
            ) : (
              <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg flex items-center justify-between text-xs">
                <span className="text-stone-600">
                  Thời lượng: <strong>{calculation.hours} giờ</strong>
                </span>
                <span className="text-stone-900 font-bold font-mono text-sm">
                  Tạm tính:{" "}
                  {calculation.total === 0
                    ? "Miễn phí"
                    : `${calculation.total.toLocaleString("vi-VN")} ₫`}
                </span>
              </div>
            )}

            {/* Ghi chú */}
            <div className="form-field-group">
              <label>Ghi Chú</label>
              <textarea
                rows={2}
                placeholder="Ghi chú thêm về yêu cầu đặt chỗ của cư dân..."
                className="form-control-textarea"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onClose()}
              disabled={submitting}
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="btn-brand-primary"
              disabled={submitting || !calculation.isValidTime}
            >
              {submitting ? "Đang lưu..." : "Tạo Lịch Đặt Chỗ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
