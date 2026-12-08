import React from "react";
import {
  Wrench,
  CheckCircle2,
  XCircle,
  Clock,
  Play,
  X,
  Phone,
  Home,
  Calendar,
  AlertTriangle
} from "lucide-react";

export default function MaintenanceDetailModal({
  request,
  onClose,
  onApprove,
  onReject,
  onStartProgress,
  onComplete,
  getCategoryName,
  getStatusBadge,
  getPriorityBadge,
  readOnly = false,
}) {
  if (!request) return null;

  const formatPriority = (pr) => {
    switch (pr) {
      case "URGENT":
        return "Khẩn cấp";
      case "HIGH":
        return "Ưu tiên cao";
      case "MEDIUM":
        return "Bình thường";
      case "LOW":
        return "Thấp";
      default:
        return pr || "--";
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
            <Wrench size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">
              Chi Tiết Yêu Cầu Kỹ Thuật #{request.id}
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

        <div className="modal-body space-y-4">
          {/* Header Thông Tin Căn Hộ & Cư Dân */}
          <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="apt-badge font-bold">
                  {request.apartmentCode || `Căn hộ #${request.apartmentId}`}
                </span>
                <span className="font-bold text-sm text-stone-900">
                  {request.residentName || "Cư dân căn hộ"}
                </span>
                {request.buildingName && (
                  <span className="text-xs text-stone-500 font-medium">
                    ({request.buildingName})
                  </span>
                )}
              </div>
              <div>
                {getStatusBadge
                  ? getStatusBadge(request.status)
                  : <span className="status-pill">{request.status}</span>}
              </div>
            </div>

            <div className="text-xs text-stone-600 mt-2.5 flex items-center justify-between border-t border-stone-200/80 pt-2">
              <span className="flex items-center gap-1.5">
                <Phone size={13} className="text-stone-400" />
                Số điện thoại:{" "}
                <strong className="text-stone-800">
                  {request.phone || "--"}
                </strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar size={13} className="text-stone-400" />
                Gửi lúc:{" "}
                <strong className="text-stone-800">
                  {request.createdAt
                    ? new Date(request.createdAt).toLocaleString("vi-VN")
                    : "--"}
                </strong>
              </span>
            </div>
          </div>

          {/* Tiêu đề & Mô tả */}
          <div className="form-field-group">
            <label className="text-xs text-stone-500 font-bold uppercase tracking-wider">
              Tiêu Đề Sự Cố
            </label>
            <div className="font-bold text-stone-900 text-sm mt-0.5">
              {request.title}
            </div>
          </div>

          <div className="form-field-group">
            <label className="text-xs text-stone-500 font-bold uppercase tracking-wider">
              Mô Tả Chi Tiết Hiện Tượng
            </label>
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-700 leading-relaxed mt-1">
              {request.description || "Không có mô tả chi tiết."}
            </div>
          </div>

          {/* Danh mục & Mức độ ưu tiên */}
          <div className="form-grid-2">
            <div className="form-field-group">
              <label className="text-xs text-stone-500 font-bold uppercase tracking-wider">
                Chuyên Môn / Danh Mục
              </label>
              <div className="form-control-input bg-stone-50 flex items-center text-xs font-semibold text-stone-800 mt-1">
                {getCategoryName ? getCategoryName(request.category) : request.category}
              </div>
            </div>

            <div className="form-field-group">
              <label className="text-xs text-stone-500 font-bold uppercase tracking-wider">
                Mức Độ Ưu Tiên
              </label>
              <div className="form-control-input bg-stone-50 flex items-center text-xs font-semibold text-stone-800 mt-1">
                {formatPriority(request.priority)}
              </div>
            </div>
          </div>

          {/* Thời gian hoàn thành nếu có */}
          {request.completedAt && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs text-emerald-800">
              <span className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 size={15} className="text-emerald-600" />
                Thời gian nghiệm thu hoàn thành:
              </span>
              <strong>{new Date(request.completedAt).toLocaleString("vi-VN")}</strong>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="modal-footer flex items-center justify-between">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
          >
            Đóng
          </button>

          {!readOnly && (
            <div className="flex items-center gap-2">
              {request.status === "PENDING" && onApprove && onReject && (
                <>
                  <button
                    type="button"
                    className="btn-secondary text-rose-600 border-rose-200 hover:bg-rose-50"
                    onClick={() => onReject(request)}
                  >
                    <XCircle size={14} /> Từ Chối
                  </button>
                  <button
                    type="button"
                    className="btn-brand-primary"
                    onClick={() => onApprove(request)}
                  >
                    <CheckCircle2 size={14} /> Tiếp Nhận Xử Lý
                  </button>
                </>
              )}

              {request.status === "APPROVED" && onStartProgress && (
                <button
                  type="button"
                  className="btn-brand-primary"
                  onClick={() => onStartProgress(request)}
                >
                  <Play size={14} /> Bắt Đầu Xử Lý Sự Cố
                </button>
              )}

              {request.status === "IN_PROGRESS" && onComplete && (
                <button
                  type="button"
                  className="btn-brand-primary bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                  onClick={() => onComplete(request)}
                >
                  <CheckCircle2 size={14} /> Nghiệm Thu Hoàn Thành
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
