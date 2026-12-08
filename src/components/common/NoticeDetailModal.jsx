import React, { useEffect } from "react";
import { X, ArrowRight } from "lucide-react";
import { getNoticeMeta, formatNoticeTime } from "../../utils/noticeMeta";

export default function NoticeDetailModal({
  notice,
  onClose,
  onNavigateTab,
}) {
  useEffect(() => {
    if (!notice) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [notice, onClose]);

  if (!notice) return null;

  const meta = getNoticeMeta(notice.notificationType);
  const IconComp = meta.Icon;
  const showQuickNav = Boolean(onNavigateTab && meta.targetTab);

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 500,
          borderRadius: "20px",
          overflow: "hidden",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-detail-modal-title"
      >
        {/* Header Indigo đồng bộ toàn hệ thống */}
        <div
          className="modal-header"
          style={{
            background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)",
            color: "#ffffff",
            padding: "16px 20px",
            borderBottom: "none",
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconComp size={18} className="text-white" />
            </div>
            <div className="text-left">
              <h3
                id="notice-detail-modal-title"
                style={{ color: "#ffffff", fontSize: "15px", fontWeight: 700, margin: 0 }}
              >
                Thông Báo Từ Ban Quản Lý
              </h3>
              <p style={{ color: "#c7d2fe", fontSize: "11px", margin: "2px 0 0 0" }}>
                {meta.label} • Smart Apartment
              </p>
            </div>
          </div>
          <button
            type="button"
            className="table-action-btn"
            style={{
              background: "rgba(255, 255, 255, 0.15)",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
            }}
            onClick={onClose}
            aria-label="Đóng thông báo"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body" style={{ padding: "18px 22px", background: "#f8fafc" }}>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <span className={`status-pill ${meta.pillClass}`}>{meta.label}</span>
              <span className="text-xs text-slate-400 tabular-nums">
                {formatNoticeTime(notice.createdAt)}
              </span>
            </div>

            <h4 className="font-bold text-[15px] text-slate-900 leading-snug">
              {notice.title}
            </h4>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[13px] text-slate-700 leading-relaxed whitespace-pre-line">
              {notice.content}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="modal-footer"
          style={{
            justifyContent: showQuickNav ? "space-between" : "flex-end",
            padding: "12px 20px",
            background: "#ffffff",
            borderTop: "1px solid #e2e8f0",
          }}
        >
          {showQuickNav && (
            <button
              type="button"
              className="btn-brand-primary"
              style={{ backgroundColor: "#312e81", borderColor: "#312e81" }}
              onClick={() => {
                const dest = meta.targetTab;
                onClose();
                onNavigateTab(dest);
              }}
            >
              {meta.targetLabel} <ArrowRight size={14} />
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
