import React from "react";
import { Calendar, Sparkles, Clock, CheckCircle2, AlertCircle, X, DollarSign, User, Phone, Home, Edit2 } from "lucide-react";

export default function BookingDetailModal({
  booking,
  onClose,
  onApprove,
  onReject,
  getStatusBadge,
}) {
  if (!booking) return null;

  const total = Number(booking.totalAmount ?? booking.totalFee ?? 0);
  const timeSlot = booking.timeSlot || 
    (booking.startTime && booking.endTime 
      ? `${booking.startTime.substring(0, 5)} - ${booking.endTime.substring(0, 5)}` 
      : "--");

  return (
    <div className="modal-overlay" onClick={() => onClose()}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">
              Chi Tiết Đặt Tiện Ích #{booking.id}
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={() => onClose()}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl mb-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-stone-900">
                {booking.facilityName}
              </h4>
              {getStatusBadge ? getStatusBadge(booking.status) : <span className="status-pill">{booking.status}</span>}
            </div>
            <div className="text-xs text-stone-500 mt-1.5 flex items-center justify-between">
              <span>
                Căn hộ: <strong>{booking.apartmentCode || "Chưa gán"}</strong> ({booking.residentName || "Cư dân"})
              </span>
              <span>SĐT: <strong>{booking.phone || "--"}</strong></span>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field-group">
              <label>Ngày Sử Dụng</label>
              <div className="form-control-input bg-stone-50 flex items-center text-xs text-stone-800">
                {booking.bookingDate}
              </div>
            </div>

            <div className="form-field-group">
              <label>Khung Giờ</label>
              <div className="form-control-input bg-stone-50 flex items-center text-xs text-stone-800">
                {timeSlot}
              </div>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field-group">
              <label>Thời Lượng</label>
              <div className="form-control-input bg-stone-50 flex items-center text-xs text-stone-800">
                {booking.durationHours ? `${booking.durationHours} giờ` : "--"}
              </div>
            </div>

            <div className="form-field-group">
              <label>Tổng Phí Tạm Tính</label>
              <div className="form-control-input bg-stone-50 flex items-center text-xs font-bold font-mono text-emerald-700">
                {total.toLocaleString("vi-VN")} ₫
              </div>
            </div>
          </div>

          <div className="form-field-group">
            <label>Ghi Chú & Yêu Cầu Của Cư Dân</label>
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-600">
              {booking.note || booking.notes || "Không có ghi chú thêm."}
            </div>
          </div>
        </div>

        <div className="modal-footer flex items-center justify-between">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onClose()}
          >
            Đóng
          </button>
          <div className="flex items-center gap-2">
            {booking.status === "PENDING" && onReject && (
              <button
                type="button"
                className="btn-secondary text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                onClick={() => onReject(booking)}
              >
                <X size={14} /> Từ Chối
              </button>
            )}
            {booking.status === "PENDING" && onApprove && (
              <button
                type="button"
                className="btn-brand-primary"
                onClick={() => onApprove(booking)}
              >
                <CheckCircle2 size={14} /> Phê Duyệt Lịch Đặt
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
