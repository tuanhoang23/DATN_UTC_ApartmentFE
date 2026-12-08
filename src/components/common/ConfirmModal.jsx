import React, { useEffect } from "react";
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
  useEffect(() => {
    if (!show) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !loading) onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [show, loading, onClose]);

  if (!show) return null;

  const config = {
    danger: {
      icon: <AlertTriangle size={20} className="text-rose-600" />,
      btnBg: "#dc2626",
      boxBg: "bg-rose-50 border-rose-200 text-rose-700",
    },
    info: {
      icon: <Info size={20} className="text-blue-600" />,
      btnBg: "#2563eb",
      boxBg: "bg-blue-50 border-blue-200 text-blue-700",
    },
    warning: {
      icon: <AlertCircle size={20} className="text-amber-600" />,
      btnBg: "#d97706",
      boxBg: "bg-amber-50 border-amber-200 text-amber-700",
    },
  }[type] || {
    icon: <AlertTriangle size={20} className="text-rose-600" />,
    btnBg: "#dc2626",
    boxBg: "bg-rose-50 border-rose-200 text-rose-700",
  };

  return (
    <div className="modal-overlay" onClick={() => !loading && onClose?.()} style={{ zIndex: 1100 }}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 440 }}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            {config.icon}
            <h3 className="font-semibold text-base text-stone-900">{title}</h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={() => !loading && onClose?.()}
            disabled={loading}
            aria-label="Đóng hộp thoại xác nhận"
          >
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
            className="btn-brand-primary text-white"
            style={{ backgroundColor: config.btnBg, borderColor: config.btnBg }}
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
