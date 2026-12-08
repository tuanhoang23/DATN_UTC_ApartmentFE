import React, { useState, useEffect } from "react";
import {
  X,
  Download,
  Copy,
  Check,
  Home,
  User,
  Phone,
  Calendar,
  Clock,
  FileText,
  ShieldCheck,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import VisitorQrImage, { normalizeQrSrc } from "./VisitorQrImage";

export default function VisitorQrPassModal({ pass, isOpen, onClose }) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !pass) return null;

  const accessCode = pass.accessCode || "";
  const qrImage = normalizeQrSrc(pass.qrCodeBase64);
  const visitorName = pass.visitorName || "Khách thăm";
  const visitorPhone = pass.visitorPhone || "---";
  const apartmentCode = pass.apartmentCode || "Căn hộ";
  const buildingName = pass.buildingName || "Tòa nhà";
  const visitDate = pass.visitDate
    ? new Date(pass.visitDate).toLocaleDateString("vi-VN")
    : "Hôm nay";
  const note = pass.note || "";

  const formatTime = (dtStr) => {
    if (!dtStr) return null;
    try {
      const d = new Date(dtStr);
      return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    } catch {
      return null;
    }
  };

  const inTime = formatTime(pass.expectedCheckIn);
  const outTime = formatTime(pass.expectedCheckOut);
  const timeRange =
    inTime && outTime ? `${inTime} – ${outTime}` : inTime ? `Từ ${inTime}` : "Cả ngày";

  const handleCopyCode = () => {
    if (!accessCode) return;
    navigator.clipboard.writeText(accessCode);
    setCopiedCode(true);
    toast.success(`Đã sao chép mã vào cửa: ${accessCode}`);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyMessage = () => {
    const message = `[SMART APARTMENT] THẺ KHÁCH ĐIỆN TỬ
----------------------------------
Kính mời quý khách: ${visitorName}
Đến thăm: Căn hộ ${apartmentCode} (${buildingName})
Thời gian: ${visitDate} (${timeRange})
MÃ VÀO CỬA: ${accessCode}
----------------------------------
* Quý khách vui lòng xuất trình mã QR hoặc đọc mã vào cửa này cho Bảo vệ tại sảnh / cổng để làm thủ tục check-in nhanh chóng.`;

    navigator.clipboard.writeText(message);
    setCopiedText(true);
    toast.success("Đã sao chép tin nhắn gửi khách! Bạn có thể dán trực tiếp vào Zalo / SMS.");
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleDownloadQr = () => {
    if (!qrImage) {
      toast.error("Không có dữ liệu ảnh QR để tải!");
      return;
    }
    const link = document.createElement("a");
    link.href = qrImage;
    link.download = `VisitorPass_${accessCode}_${apartmentCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Đã tải ảnh thẻ QR xuống thiết bị!");
  };

  const renderStatusPill = (status) => {
    switch (status) {
      case "REGISTERED":
      case "APPROVED":
      case "PENDING":
        return (
          <span className="status-pill info">
            <Clock size={11} /> Chờ đến
          </span>
        );
      case "CHECKED_IN":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={11} /> Đang ở tòa nhà
          </span>
        );
      case "CHECKED_OUT":
        return <span className="status-pill">Đã rời đi</span>;
      case "CANCELLED":
        return (
          <span className="status-pill danger">
            <XCircle size={11} /> Đã hủy
          </span>
        );
      default:
        return <span className="status-pill">{status}</span>;
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 450,
          borderRadius: 20,
          overflow: "hidden",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-pass-modal-title"
      >
        {/* Header Boarding Pass - Gradient Indigo đồng bộ VietQR Admin */}
        <div
          style={{
            background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)",
            color: "#ffffff",
            padding: "16px 20px",
            position: "relative",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thẻ QR"
            style={{
              position: "absolute",
              top: 14,
              right: 14,
              width: 30,
              height: 30,
              borderRadius: 8,
              border: "none",
              background: "rgba(255,255,255,0.15)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={15} />
          </button>

          <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-widest text-indigo-200 font-semibold mb-1.5">
            <ShieldCheck size={13} className="text-emerald-400" />
            Thẻ Khách Điện Tử (Visitor Pass)
          </div>

          <div className="flex items-end justify-between gap-3 pr-9">
            <div className="min-w-0">
              <div
                id="qr-pass-modal-title"
                className="text-lg font-bold tracking-tight text-white truncate"
              >
                {visitorName}
              </div>
              <div className="text-xs text-indigo-100 flex items-center gap-1.5 mt-0.5">
                <Home size={12} className="text-emerald-400 shrink-0" />
                <span className="font-semibold text-white">{apartmentCode}</span>
                <span>•</span>
                <span className="truncate">{buildingName}</span>
              </div>
            </div>
            <div className="shrink-0">{renderStatusPill(pass.status)}</div>
          </div>
        </div>

        {/* Thân vé gọn sáng chuẩn Indigo/Slate */}
        <div
          className="modal-body"
          style={{
            padding: "18px 22px",
            background: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
          }}
        >
          {/* Khung QR sạch sắc nét giống bên Admin */}
          <div className="flex flex-col items-center w-full">
            <div
              style={{
                padding: 14,
                background: "#ffffff",
                borderRadius: 20,
                border: "2px solid #e0e7ff",
                boxShadow:
                  "0 10px 25px -5px rgba(99, 102, 241, 0.12), 0 8px 10px -6px rgba(99, 102, 241, 0.04)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <VisitorQrImage src={qrImage} accessCode={accessCode} size={208} rounded={8} />
            </div>

            <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-indigo-600" />
              Xuất trình mã QR này cho Bảo vệ tại sảnh để check-in
            </p>

            {/* Access Code Copy Pill */}
            <div className="mt-2.5 inline-flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-xl border border-indigo-200 shadow-2xs">
              <span className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide">
                Mã vé:
              </span>
              <span className="font-mono font-bold text-sm text-indigo-900 tracking-wider tabular-nums">
                {accessCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Sao chép mã vé vào cửa"
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check size={12} className="text-emerald-600" /> Đã chép
                  </>
                ) : (
                  <>
                    <Copy size={12} /> Chép
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Card thông tin chi tiết 2x2 */}
          <div className="w-full p-3.5 bg-white border border-slate-200 rounded-2xl grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs shadow-2xs">
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <User size={11} /> Khách đến thăm
              </span>
              <strong className="text-slate-900 block truncate mt-0.5">{visitorName}</strong>
            </div>

            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Phone size={11} /> Số điện thoại
              </span>
              <strong className="font-mono tabular-nums text-slate-900 block truncate mt-0.5">
                {visitorPhone}
              </strong>
            </div>

            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Calendar size={11} /> Ngày hẹn
              </span>
              <strong className="text-slate-900 tabular-nums block mt-0.5">{visitDate}</strong>
            </div>

            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Clock size={11} /> Khung giờ
              </span>
              <strong className="font-mono tabular-nums text-slate-900 block mt-0.5">
                {timeRange}
              </strong>
            </div>

            {note && (
              <div className="col-span-2 pt-2 border-t border-slate-100 flex items-start gap-2">
                <FileText size={12} className="text-slate-400 shrink-0 mt-0.5" />
                <span className="text-slate-700 italic break-words min-w-0">{note}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Modal */}
        <div
          className="modal-footer"
          style={{
            justifyContent: "space-between",
            padding: "12px 20px",
            background: "#ffffff",
            borderTop: "1px solid #e2e8f0",
          }}
        >
          <button
            type="button"
            onClick={handleCopyMessage}
            className="btn-secondary flex-1 justify-center"
          >
            {copiedText ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            {copiedText ? "Đã sao chép" : "Gửi tin nhắn Zalo"}
          </button>

          <button
            type="button"
            onClick={handleDownloadQr}
            className="btn-brand-primary flex-1 justify-center"
            style={{ backgroundColor: "#312e81", borderColor: "#312e81" }}
          >
            <Download size={14} />
            Tải ảnh QR
          </button>
        </div>
      </div>
    </div>
  );
}
