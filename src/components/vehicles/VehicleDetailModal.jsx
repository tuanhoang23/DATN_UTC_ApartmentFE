import React from "react";
import {
  Car,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  Edit2,
  X
} from "lucide-react";
import { calculateVehicleMonthlyFee } from "../../api/vehicleApi";

export default function VehicleDetailModal({
  vehicle,
  onClose,
  onOpenEdit,
  onOpenDelete,
  onOpenStatus,
  readOnly = false,
}) {
  if (!vehicle) return null;

  const fee = calculateVehicleMonthlyFee(vehicle.vehicleType);

  const renderStatusBadge = (status) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={12} /> Đang hoạt động
          </span>
        );
      case "PENDING":
        return (
          <span className="status-pill warning">
            <Clock size={12} /> Chờ xét duyệt
          </span>
        );
      case "INACTIVE":
        return (
          <span className="status-pill danger">
            <ShieldAlert size={12} /> Tạm khóa thẻ
          </span>
        );
      case "REJECTED":
        return (
          <span className="status-pill danger">
            <AlertCircle size={12} /> Bị từ chối
          </span>
        );
      default:
        return <span className="status-pill">{status || "Chưa rõ"}</span>;
    }
  };

  const renderVehicleTypeBadge = (type) => {
    switch (type) {
      case "CAR":
        return <span className="status-pill info">Xe Ô tô</span>;
      case "MOTORBIKE":
        return <span className="status-pill success">Xe máy</span>;
      case "ELECTRIC_BIKE":
        return <span className="status-pill purple">Xe đạp điện</span>;
      case "BICYCLE":
        return <span className="status-pill">Xe đạp</span>;
      default:
        return <span className="status-pill">{type || "Khác"}</span>;
    }
  };

  return (
    <div className="modal-overlay" onClick={() => onClose()}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 560 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Car size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">
              Chi Tiết Hồ Sơ Phương Tiện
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
          {/* Header Profile Badge */}
          <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl flex items-center gap-3.5 mb-4">
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-base text-stone-900 font-mono tracking-wider">
                  {vehicle.licensePlate}
                </h4>
                {renderStatusBadge(vehicle.status)}
              </div>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-200/80">
                <label style={{ marginRight: "8px" }}>Loại phương tiện</label>
                {renderVehicleTypeBadge(vehicle.vehicleType)}
              </div>
            </div>
          </div>

          {/* Hãng xe & Màu sắc */}
          <div className="form-grid-2">
            <div className="form-field-group">
              <label>Hãng Xe & Nhãn Hiệu</label>
              <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                <span>{vehicle.brand || "--"}</span>
              </div>
            </div>
            <div className="form-field-group">
              <label>Màu Sắc Phương Tiện</label>
              <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                <span>{vehicle.color || "--"}</span>
              </div>
            </div>
          </div>

          {/* Vị trí đỗ & Mã thẻ RFID */}
          <div className="form-grid-2">
            <div className="form-field-group">
              <label>Vị Trí Đỗ Chỉ Định</label>
              <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                <span>{vehicle.parkingSlot || "Phân luồng tự do"}</span>
              </div>
            </div>
            <div className="form-field-group">
              <label>Mã Thẻ Từ RFID</label>
              <div className="form-control-input bg-stone-50 flex items-center gap-2 font-mono text-stone-800">
                <span>{vehicle.cardNumber || "Chưa cấp thẻ"}</span>
              </div>
            </div>
          </div>

          {/* Căn hộ & Chủ sở hữu */}
          <div className="form-grid-2">
            <div className="form-field-group">
              <label>Căn Hộ Lưu Trú</label>
              <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                <span>
                  {vehicle.apartmentCode || "--"}{" "}
                  {vehicle.buildingName ? `(${vehicle.buildingName})` : ""}
                </span>
              </div>
            </div>
            <div className="form-field-group">
              <label>Chủ Phương Tiện</label>
              <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                <span className="truncate">{vehicle.residentName || "--"}</span>
              </div>
            </div>
          </div>

          {/* Số điện thoại & Ngày đăng ký */}
          <div className="form-grid-2">
            <div className="form-field-group">
              <label>Số Điện Thoại Liên Hệ</label>
              <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800 font-mono">
                <span>{vehicle.residentPhone || "--"}</span>
              </div>
            </div>
            <div className="form-field-group">
              <label>Ngày Đăng Ký</label>
              <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                <span>
                  {vehicle.registeredAt
                    ? vehicle.registeredAt.substring(0, 10)
                    : "--"}
                </span>
              </div>
            </div>
          </div>

          {/* Phí gửi xe & Trạng thái */}
          <div className="form-grid-2">
            <div className="form-field-group">
              <label>Phí Gửi Xe Hàng Tháng</label>
              <div className="form-control-input bg-stone-50 flex items-center gap-2 font-mono font-bold text-stone-900">
                <span>{fee.toLocaleString("vi-VN")} ₫ / tháng</span>
              </div>
            </div>
            <div className="form-field-group">
              <label>Trạng Thái</label>
              <div className="form-control-input bg-stone-50 flex items-center">
                {vehicle.status === "ACTIVE" ? (
                  <span>Đang hoạt động (Active)</span>
                ) : vehicle.status === "PENDING" ? (
                  <span>Chờ xét duyệt (Pending)</span>
                ) : vehicle.status === "INACTIVE" ? (
                  <span>Tạm khóa thẻ (Inactive)</span>
                ) : vehicle.status === "REJECTED" ? (
                  <span>Bị từ chối (Rejected)</span>
                ) : (
                  <span>{vehicle.status || "Chưa xác định"}</span>
                )}
              </div>
            </div>
          </div>

          {/* Ghi chú & Tình trạng hồ sơ */}
          <div className="form-field-group">
            <label>Ghi Chú & Tình Trạng Hồ Sơ</label>
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-600 min-h-[60px]">
              {vehicle.status === "REJECTED" && vehicle.rejectionReason
                ? `Lý do từ chối: ${vehicle.rejectionReason}`
                : vehicle.notes ||
                  vehicle.description ||
                  "Không có ghi chú nào cho phương tiện này."}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onClose()}
          >
            Đóng
          </button>
          {!readOnly && vehicle.status === "PENDING" && onOpenStatus && (
            <>
              <button
                type="button"
                className="btn-brand-primary bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                onClick={() => {
                  onClose();
                  onOpenStatus(vehicle, "APPROVE");
                }}
              >
                <CheckCircle2 size={13} /> Phê duyệt xe
              </button>
              <button
                type="button"
                className="btn-secondary text-rose-600 hover:bg-rose-50"
                onClick={() => {
                  onClose();
                  onOpenStatus(vehicle, "REJECT");
                }}
              >
                <AlertCircle size={13} /> Từ chối
              </button>
            </>
          )}
          {!readOnly && vehicle.status === "ACTIVE" && onOpenStatus && (
            <button
              type="button"
              className="btn-secondary text-amber-600 hover:bg-amber-50"
              onClick={() => {
                onClose();
                onOpenStatus(vehicle, "LOCK");
              }}
            >
              <ShieldAlert size={13} /> Khóa thẻ
            </button>
          )}
          {!readOnly && vehicle.status === "INACTIVE" && onOpenStatus && (
            <button
              type="button"
              className="btn-brand-primary bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
              onClick={() => {
                onClose();
                onOpenStatus(vehicle, "UNLOCK");
              }}
            >
              <ShieldCheck size={13} /> Mở khóa thẻ
            </button>
          )}
          {!readOnly && onOpenEdit && (
            <button
              type="button"
              className="btn-brand-primary"
              onClick={() => {
                onClose();
                onOpenEdit(vehicle);
              }}
            >
              <Edit2 size={13} /> Chỉnh sửa hồ sơ
            </button>
          )}
        </div>
      </div>
    </div>
  );
}