import React from "react";
import { Trash2, AlertCircle, X } from "lucide-react";

export default function MaintenanceDeleteModal({
  target,
  onClose,
  onConfirm,
  deleting,
}) {
  if (!target) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 440 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2 text-rose-600">
            <Trash2 size={18} />
            <h3 className="font-semibold text-base">Xác Nhận Xóa Yêu Cầu</h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">
          <p className="text-sm text-stone-600 leading-relaxed">
            Bạn có chắc chắn muốn xóa yêu cầu kỹ thuật{" "}
            <strong>#{target.id}</strong> ({target.title}) của căn hộ{" "}
            <strong>{target.apartmentCode}</strong>?
          </p>
          <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2">
            <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
            <span className="text-xs text-rose-700 leading-normal">
              Thao tác này không thể hoàn tác. Lịch sử xử lý sự cố liên quan sẽ bị xóa bỏ.
            </span>
          </div>
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={deleting}
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            className="btn-brand-primary bg-rose-600 hover:bg-rose-700 border-rose-600 text-white"
            onClick={() => onConfirm(target)}
            disabled={deleting}
          >
            {deleting ? "Đang xóa..." : "Xác Nhận Xóa"}
          </button>
        </div>
      </div>
    </div>
  );
}
