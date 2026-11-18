import React, { useState, useEffect } from "react";
import { CheckCircle2, X, CreditCard, Banknote, ShieldCheck } from "lucide-react";
import invoiceApi from "../../api/invoiceApi";
import { toast } from "react-toastify";

export default function ConfirmPaymentModal({ invoice, onClose, onSuccess }) {
  const [method, setMethod] = useState("BANK_TRANSFER"); // "BANK_TRANSFER" hoặc "CASH"
  const [amount, setAmount] = useState(0);
  const [transactionCode, setTransactionCode] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (invoice) {
      const total = Number(invoice.totalAmount) || 0;
      const paid = Number(invoice.paidAmount ?? invoice.amountPaid ?? 0);
      const remaining = Math.max(0, total - paid);
      const defaultAmount = remaining > 0 ? remaining : total;

      setAmount(defaultAmount);
      setMethod("BANK_TRANSFER");
      setTransactionCode(`MBB-${Date.now().toString().slice(-6)}`);
      setNote(
        `Xác nhận đối soát thanh toán chuyển khoản cho HĐ ${
          invoice.invoiceCode || `HD-${invoice.id}`
        }`
      );
    }
  }, [invoice]);

  if (!invoice) return null;

  const total = Number(invoice.totalAmount) || 0;
  const paid = Number(invoice.paidAmount ?? invoice.amountPaid ?? 0);
  const remaining = Math.max(0, total - paid);

  const handleMethodChange = (newMethod) => {
    setMethod(newMethod);
    if (newMethod === "BANK_TRANSFER") {
      setTransactionCode(`MBB-${Date.now().toString().slice(-6)}`);
      setNote(
        `Xác nhận đối soát thanh toán chuyển khoản cho HĐ ${
          invoice.invoiceCode || `HD-${invoice.id}`
        }`
      );
    } else {
      setTransactionCode(`CASH-${Date.now().toString().slice(-6)}`);
      setNote(
        `Thu tiền mặt trực tiếp tại quầy BQL cho HĐ ${
          invoice.invoiceCode || `HD-${invoice.id}`
        }`
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amountNum = Number(amount);
    if (!amountNum || amountNum <= 0) {
      toast.error("Vui lòng nhập số tiền thanh toán hợp lệ!");
      return;
    }
    if (amountNum > remaining) {
      toast.error(
        `Số tiền thanh toán (${amountNum.toLocaleString()} ₫) không được vượt quá số tiền còn nợ (${remaining.toLocaleString()} ₫)!`
      );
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
        amount: amountNum,
        transactionCode: tx,
        paymentMethod: method,
      };

      await invoiceApi.confirmPayment(payload);
      toast.success(
        `Xác nhận thanh toán ${amountNum.toLocaleString()} ₫ (${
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
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 520, borderRadius: 16 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600" />
            <h3 className="font-semibold text-base text-stone-900">
              Xác Nhận Thu Phí / Đối Soát Thanh Toán
            </h3>
          </div>
          <button type="button" className="table-action-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            {/* Card thông tin hóa đơn */}
            <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-500">Mã hóa đơn:</span>
                <strong className="font-mono text-stone-900">
                  {invoice.invoiceCode || `INV-${invoice.id}`}
                </strong>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-500">Căn hộ & Cư dân:</span>
                <span className="font-medium text-stone-900">
                  <span className="apt-badge mr-1.5">{invoice.apartmentCode}</span>
                  {invoice.residentName || "Cư dân căn hộ"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-stone-200">
                <span className="text-stone-500">Tổng hóa đơn:</span>
                <span className="font-mono font-semibold text-stone-900">
                  {total.toLocaleString()} ₫
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-500 font-semibold text-rose-700">
                  Số tiền còn nợ:
                </span>
                <span className="font-mono font-bold text-rose-600 text-sm">
                  {remaining.toLocaleString()} ₫
                </span>
              </div>
            </div>

            {/* Chọn hình thức thanh toán */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-2">
                Hình Thức Thanh Toán <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    method === "BANK_TRANSFER"
                      ? "border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20 text-emerald-950"
                      : "border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
                  }`}
                  onClick={() => handleMethodChange("BANK_TRANSFER")}
                >
                  <CreditCard
                    size={18}
                    className={
                      method === "BANK_TRANSFER"
                        ? "text-emerald-600 mt-0.5"
                        : "text-stone-400 mt-0.5"
                    }
                  />
                  <div>
                    <div className="font-semibold text-xs">Chuyển khoản (VietQR)</div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      Đối soát sao kê ngân hàng
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    method === "CASH"
                      ? "border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20 text-emerald-950"
                      : "border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
                  }`}
                  onClick={() => handleMethodChange("CASH")}
                >
                  <Banknote
                    size={18}
                    className={
                      method === "CASH"
                        ? "text-emerald-600 mt-0.5"
                        : "text-stone-400 mt-0.5"
                    }
                  />
                  <div>
                    <div className="font-semibold text-xs">Tiền mặt</div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      Thu trực tiếp tại quầy BQL
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Số tiền thanh toán */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-stone-700">
                  Số Tiền Thực Thu (₫) <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  className="text-[11px] text-indigo-600 hover:text-indigo-800 font-medium"
                  onClick={() => setAmount(remaining)}
                >
                  Nộp đủ (100%)
                </button>
              </div>
              <input
                type="number"
                className="input-field font-mono font-bold text-sm text-stone-900"
                min="1000"
                max={remaining}
                step="1000"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                required
              />
              <div className="text-[11px] text-stone-500 mt-1">
                Bằng chữ: <em>{amount > 0 ? `${amount.toLocaleString()} đồng` : "0 đồng"}</em>
              </div>
            </div>

            {/* Mã giao dịch / Số biên lai */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Mã Giao Dịch / Số Biên Lai
              </label>
              <input
                type="text"
                className="input-field font-mono text-xs"
                placeholder={
                  method === "BANK_TRANSFER"
                    ? "VD: MBB123456, VCB987654..."
                    : "VD: CSH-001..."
                }
                value={transactionCode}
                onChange={(e) => setTransactionCode(e.target.value)}
              />
              <span className="text-[11px] text-stone-400 block mt-0.5">
                Mã tham chiếu từ sao kê ngân hàng hoặc số phiếu thu tiền mặt
              </span>
            </div>

            {/* Ghi chú */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Ghi Chú Nghiệp Vụ
              </label>
              <input
                type="text"
                className="input-field text-xs"
                placeholder="VD: Cư dân chuyển khoản qua VietQR, đã kiểm tra tài khoản nhận đủ"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-stone-500">
              <ShieldCheck size={14} className="text-emerald-600" />
              <span>Ghi nhận giao dịch vào sổ quỹ</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-secondary"
                disabled={submitting}
                onClick={onClose}
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                className="btn-brand-primary flex items-center gap-1.5"
                style={{
                  backgroundColor: "#059669",
                  borderColor: "#059669",
                }}
                disabled={submitting}
              >
                <CheckCircle2 size={15} />
                {submitting ? "Đang xử lý..." : "Xác Nhận Đã Nhận Tiền"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
