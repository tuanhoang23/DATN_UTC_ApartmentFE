import React from "react";
import { X } from "lucide-react";

export default function ApartmentDeleteModal({
  target,
  onClose,
  onConfirm,
  deleting,
}) {
  if (!target) return null;

  return (
<div
        className="modal-overlay"
        onClick={() => !deleting && onClose()}
      >
        <div
          className="modal-dialog"
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: 440 }}
        >
          <div className="modal-header">
            <h3>Xác Nhận Xóa Căn Hộ</h3>

            <button
              type="button"
              className="table-action-btn"
              onClick={() => onClose()}
              disabled={deleting}
            >
              <X size={16} />
            </button>
          </div>

          <div className="modal-body">
            <p className="text-sm text-stone-600 leading-relaxed">
              Bạn có chắc chắn muốn xóa căn hộ{" "}
              <strong>
                {target.apartmentCode ||
                  target.code ||
                  target.roomNumber ||
                  "Không xác định"}
              </strong>{" "}
              khỏi hệ thống?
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
