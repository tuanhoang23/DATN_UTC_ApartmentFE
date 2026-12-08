import React, { useState, useEffect } from "react";
import {
  QrCode,
  X,
  Copy,
  Check,
  Download,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { toast } from "react-toastify";

export default function ResidentPaymentQrModal({
  isOpen,
  bill,
  apartmentCode = "",
  loading = false,
  qrData = null,
  onClose,
  onConfirmTransferred,
}) {
  const [copiedField, setCopiedField] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !bill) return null;

  const amountVal = Number(
    qrData?.totalAmount ?? qrData?.amount ?? qrData?.remainingAmount ?? bill.totalAmount ?? 0
  );
  const invoiceCode = qrData?.invoiceCode || bill.invoiceCode || `HD-${bill.id}`;
  const qrUrl =
    qrData?.qrCode ||
    qrData?.qrDataURL ||
    qrData?.data?.qrCode ||
    qrData?.data?.qrDataURL ||
    (typeof qrData === "string" ? qrData : null);

  const handleCopy = (text, fieldLabel) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldLabel);
    toast.success(`Đã sao chép ${fieldLabel}!`);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleDownloadQr = async () => {
    if (!qrUrl) return;
    try {
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `VietQR-${invoiceCode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      toast.success("Đã tải ảnh mã QR thanh toán!");
    } catch {
      window.open(qrUrl, "_blank");
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 460,
          borderRadius: "20px",
          overflow: "hidden",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-qr-modal-title"
      >
        {/* Header Modal - Gradient Indigo giống bên Admin */}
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
              <QrCode size={20} className="text-white" />
            </div>
            <div className="text-left">
              <h3
                id="payment-qr-modal-title"
                style={{
                  color: "#ffffff",
                  fontSize: "15px",
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                Thanh Toán VietQR 24/7
              </h3>
              <p
                style={{
                  color: "#c7d2fe",
                  fontSize: "11px",
                  margin: "2px 0 0 0",
                }}
              >
                Quét mã tự động điền số tiền & nội dung chuyển khoản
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
            aria-label="Đóng cửa sổ thanh toán"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body Modal */}
        <div
          className="modal-body"
          style={{
            padding: "18px 22px",
            background: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
          }}
        >
          {loading ? (
            <div className="loading-spinner-box" style={{ padding: "48px 16px" }}>
              <div className="spinner-ring" />
              <span className="loading-text">
                Đang khởi tạo mã VietQR từ hệ thống ngân hàng...
              </span>
            </div>
          ) : qrData ? (
            <>
              {/* Card Tổng tiền cần thanh toán */}
              <div
                style={{
                  width: "100%",
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "16px",
                  padding: "12px 16px",
                  textAlign: "center",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "4px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      color: "#64748b",
                    }}
                  >
                    Mã Hóa Đơn {apartmentCode ? `• ${apartmentCode}` : ""}
                  </span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontFamily: "monospace",
                      fontWeight: 700,
                      padding: "2px 8px",
                      background: "#e0e7ff",
                      color: "#3730a3",
                      borderRadius: "6px",
                    }}
                  >
                    {invoiceCode}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: "11px",
                    color: "#64748b",
                    fontWeight: 500,
                  }}
                >
                  SỐ TIỀN CẦN THANH TOÁN
                </div>

                <div
                  style={{
                    fontSize: "26px",
                    fontWeight: 800,
                    fontFamily: "monospace",
                    color: "#dc2626",
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "center",
                    gap: "4px",
                    margin: "2px 0",
                  }}
                >
                  <span className="tabular-nums">{amountVal.toLocaleString("vi-VN")}</span>
                  <span style={{ fontSize: "16px", fontWeight: 700 }}>₫</span>
                </div>
              </div>

              {/* KHUNG MÃ QR - CĂN GIỮA TUYỆT ĐỐI */}
              {qrUrl ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      padding: "14px",
                      background: "#ffffff",
                      borderRadius: "20px",
                      border: "2px solid #e0e7ff",
                      boxShadow:
                        "0 10px 25px -5px rgba(99, 102, 241, 0.12), 0 8px 10px -6px rgba(99, 102, 241, 0.04)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto",
                    }}
                  >
                    <img
                      src={qrUrl}
                      alt={`Mã QR thanh toán VietQR ${invoiceCode}`}
                      style={{
                        display: "block",
                        width: "220px",
                        height: "220px",
                        objectFit: "contain",
                        borderRadius: "8px",
                        margin: "0 auto",
                      }}
                    />
                  </div>

                  <p
                    style={{
                      fontSize: "11px",
                      color: "#64748b",
                      marginTop: "8px",
                      marginBottom: "0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "5px",
                      textAlign: "center",
                    }}
                  >
                    <ShieldCheck size={13} className="text-indigo-600" />
                    Mã VietQR chuẩn - Quét tự động bằng mọi Mobile Banking
                  </p>
                </div>
              ) : (
                <div
                  style={{
                    padding: "20px",
                    color: "#64748b",
                    fontSize: "12px",
                    background: "#ffffff",
                    borderRadius: "16px",
                    border: "1px dashed #cbd5e1",
                    width: "100%",
                    textAlign: "center",
                  }}
                >
                  Không tìm thấy đường dẫn mã QR hợp lệ.
                </div>
              )}

              {/* CARD CHI TIẾT CHUYỂN KHOẢN */}
              <div
                style={{
                  width: "100%",
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "16px",
                  padding: "12px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "9px",
                  fontSize: "12px",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                }}
              >
                {/* Hàng 1: Ngân hàng */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px dashed #f1f5f9",
                    paddingBottom: "8px",
                  }}
                >
                  <span style={{ color: "#64748b" }}>Ngân hàng</span>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontWeight: 700,
                      color: "#0f172a",
                    }}
                  >
                    <span
                      style={{
                        background: "#fee2e2",
                        color: "#b91c1c",
                        padding: "1px 6px",
                        borderRadius: "4px",
                        fontSize: "10px",
                        fontWeight: 800,
                      }}
                    >
                      {qrData.bankCode || "BANK"}
                    </span>
                    <span>{qrData.bankName || qrData.bankCode || "Ngân hàng"}</span>
                  </div>
                </div>

                {/* Hàng 2: Chủ tài khoản */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px dashed #f1f5f9",
                    paddingBottom: "8px",
                  }}
                >
                  <span style={{ color: "#64748b" }}>Chủ tài khoản</span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: "#0f172a",
                      textTransform: "uppercase",
                      textAlign: "right",
                    }}
                  >
                    {qrData.accountName || "---"}
                  </span>
                </div>

                {/* Hàng 3: Số tài khoản */}
                {qrData.accountNumber && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      borderBottom: "1px dashed #f1f5f9",
                      paddingBottom: "8px",
                    }}
                  >
                    <span style={{ color: "#64748b" }}>Số tài khoản</span>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontWeight: 700,
                          fontSize: "13px",
                          color: "#0f172a",
                          letterSpacing: "0.5px",
                        }}
                      >
                        {qrData.accountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(qrData.accountNumber, "số tài khoản")}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: "6px",
                          border: "1px solid #c7d2fe",
                          background: copiedField === "số tài khoản" ? "#ecfdf5" : "#eef2ff",
                          color: copiedField === "số tài khoản" ? "#059669" : "#4338ca",
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                        }}
                      >
                        {copiedField === "số tài khoản" ? (
                          <>
                            <Check size={12} /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> Sao chép
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Hàng 4: Nội dung chuyển khoản */}
                {qrData.transferContent && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span style={{ color: "#64748b", flexShrink: 0 }}>Nội dung CK</span>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontWeight: 700,
                          fontSize: "13px",
                          color: "#4338ca",
                          background: "#e0e7ff",
                          padding: "2px 8px",
                          borderRadius: "6px",
                        }}
                      >
                        {qrData.transferContent}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(qrData.transferContent, "nội dung chuyển khoản")
                        }
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: "6px",
                          border: "1px solid #c7d2fe",
                          background:
                            copiedField === "nội dung chuyển khoản" ? "#ecfdf5" : "#eef2ff",
                          color:
                            copiedField === "nội dung chuyển khoản" ? "#059669" : "#4338ca",
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                        }}
                      >
                        {copiedField === "nội dung chuyển khoản" ? (
                          <>
                            <Check size={12} /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> Sao chép
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state-box" style={{ padding: "32px 16px" }}>
              <div className="empty-icon-shield">
                <QrCode size={24} />
              </div>
              <div className="empty-state-title">Không thể khởi tạo mã VietQR</div>
              <p className="empty-state-desc">
                Không thể lấy thông tin thanh toán VietQR cho hóa đơn này. Vui lòng thanh toán trực tiếp tại quầy Lễ tân Ban Quản Lý.
              </p>
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div
          className="modal-footer"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "12px 20px",
            background: "#ffffff",
            borderTop: "1px solid #e2e8f0",
          }}
        >
          {qrUrl ? (
            <button
              type="button"
              className="btn-secondary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                padding: "7px 12px",
              }}
              onClick={handleDownloadQr}
            >
              <Download size={14} /> Tải ảnh QR
            </button>
          ) : (
            <span />
          )}

          <div style={{ display: "flex", gap: "8px" }}>
            {qrData && (
              <button
                type="button"
                className="btn-brand-primary"
                style={{
                  backgroundColor: "#059669",
                  borderColor: "#059669",
                  padding: "7px 14px",
                  fontSize: "12px",
                  borderRadius: "8px",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
                onClick={onConfirmTransferred}
              >
                <CheckCircle2 size={14} />
                Tôi Đã Chuyển Khoản
              </button>
            )}

            <button
              type="button"
              className="btn-secondary"
              style={{
                padding: "7px 14px",
                fontSize: "12px",
                borderRadius: "8px",
              }}
              onClick={onClose}
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
