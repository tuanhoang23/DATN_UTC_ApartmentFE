import React from "react";
import { Trash2, AlertTriangle, X } from "lucide-react";

export default function VehicleDeleteModal({ target, onClose, onConfirm, deleting }) {
  if (!target) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 460 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2 text-rose-600">
            <AlertTriangle size={18} />
            <h3 className="font-semibold text-base text-stone-900">Xác Nhận Hủy Đăng Ký Xe</h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body space-y-3">
          <p className="text-sm text-stone-600 leading-relaxed">
            Bạn có chắc chắn muốn hủy đăng ký và xóa phương tiện biển số{" "}
            <strong className="font-mono text-stone-900 font-bold px-1.5 py-0.5 bg-stone-100 rounded">
              {target.licensePlate}
            </strong>{" "}
            thuộc căn hộ <strong>{target.apartmentCode || "N/A"}</strong> khỏi hệ thống?
          </p>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 space-y-1">
            <div className="font-semibold flex items-center gap-1.5">
              <span>⚠️ Lưu ý quan trọng:</span>
            </div>
            <div>
              • Thẻ từ RFID liên kết <strong>{target.cardNumber || "(Chưa cấp thẻ)"}</strong> sẽ bị vô hiệu hóa ngay lập tức.
            </div>
            <div>
              • Phương tiện này sẽ không thể tự động quẹt thẻ qua barrier hầm xe.
            </div>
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
            className="btn-brand-primary bg-rose-600 hover:bg-rose-700 border-rose-600 text-white flex items-center gap-1.5"
            onClick={onConfirm}
            disabled={deleting}
          >
            <Trash2 size={15} />
            {deleting ? "Đang xử lý..." : "Xác Nhận Xóa"}
          </button>
        </div>
      </div>
    </div>
  );
}
