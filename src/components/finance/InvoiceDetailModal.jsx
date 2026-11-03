import React from "react";
import { Receipt, CheckCircle2, X, QrCode } from "lucide-react";

export default function InvoiceDetailModal({
  invoice,
  onClose,
  onMarkAsPaid,
  getStatusBadge,
  onShowPaymentQR,
}) {
  if (!invoice) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <Receipt size={18} className="text-stone-800" />
                <h3 className="font-semibold text-base text-stone-900">
                  Chi Tiết Phiếu Thu: {invoice.id}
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
                  {getStatusBadge ? getStatusBadge(invoice.status) : <span className="status-pill">{invoice.status}</span>}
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
                        {Number(invoice.managementFee ?? invoice.serviceFee ?? 0).toLocaleString()} ₫
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-sans">Phí trông giữ phương tiện (Ô tô & Xe máy)</td>
                      <td className="p-2.5 text-right font-semibold">
                        {Number(invoice.vehicleFee ?? invoice.parkingFee ?? 0).toLocaleString()} ₫
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-sans">Tiền điện sinh hoạt tiêu thụ</td>
                      <td className="p-2.5 text-right font-semibold">
                        {Number(invoice.electricityFee ?? 0).toLocaleString()} ₫
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-sans">Tiền nước sinh hoạt tiêu thụ</td>
                      <td className="p-2.5 text-right font-semibold">
                        {Number(invoice.waterFee ?? 0).toLocaleString()} ₫
                      </td>
                    </tr>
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

              {invoice.paymentDate && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                  ✓ Đã thanh toán lúc: <strong>{invoice.paymentDate}</strong> qua hình thức:{" "}
                  <strong>{invoice.paymentMethod}</strong>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onClose()}
              >
                Đóng
              </button>
              {invoice.status !== "PAID" && onShowPaymentQR && (
                <button
                  type="button"
                  className="btn-secondary text-indigo-600 border-indigo-200 hover:bg-indigo-50 flex items-center gap-1.5"
                  onClick={() => {
                    onClose();
                    onShowPaymentQR(invoice.id);
                  }}
                >
                  <QrCode size={14} /> Xem Mã QR
                </button>
              )}
              {invoice.status !== "PAID" && (
                <button
                  type="button"
                  className="btn-brand-primary"
                  onClick={() => onMarkAsPaid(invoice)}
                >
                  <CheckCircle2 size={14} /> Xác Nhận Đã Thu Tiền
                </button>
              )}
            </div>
          </div>
        </div>
  );
}
