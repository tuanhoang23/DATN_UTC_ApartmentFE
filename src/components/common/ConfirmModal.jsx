import React from "react";
import { AlertTriangle, Info, AlertCircle, X } from "lucide-react";

export default function ConfirmModal({
  show,
  onClose,
  onConfirm,
  title = "Xác nhận thao tác",
  message = "Bạn có chắc chắn muốn thực hiện hành động này?",
  warningText = "",
  confirmText = "Xác nhận",
  cancelText = "Hủy bỏ",
  type = "danger", // 'danger' | 'info' | 'warning'
  loading = false,
}) {
  if (!show) return null;

  const config = {
    danger: {
      icon: <AlertTriangle size={20} className="text-rose-600" />,
      btnClass: "bg-rose-600 hover:bg-rose-700 text-white",
      boxBg: "bg-rose-50 border-rose-200 text-rose-700",
    },
    info: {
      icon: <Info size={20} className="text-blue-600" />,
      btnClass: "bg-blue-600 hover:bg-blue-700 text-white",
      boxBg: "bg-blue-50 border-blue-200 text-blue-700",
    },
    warning: {
      icon: <AlertCircle size={20} className="text-amber-600" />,
      btnClass: "bg-amber-600 hover:bg-amber-700 text-white",
      boxBg: "bg-amber-50 border-amber-200 text-amber-700",
    },
  }[type] || {
    icon: <AlertTriangle size={20} className="text-rose-600" />,
    btnClass: "bg-rose-600 hover:bg-rose-700 text-white",
    boxBg: "bg-rose-50 border-rose-200 text-rose-700",
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 440 }}
      >
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            {config.icon}
            <h3 className="font-semibold text-base text-stone-900">{title}</h3>
          </div>
          <button type="button" className="table-action-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          <p className="text-sm text-stone-600 leading-relaxed">{message}</p>
          {warningText && (
            <div className={`mt-3 p-3 border rounded-lg text-xs flex items-start gap-2 ${config.boxBg}`}>
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{warningText}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn-brand-primary ${config.btnClass}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Đang xử lý..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
