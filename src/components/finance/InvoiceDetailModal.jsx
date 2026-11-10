import React, { useState, useEffect } from "react";
import { Receipt, CheckCircle2, X, QrCode } from "lucide-react";
import extraFeeApi from "../../api/extraFeeApi";

export default function InvoiceDetailModal({
  invoice,
  onClose,
  onMarkAsPaid,
  getStatusBadge,
  onShowPaymentQR,
}) {
  const [extraFeeItems, setExtraFeeItems] = useState([]);

  useEffect(() => {
    if (invoice && invoice.id && Number(invoice.otherFee) > 0) {
      extraFeeApi
        .getByInvoiceId(invoice.id)
        .then((res) => {
          const list = Array.isArray(res?.data?.data)
            ? res.data.data
            : Array.isArray(res?.data)
            ? res.data
            : [];
          setExtraFeeItems(list);
        })
        .catch(() => setExtraFeeItems([]));
    } else {
      setExtraFeeItems([]);
    }
  }, [invoice]);

  if (!invoice) return null;

  return (
    <div className="modal-overlay" onClick={() => onClose()}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 540 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Receipt size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">
              Chi Tiết Phiếu Thu: {invoice.invoiceCode || `INV-${invoice.id}`}
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={() => onClose()}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Header phiếu thu */}
          <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="apt-badge">{invoice.apartmentCode}</span>
                <span className="font-bold text-sm text-stone-900">
                  {invoice.residentName}
                </span>
              </div>
              {getStatusBadge ? (
                getStatusBadge(invoice.status)
              ) : (
                <span className="status-pill">{invoice.status}</span>
              )}
            </div>
            <div className="text-xs text-stone-500 mt-1 flex items-center justify-between">
              <span>
                Kỳ thu: <strong>Tháng {invoice.month}</strong> ({invoice.buildingName})
              </span>
              <span>
                Hạn nộp: <strong>{invoice.dueDate}</strong>
              </span>
            </div>
          </div>

          {/* Bảng kê chi tiết các khoản mục chi phí */}
          <div className="border border-stone-200 rounded-xl overflow-hidden mb-4">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold">
                <tr>
                  <th className="p-2.5">Khoản Mục Dịch Vụ</th>
                  <th className="p-2.5 text-right">Số Tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 font-mono">
                <tr>
                  <td className="p-2.5 font-sans">Phí dịch vụ quản lý tòa nhà</td>
                  <td className="p-2.5 text-right font-semibold">
                    {Number(
                      invoice.managementFee ?? invoice.serviceFee ?? 0
                    ).toLocaleString()}{" "}
                    ₫
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 font-sans">
                    Phí trông giữ phương tiện (Ô tô & Xe máy)
                  </td>
                  <td className="p-2.5 text-right font-semibold">
                    {Number(
                      invoice.vehicleFee ?? invoice.parkingFee ?? 0
                    ).toLocaleString()}{" "}
                    ₫
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 font-sans">
                    Phí đặt tiện ích (Sân thể thao, BBQ...)
                  </td>
                  <td className="p-2.5 text-right font-semibold">
                    {Number(invoice.facilityFee ?? 0).toLocaleString()} ₫
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 font-sans">
                    <div>Chi phí khác (Cấp lại thẻ, phát sinh...)</div>
                    {extraFeeItems && extraFeeItems.length > 0 && (
                      <div className="mt-1 space-y-0.5 text-[11px] text-stone-500 font-sans">
                        {extraFeeItems.map((item, idx) => (
                          <div
                            key={item.id || idx}
                            className="flex justify-between text-stone-600 pl-2 border-l border-amber-300"
                          >
                            <span>• {item.title}</span>
                            <span className="font-mono">
                              {Number(item.amount).toLocaleString()} ₫
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="p-2.5 text-right font-semibold align-top">
                    {Number(invoice.otherFee ?? 0).toLocaleString()} ₫
                  </td>
                </tr>
                {Number(invoice.electricityFee) > 0 && (
                  <tr>
                    <td className="p-2.5 font-sans">
                      Tiền điện sinh hoạt tiêu thụ
                    </td>
                    <td className="p-2.5 text-right font-semibold">
                      {Number(invoice.electricityFee).toLocaleString()} ₫
                    </td>
                  </tr>
                )}
                {Number(invoice.waterFee) > 0 && (
                  <tr>
                    <td className="p-2.5 font-sans">
                      Tiền nước sinh hoạt tiêu thụ
                    </td>
                    <td className="p-2.5 text-right font-semibold">
                      {Number(invoice.waterFee).toLocaleString()} ₫
                    </td>
                  </tr>
                )}
                {(() => {
                  const total = Number(invoice.totalAmount ?? 0);
                  const paid = Number(
                    invoice.paidAmount ?? invoice.amountPaid ?? 0
                  );
                  const remaining = Math.max(0, total - paid);

                  return (
                    <>
                      <tr className="bg-stone-50 font-sans font-bold text-stone-900 text-sm">
                        <td className="p-3">TỔNG CỘNG HÓA ĐƠN</td>
                        <td className="p-3 text-right font-mono text-base text-stone-900">
                          {total.toLocaleString()} ₫
                        </td>
                      </tr>

                      {invoice.status === "PARTIALLY_PAID" && (
                        <>
                          <tr className="bg-emerald-50/60 font-sans text-emerald-800 text-xs">
                            <td className="p-2.5 font-medium pl-4">
                              ✓ Đã thanh toán trước:
                            </td>
                            <td className="p-2.5 text-right font-mono font-semibold">
                              - {paid.toLocaleString()} ₫
                            </td>
                          </tr>
                          <tr className="bg-rose-50 font-sans text-rose-900 font-bold text-sm">
                            <td className="p-3 pl-4">
                              SỐ TIỀN CÒN LẠI CẦN NỘP:
                            </td>
                            <td className="p-3 text-right font-mono text-base text-rose-700">
                              {remaining.toLocaleString()} ₫
                            </td>
                          </tr>
                        </>
                      )}
                    </>
                  );
                })()}
              </tbody>
            </table>
          </div>
        </div>

        <div className="modal-footer flex items-center justify-between">
          <div className="flex items-center gap-2">
            {invoice.status !== "PAID" && onShowPaymentQR && (
              <button
                type="button"
                className="btn-secondary flex items-center gap-1.5"
                onClick={() => onShowPaymentQR(invoice.id)}
              >
                <QrCode size={14} />
                Quét VietQR
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onClose()}
            >
              Đóng
            </button>
            {invoice.status !== "PAID" && onMarkAsPaid && (
              <button
                type="button"
                className="btn-brand-primary flex items-center gap-1.5"
                onClick={() => {
                  onClose();
                  onMarkAsPaid(invoice);
                }}
              >
                <CheckCircle2 size={14} />
                Xác nhận đã nộp
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
