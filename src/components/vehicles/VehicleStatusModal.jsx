import React, { useState, useEffect } from "react";
import { CheckCircle2, XCircle, X, ShieldAlert, CreditCard, MapPin } from "lucide-react";

export default function VehicleStatusModal({
  target,
  actionType, // "APPROVE" | "REJECT" | "LOCK" | "UNLOCK"
  onClose,
  onConfirm,
  submitting,
}) {
  const [reason, setReason] = useState("");
  const [assignedSlot, setAssignedSlot] = useState("");
  const [assignedCard, setAssignedCard] = useState("");

  useEffect(() => {
    if (!target) return;
    const hasExistingSlot =
      target.parkingSlot &&
      target.parkingSlot !== "Chờ cấp vị trí" &&
      target.parkingSlot !== "Chờ BQL phân bổ";

    const defaultSlot = hasExistingSlot
      ? target.parkingSlot
      : target.vehicleType === "CAR"
      ? `Ô B1-${((target.id || 1) * 7) % 60 + 10} (Hầm B1)`
      : `Khu xe máy Tháp ${target.apartmentCode?.charAt(0) || "A"} (Hầm B2)`;

    const defaultCard =
      target.cardNumber ||
      `RFID-${target.vehicleType === "CAR" ? "CAR" : "BIKE"}-${1000 + (((target.id || 1) * 31) % 8999)}`;

    setAssignedSlot(defaultSlot);
    setAssignedCard(defaultCard);
    setReason("");
  }, [target]);

  if (!target) return null;

  const isApprove = actionType === "APPROVE" || actionType === "UNLOCK";
  const isReject = actionType === "REJECT";
  const isLock = actionType === "LOCK";

  const handleAction = (e) => {
    e.preventDefault();
    if (isReject && !reason.trim()) {
      return;
    }
    onConfirm({
      status: isApprove ? "ACTIVE" : isReject ? "REJECTED" : "INACTIVE",
      rejectionReason: isReject ? reason.trim() : "",
      parkingSlot: assignedSlot,
      cardNumber: assignedCard,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 500 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            {isApprove && <CheckCircle2 size={18} className="text-emerald-600" />}
            {isReject && <XCircle size={18} className="text-rose-600" />}
            {isLock && <ShieldAlert size={18} className="text-amber-600" />}
            <h3 className="font-semibold text-base text-stone-900">
              {isApprove && "Duyệt & Kích Hoạt Thẻ Xe"}
              {isReject && "Từ Chối Đăng Ký Phương Tiện"}
              {isLock && "Tạm Khóa Thẻ Xe"}
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleAction}>
          <div className="modal-body space-y-4">
            {/* Tóm tắt thông tin phương tiện */}
            <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-500">Biển số xe:</span>
                <span className="font-mono font-bold text-sm text-stone-900 px-2 py-0.5 bg-white border border-stone-200 rounded">
                  {target.licensePlate}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-500">Căn hộ / Chủ xe:</span>
                <span className="font-medium text-stone-800">
                  {target.apartmentCode} - {target.residentName}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-500">Loại xe:</span>
                <span className="font-medium text-stone-800">
                  {target.vehicleType === "CAR"
                    ? "Ô tô"
                    : target.vehicleType === "MOTORBIKE"
                    ? "Xe máy"
                    : target.vehicleType === "ELECTRIC_BIKE"
                    ? "Xe đạp điện"
                    : "Xe đạp"}{" "}
                  ({target.brand || "Chưa rõ"} - {target.color || ""})
                </span>
              </div>
            </div>

            {/* Khi DUYỆT XE: Cho phép cấp slot và mã thẻ từ */}
            {isApprove && (
              <div className="space-y-3">
                <div className="form-field-group">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <MapPin size={13} className="text-emerald-600" />
                    Phân bổ vị trí / Khu vực đỗ xe
                  </label>
                  <input
                    type="text"
                    className="form-control-input text-xs"
                    value={assignedSlot}
                    onChange={(e) => setAssignedSlot(e.target.value)}
                    placeholder="Ví dụ: Ô B1-24 (Hầm B1) hoặc Khu xe máy Tháp A"
                    required
                  />
                </div>

                <div className="form-field-group">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <CreditCard size={13} className="text-blue-600" />
                    Mã thẻ từ RFID cấp cho xe
                  </label>
                  <input
                    type="text"
                    className="form-control-input text-xs font-mono"
                    value={assignedCard}
                    onChange={(e) => setAssignedCard(e.target.value)}
                    placeholder="Ví dụ: RFID-CAR-8821"
                    required
                  />
                </div>
              </div>
            )}

            {/* Khi TỪ CHỐI ĐĂNG KÝ: Bắt buộc nhập lý do */}
            {isReject && (
              <div className="form-field-group">
                <label className="text-xs font-semibold text-rose-700">
                  Lý do từ chối đăng ký <span className="text-rose-500">*</span>
                </label>
                <textarea
                  className="form-control-input text-xs"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Nhập lý do gửi đến cư dân (ví dụ: Hầm B1 đã hết vị trí đỗ ô tô, biển số xe không hợp lệ, thiếu hồ sơ đăng ký,...)"
                  required
                />
              </div>
            )}

            {/* Khi KHÓA THẺ */}
            {isLock && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 space-y-1">
                <p className="font-semibold">⚠️ Xác nhận tạm khóa thẻ xe:</p>
                <p>
                  Thẻ <strong>{target.cardNumber || target.licensePlate}</strong> sẽ chuyển sang trạng thái{" "}
                  <strong>INACTIVE</strong>. Cư dân sẽ không thể quẹt thẻ qua barrier cho đến khi được kích hoạt lại.
                </p>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className={`btn-brand-primary ${
                isApprove
                  ? "bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                  : isReject
                  ? "bg-rose-600 hover:bg-rose-700 border-rose-600 text-white"
                  : "bg-amber-600 hover:bg-amber-700 border-amber-600 text-white"
              }`}
              disabled={submitting || (isReject && !reason.trim())}
            >
              {submitting
                ? "Đang lưu..."
                : isApprove
                ? "Duyệt & Kích Hoạt Thẻ"
                : isReject
                ? "Xác Nhận Từ Chối"
                : "Khóa Thẻ Xe"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
