import React, { useState, useEffect, useMemo } from "react";
import {
  CheckCircle2,
  X,
  CreditCard,
  Banknote,
  ShieldCheck,
  Check,
  RefreshCw,
  Loader2,
  Receipt,
  Calendar,
} from "lucide-react";
import invoiceApi from "../../api/invoiceApi";
import { toast } from "react-toastify";

const VN_DIGITS = [
  "không",
  "một",
  "hai",
  "ba",
  "bốn",
  "năm",
  "sáu",
  "bảy",
  "tám",
  "chín",
];
const VN_SCALES = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ", "triệu tỷ"];

function readThreeDigits(num, isFirstGroup) {
  const hundreds = Math.floor(num / 100);
  const tens = Math.floor((num % 100) / 10);
  const units = num % 10;

  if (hundreds === 0 && tens === 0 && units === 0) return "";

  const parts = [];
  if (!isFirstGroup || hundreds > 0) {
    parts.push(`${VN_DIGITS[hundreds]} trăm`);
  }

  if (tens === 0 && units > 0 && (!isFirstGroup || hundreds > 0)) {
    parts.push("lẻ");
  } else if (tens === 1) {
    parts.push("mười");
  } else if (tens > 1) {
    parts.push(`${VN_DIGITS[tens]} mươi`);
  }

  if (units === 1) {
    parts.push(tens > 1 ? "mốt" : "một");
  } else if (units === 5) {
    parts.push(tens >= 1 ? "lăm" : "năm");
  } else if (units > 0) {
    parts.push(VN_DIGITS[units]);
  }

  return parts.join(" ");
}

