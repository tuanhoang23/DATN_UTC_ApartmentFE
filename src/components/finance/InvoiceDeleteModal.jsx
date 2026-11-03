import { X, AlertTriangle } from "lucide-react";

export default function InvoiceDeleteModal({
  target,
  onClose,
  onConfirm,
  deleting,
}) {
  if (!target) return null;

  const invCode = target.invoiceCode || `INV-${target.id}`;
  const aptCode = target.apartmentCode || `Căn #${target.apartmentId}`;
  const total = Number(target.totalAmount || 0).toLocaleString();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 440 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2 text-rose-600">
            <AlertTriangle size={18} />
            <h3 className="font-semibold text-base text-stone-900">
              Xác Nhận Xóa Hóa Đơn
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
            disabled={deleting}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <p className="text-sm text-stone-600 leading-relaxed mb-3">
            Hành động này sẽ xóa vĩnh viễn hóa đơn khỏi hệ thống và không thể
            hoàn tác. Bạn có chắc chắn muốn xóa?
          </p>

          <div className="p-3 bg-rose-50/60 border border-rose-200 rounded-lg text-xs space-y-1 font-mono">
            <div>
              <span className="text-stone-500 font-sans">Mã phiếu: </span>
              <strong className="text-stone-900">{invCode}</strong>
            </div>
            <div>
              <span className="text-stone-500 font-sans">Căn hộ: </span>
              <strong className="text-stone-900">{aptCode}</strong>
            </div>
            <div>
              <span className="text-stone-500 font-sans">Tổng tiền: </span>
              <strong className="text-rose-700">{total} ₫</strong>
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
