import React from "react";
import { Trash2, AlertCircle, X } from "lucide-react";

export default function ResidentDeleteModal({
  target,
  onClose,
  onConfirm,
  deleting,
}) {
  if (!target) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h3>Xác Nhận Xóa Cư Dân</h3>
              <button
                type="button"
                className="table-action-btn"
                onClick={() => onClose()}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p className="text-sm text-stone-600 leading-relaxed">
                Bạn có chắc chắn muốn xóa hồ sơ cư dân <strong>{target.fullName || target.name}</strong> khỏi hệ thống? Hành động này sẽ gửi yêu cầu trực tiếp lên Backend và không thể hoàn tác.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onClose()}
                disabled={deleting}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                className="btn-brand-primary bg-rose-600 hover:bg-rose-700 border-rose-600 text-white"
                onClick={onConfirm}
                disabled={deleting}
              >
                {deleting ? "Đang xóa..." : "Xác Nhận Xóa"}
              </button>
            </div>
          </div>
        </div>
  );
}