function numberToVietnameseWords(amount) {
  const rounded = Math.round(Math.abs(Number(amount) || 0));
  if (rounded === 0) return "Không đồng";

  const groups = [];
  let n = rounded;
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }

  const words = [];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    const groupVal = groups[i];
    if (groupVal === 0) continue;
    const isFirst = words.length === 0;
    const text = readThreeDigits(groupVal, isFirst);
    if (text) {
      words.push(VN_SCALES[i] ? `${text} ${VN_SCALES[i]}` : text);
    }
  }

  const sentence = words.join(" ").trim();
  if (!sentence) return "Không đồng";
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)} đồng`;
}

function generateTransactionCode(paymentMethod) {
  const prefix = paymentMethod === "CASH" ? "CASH" : "MBB";
  return `${prefix}-${Date.now().toString().slice(-6)}`;
}

function formatBillingMonthLabel(invoice) {
  const raw = String(invoice?.month || invoice?.billingMonth || "").trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}/.test(raw)) {
    const [year, month] = raw.split("-");
    return `Tháng ${month}/${year}`;
  }
  return `Tháng ${raw}`;
}

export default function ConfirmPaymentModal({ invoice, onClose, onSuccess }) {
  const [method, setMethod] = useState("BANK_TRANSFER"); // "BANK_TRANSFER" hoặc "CASH"
  const [transactionCode, setTransactionCode] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const total = Number(invoice?.totalAmount) || 0;
  const invoiceCode = invoice?.invoiceCode || (invoice ? `HD-${invoice.id}` : "");
  const billingMonthLabel = useMemo(() => formatBillingMonthLabel(invoice), [invoice]);
  const amountInWords = useMemo(() => numberToVietnameseWords(total), [total]);

  useEffect(() => {
    if (invoice) {
      const code = invoice.invoiceCode || `HD-${invoice.id}`;
      setMethod("BANK_TRANSFER");
      setTransactionCode(generateTransactionCode("BANK_TRANSFER"));
      setNote(`Xác nhận đối soát thanh toán chuyển khoản cho HĐ ${code}`);
    }
  }, [invoice]);

  useEffect(() => {
    if (!invoice) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [invoice, submitting, onClose]);

  if (!invoice) return null;

  const isOverdue = String(invoice.status || "").toUpperCase() === "OVERDUE";

  const handleMethodChange = (newMethod) => {
    setMethod(newMethod);
    setTransactionCode(generateTransactionCode(newMethod));
    if (newMethod === "BANK_TRANSFER") {
      setNote(`Xác nhận đối soát thanh toán chuyển khoản cho HĐ ${invoiceCode}`);
    } else {
      setNote(`Thu tiền mặt trực tiếp tại quầy BQL cho HĐ ${invoiceCode}`);
    }
  };

  const handleRegenerateCode = () => {
    setTransactionCode(generateTransactionCode(method));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!total || total <= 0) {
      toast.error("Hóa đơn không có số tiền cần thanh toán!");
      return;
    }

    const tx =
      transactionCode.trim() ||
      (method === "CASH"
        ? `CASH-${Date.now().toString().slice(-6)}`
        : `BANK-${Date.now().toString().slice(-6)}`);

    try {
      setSubmitting(true);
      const payload = {
        invoiceId: invoice.id,
        amount: total,
        transactionCode: tx,
        paymentMethod: method,
      };

      await invoiceApi.confirmPayment(payload);
      toast.success(
        `Xác nhận thanh toán ${total.toLocaleString("vi-VN")} ₫ (${
          method === "CASH" ? "Tiền mặt" : "Chuyển khoản"
        }) cho hóa đơn ${invoice.invoiceCode || invoice.id} thành công!`
      );
      onClose();
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error("Lỗi xác nhận thanh toán:", error);
      toast.error(
        error.response?.data?.message || "Xác nhận thanh toán thất bại!"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay cpm-overlay"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="modal-dialog cpm-dialog"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-payment-modal-title"
      >
        {/* Header */}
        <div className="cpm-header">
          <div className="cpm-header-left">
            <div className="cpm-header-icon" aria-hidden="true">
              <CheckCircle2 size={20} />
            </div>
            <div className="cpm-header-text">
              <h2 id="confirm-payment-modal-title" className="cpm-title">
                Xác Nhận Thu Phí / Đối Soát Thanh Toán
              </h2>
              <p className="cpm-subtitle">
                Kiểm tra chứng từ thanh toán và ghi nhận hoàn tất công nợ vào sổ quỹ BQL.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="cpm-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng hộp thoại xác nhận thu phí"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="cpm-body">
            {/* Voucher / Receipt Summary Card */}
            <div className="cpm-receipt-card">
              <div className="cpm-receipt-top">
                <div className="cpm-receipt-identity">
                  <div className="cpm-receipt-resident-row">
                    {invoice.apartmentCode && (
                      <span className="apt-badge">{invoice.apartmentCode}</span>
                    )}
                    <span className="cpm-receipt-resident">
                      {invoice.residentName || "Cư dân căn hộ"}
                    </span>
                  </div>

                  <div className="cpm-receipt-meta-row">
                    <span className="cpm-invoice-code-pill">
                      <Receipt size={12} />
                      {invoice.invoiceCode || `INV-${invoice.id}`}
                    </span>
                    {billingMonthLabel && (
                      <>
                        <span className="cpm-meta-dot" aria-hidden="true" />
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} />
                          {billingMonthLabel}
                        </span>
                      </>
                    )}
                    {invoice.buildingName && (
                      <>
                        <span className="cpm-meta-dot" aria-hidden="true" />
                        <span>{invoice.buildingName}</span>
                      </>
                    )}
                  </div>
                </div>

                <span
                  className={`cpm-status-chip ${
                    isOverdue ? "is-overdue" : "is-unpaid"
                  }`}
                >
                  {isOverdue ? "Quá hạn" : "Chờ thanh toán"}
                </span>
              </div>

              <div className="cpm-receipt-amount-box">
                <div className="cpm-amount-row">
                  <div className="cpm-amount-label-col">
                    <span className="cpm-amount-label">Số tiền thực thu</span>
                    <span className="cpm-amount-badge">
                      <Check size={11} strokeWidth={2.75} />
                      Thanh toán toàn bộ 100%
                    </span>
                  </div>

                  <div className="cpm-amount-value">
                    <span>{total.toLocaleString("vi-VN")}</span>
                    <span className="cpm-amount-currency">₫</span>
                  </div>
                </div>

                <div className="cpm-amount-words">
                  <strong>Bằng chữ:</strong>
                  <em>{amountInWords}</em>
                </div>
              </div>
            </div>

            {/* Hình thức thanh toán */}
            <div>
              <div className="cpm-section-label">
                <span>
                  Hình thức thanh toán<span className="cpm-required">*</span>
                </span>
              </div>

              <div
                className="cpm-method-grid"
                role="radiogroup"
                aria-label="Hình thức thanh toán"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={method === "BANK_TRANSFER"}
                  className={`cpm-method-card${
                    method === "BANK_TRANSFER" ? " is-active" : ""
                  }`}
                  onClick={() => handleMethodChange("BANK_TRANSFER")}
                >
                  <div className="cpm-method-icon" aria-hidden="true">
                    <CreditCard size={18} />
                  </div>
                  <div className="cpm-method-content">
                    <div className="cpm-method-title">
                      <span>Chuyển khoản</span>
                      <span className="cpm-method-tag">VietQR</span>
                    </div>
                    <div className="cpm-method-desc">
                      Đối soát theo sao kê ngân hàng
                    </div>
                  </div>
                  <span className="cpm-method-check" aria-hidden="true">
                    <Check size={11} strokeWidth={3} />
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={method === "CASH"}
                  className={`cpm-method-card${
                    method === "CASH" ? " is-active" : ""
                  }`}
                  onClick={() => handleMethodChange("CASH")}
                >
                  <div className="cpm-method-icon" aria-hidden="true">
                    <Banknote size={18} />
                  </div>
                  <div className="cpm-method-content">
                    <div className="cpm-method-title">
                      <span>Tiền mặt</span>
                    </div>
                    <div className="cpm-method-desc">
                      Thu trực tiếp tại quầy lễ tân BQL
                    </div>
                  </div>
                  <span className="cpm-method-check" aria-hidden="true">
                    <Check size={11} strokeWidth={3} />
                  </span>
                </button>
              </div>
            </div>

            {/* Thông tin đối soát */}
            <div>
              <div className="cpm-section-label">
                <span>Thông tin đối soát</span>
              </div>

              <div className="cpm-fields-stack">
                <div className="form-field-group">
                  <label htmlFor="cpm-tx-code">
                    {method === "BANK_TRANSFER"
                      ? "Mã giao dịch ngân hàng"
                      : "Số phiếu thu / biên lai"}
                  </label>
                  <div className="cpm-input-action-wrap">
                    <input
                      id="cpm-tx-code"
                      type="text"
                      className="form-control-input"
                      placeholder={
                        method === "BANK_TRANSFER"
                          ? "VD: MBB123456, VCB987654..."
                          : "VD: CASH-001234..."
                      }
                      value={transactionCode}
                      onChange={(e) => setTransactionCode(e.target.value)}
                    />
                    <button
                      type="button"
                      className="cpm-regen-btn"
                      onClick={handleRegenerateCode}
                      title="Tạo mã tham chiếu mới"
                    >
                      <RefreshCw size={12} />
                      <span>Tạo mã</span>
                    </button>
                  </div>
                  <span className="cpm-field-hint">
                    {method === "BANK_TRANSFER"
                      ? "Mã tham chiếu từ sao kê ngân hàng (tự động tạo nếu để trống)."
                      : "Số biên lai thu tiền mặt tại quầy (tự động tạo nếu để trống)."}
                  </span>
                </div>

                <div className="form-field-group">
                  <label htmlFor="cpm-note">Ghi chú nghiệp vụ</label>
                  <textarea
                    id="cpm-note"
                    rows={2}
                    className="form-control-textarea cpm-textarea"
                    placeholder="VD: Cư dân chuyển khoản qua VietQR, đã đối soát tài khoản nhận đủ..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="cpm-footer">
            <div className="cpm-footer-trust">
              <ShieldCheck size={15} className="cpm-footer-trust-icon" />
              <span>Ghi nhận giao dịch vào sổ quỹ</span>
            </div>

            <div className="cpm-footer-actions">
              <button
                type="button"
                className="btn-secondary cpm-btn-cancel"
                disabled={submitting}
                onClick={onClose}
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                className="cpm-btn-confirm"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Đang xử lý...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    <span>Xác Nhận Đã Nhận Tiền</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
