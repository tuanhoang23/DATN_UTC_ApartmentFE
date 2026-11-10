import React from "react";
import {
  Car,
  Home,
  CreditCard,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Edit2,
  Trash2,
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

  const renderVehicleTypeLabel = (type) => {
    switch (type) {
      case "CAR":
        return "Xe Ô tô";
      case "MOTORBIKE":
        return "Xe máy";
      case "ELECTRIC_BIKE":
        return "Xe đạp điện";
      case "BICYCLE":
        return "Xe đạp";
      default:
        return type;
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 580 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Car size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">Chi Tiết Hồ Sơ Phương Tiện</h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body space-y-4">
          {/* Header Card với Biển số xe & Trạng thái */}
          <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl flex items-center justify-between">
            <div>
              <div className="text-xs text-stone-500 font-medium mb-1">BIỂN SỐ ĐĂNG KÝ</div>
              <div className="inline-block border-2 border-stone-800 bg-white px-3 py-1 rounded font-mono font-bold text-lg text-stone-900 tracking-wider shadow-sm">
                {vehicle.licensePlate}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-stone-500 font-medium mb-1.5">TRẠNG THÁI HIỆN TẠI</div>
              {renderStatusBadge(vehicle.status)}
            </div>
          </div>

          {/* Cảnh báo lý do từ chối nếu có */}
          {vehicle.status === "REJECTED" && vehicle.rejectionReason && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
              <div className="font-semibold mb-0.5 flex items-center gap-1.5">
                <AlertCircle size={14} /> Lý do từ chối đăng ký:
              </div>
              <div className="leading-relaxed">{vehicle.rejectionReason}</div>
            </div>
          )}

          {/* Grid thông tin kỹ thuật phương tiện */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-stone-50 border border-stone-100 rounded-lg">
              <span className="text-stone-500 block mb-1">Loại phương tiện</span>
              <strong className="text-stone-800 font-medium text-sm">
                {renderVehicleTypeLabel(vehicle.vehicleType)}
              </strong>
            </div>

            <div className="p-3 bg-stone-50 border border-stone-100 rounded-lg">
              <span className="text-stone-500 block mb-1">Hãng xe & Màu sắc</span>
              <strong className="text-stone-800 font-medium text-sm">
                {vehicle.brand || "Chưa cập nhật"} {vehicle.color ? `(${vehicle.color})` : ""}
              </strong>
            </div>

            <div className="p-3 bg-stone-50 border border-stone-100 rounded-lg">
              <span className="text-stone-500 block mb-1 flex items-center gap-1">
                <MapPin size={12} className="text-stone-400" /> Vị trí đỗ chỉ định
              </span>
              <strong className="text-stone-800 font-medium text-sm">
                {vehicle.parkingSlot || "Chưa phân bổ"}
              </strong>
            </div>

            <div className="p-3 bg-stone-50 border border-stone-100 rounded-lg">
              <span className="text-stone-500 block mb-1 flex items-center gap-1">
                <CreditCard size={12} className="text-stone-400" /> Mã thẻ từ RFID
              </span>
              <strong className="font-mono text-stone-800 text-sm">
                {vehicle.cardNumber || "Chưa cấp thẻ"}
              </strong>
            </div>
          </div>

          {/* Thông tin Căn hộ & Chủ xe */}
          <div className="p-3.5 border border-stone-200 rounded-xl space-y-2.5 text-xs">
            <h4 className="font-bold text-stone-900 flex items-center gap-1.5">
              <Home size={14} className="text-blue-600" /> Thông tin Căn Hộ & Chủ Sở Hữu
            </h4>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <span className="text-stone-500 block">Căn hộ:</span>
                <span className="font-semibold text-stone-800">
                  {vehicle.apartmentCode} ({vehicle.buildingName || "Tòa nhà"})
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">Chủ sở hữu:</span>
                <span className="font-semibold text-stone-800">{vehicle.residentName}</span>
              </div>
              <div>
                <span className="text-stone-500 block">Số điện thoại liên lạc:</span>
                <span className="font-medium text-stone-800">{vehicle.residentPhone || "--"}</span>
              </div>
              <div>
                <span className="text-stone-500 block">Ngày gửi yêu cầu:</span>
                <span className="font-medium text-stone-800">
                  {vehicle.registeredAt
                    ? new Date(vehicle.registeredAt).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "--"}
                </span>
              </div>
            </div>
          </div>

          {/* Phí gửi xe hàng tháng */}
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="text-emerald-800 font-semibold block">Đơn giá gửi xe tháng quy định:</span>
              <span className="text-emerald-600 text-[11px]">Được tự động tính vào hóa đơn dịch vụ căn hộ</span>
            </div>
            <div className="font-mono font-bold text-emerald-800 text-base">
              {fee.toLocaleString("vi-VN")} đ / tháng
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        {readOnly ? (
          <div className="modal-footer flex justify-end">
            <button
              type="button"
              className="btn-secondary text-xs px-4 py-1.5"
              onClick={onClose}
            >
              Đóng
            </button>
          </div>
        ) : (
          <div className="modal-footer justify-between">
            <div className="flex items-center gap-2">
              {vehicle.status === "PENDING" && (
                <>
                  <button
                    type="button"
                    className="btn-brand-primary bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white text-xs px-3 py-1.5"
                    onClick={() => {
                      onClose();
                      onOpenStatus(vehicle, "APPROVE");
                    }}
                  >
                    <CheckCircle2 size={13} className="inline mr-1" /> Duyệt xe
                  </button>
                  <button
                    type="button"
                    className="btn-secondary text-rose-600 hover:bg-rose-50 text-xs px-3 py-1.5"
                    onClick={() => {
                      onClose();
                      onOpenStatus(vehicle, "REJECT");
                    }}
                  >
                    <AlertCircle size={13} className="inline mr-1" /> Từ chối
                  </button>
                </>
              )}

              {vehicle.status === "ACTIVE" && (
                <button
                  type="button"
                  className="btn-secondary text-amber-600 hover:bg-amber-50 text-xs px-3 py-1.5"
                  onClick={() => {
                    onClose();
                    onOpenStatus(vehicle, "LOCK");
                  }}
                >
                  <ShieldAlert size={13} className="inline mr-1" /> Khóa thẻ
                </button>
              )}

              {vehicle.status === "INACTIVE" && (
                <button
                  type="button"
                  className="btn-brand-primary bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white text-xs px-3 py-1.5"
                  onClick={() => {
                    onClose();
                    onOpenStatus(vehicle, "UNLOCK");
                  }}
                >
                  <ShieldCheck size={13} className="inline mr-1" /> Mở khóa thẻ
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-secondary text-xs px-3 py-1.5"
                onClick={() => {
                  onClose();
                  onOpenEdit(vehicle);
                }}
              >
                <Edit2 size={13} className="inline mr-1" /> Sửa
              </button>
              <button
                type="button"
                className="btn-secondary text-rose-600 hover:bg-rose-50 text-xs px-3 py-1.5"
                onClick={() => {
                  onClose();
                  onOpenDelete(vehicle);
                }}
              >
                <Trash2 size={13} className="inline mr-1" /> Xóa
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
