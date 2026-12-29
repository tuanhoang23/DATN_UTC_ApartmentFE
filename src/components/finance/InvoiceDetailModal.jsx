import React, { useState, useEffect, useCallback } from "react";
import { Receipt, CheckCircle2, X, QrCode, PlusCircle, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import extraFeeApi from "../../api/extraFeeApi";

const FEE_TYPE_OPTIONS = [
  { value: "CARD_REISSUE", label: "Cấp lại thẻ (cư dân / xe)" },
  { value: "PENALTY", label: "Phạt vi phạm nội quy" },
  { value: "REPAIR", label: "Sửa chữa / Đền bù" },
  { value: "OTHER", label: "Chi phí phát sinh khác" },
];

function getNextBillingMonthInfo(invoice) {
  if (!invoice) return null;
  let year;
  let month;
  const raw = String(invoice.billingMonth || invoice.month || "").trim();
  if (/^\d{4}-\d{2}/.test(raw)) {
    const parts = raw.split("-");
    year = Number(parts[0]);
    month = Number(parts[1]);
  } else if (/^\d{1,2}\/\d{4}/.test(raw)) {
    const parts = raw.split("/");
    month = Number(parts[0]);
    year = Number(parts[1]);
  }
  if (!year || !month) {
    const now = new Date();
    year = now.getFullYear();
    month = now.getMonth() + 1;
  }
  month += 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }
  const mm = String(month).padStart(2, "0");
  return {
    query: `${year}-${mm}`,
    label: `${mm}/${year}`,
  };
}

export default function InvoiceDetailModal({
  invoice,
  onClose,
  onMarkAsPaid,
  getStatusBadge,
  onShowPaymentQR,
  onExtraFeeChanged,
  readOnly = false,
}) {
  const [extraFeeItems, setExtraFeeItems] = useState([]);
  const [nextMonthPendingFees, setNextMonthPendingFees] = useState([]);
  const [showAddExtraForm, setShowAddExtraForm] = useState(false);
  const [extraTitle, setExtraTitle] = useState("");
  const [extraFeeType, setExtraFeeType] = useState("CARD_REISSUE");
  const [extraAmount, setExtraAmount] = useState("");
  const [extraNote, setExtraNote] = useState("");
  const [savingExtra, setSavingExtra] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const nextMonthInfo = getNextBillingMonthInfo(invoice);

  const loadExtraFees = useCallback(async (invoiceId) => {
    if (!invoiceId) {
      setExtraFeeItems([]);
      return;
    }
    try {
      const res = await extraFeeApi.getByInvoiceId(invoiceId);
      const list = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
        ? res.data
        : [];
      setExtraFeeItems(list);
    } catch {
      setExtraFeeItems([]);
    }
  }, []);

  const loadNextMonthPendingFees = useCallback(async (apartmentId, monthQuery) => {
    if (!apartmentId || !monthQuery) {
      setNextMonthPendingFees([]);
      return;
    }
    try {
      const res = await extraFeeApi.getPending(apartmentId, monthQuery);
      const list = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
        ? res.data
        : [];
      setNextMonthPendingFees(list);
    } catch {
      setNextMonthPendingFees([]);
    }
  }, []);

  useEffect(() => {
    if (invoice?.id) {
      loadExtraFees(invoice.id);
      const paid = String(invoice.status || "").toUpperCase() === "PAID";
      const nextInfo = getNextBillingMonthInfo(invoice);
      if (paid && invoice.apartmentId && nextInfo?.query) {
        loadNextMonthPendingFees(invoice.apartmentId, nextInfo.query);
      } else {
        setNextMonthPendingFees([]);
      }
    } else {
      setExtraFeeItems([]);
      setNextMonthPendingFees([]);
    }
    setShowAddExtraForm(false);
    setExtraTitle("");
    setExtraFeeType("CARD_REISSUE");
    setExtraAmount("");
    setExtraNote("");
  }, [invoice?.id, invoice?.status, invoice?.apartmentId, invoice?.billingMonth, invoice?.month, loadExtraFees, loadNextMonthPendingFees]);

  if (!invoice) return null;

  const isPaid = String(invoice.status || "").toUpperCase() === "PAID";

  const applyPreset = (title, feeType, amount) => {
    setExtraTitle(title);
    setExtraFeeType(feeType);
    setExtraAmount(String(amount));
  };

  const handleAddExtraFee = async (e) => {
    e.preventDefault();
    const numericAmount = Number(extraAmount);
    if (!extraTitle.trim()) {
      toast.error("Vui lòng nhập tên khoản chi phí phát sinh!");
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      toast.error("Số tiền chi phí phát sinh phải lớn hơn 0!");
      return;
    }

    try {
      setSavingExtra(true);
      const res = await extraFeeApi.addToInvoice(invoice.id, {
        title: extraTitle.trim(),
        feeType: extraFeeType || "OTHER",
        amount: numericAmount,
        note: extraNote.trim() || null,
      });

      const created = res?.data?.data || res?.data;
      const serverMsg = res?.data?.message;
      toast.success(
        serverMsg ||
          (isPaid
            ? `Đã chuyển khoản phí phát sinh sang kỳ tháng ${nextMonthInfo?.label || "sau"}!`
            : "Đã thêm chi phí phát sinh vào hóa đơn!")
      );

      setShowAddExtraForm(false);
      setExtraTitle("");
      setExtraFeeType("CARD_REISSUE");
      setExtraAmount("");
      setExtraNote("");

      if (isPaid) {
        if (invoice.apartmentId && nextMonthInfo?.query) {
          await loadNextMonthPendingFees(invoice.apartmentId, nextMonthInfo.query);
        }
        if (onExtraFeeChanged) {
          await onExtraFeeChanged(created?.invoiceId || null, 0);
        }
      } else {
        await loadExtraFees(invoice.id);
        if (onExtraFeeChanged) {
          await onExtraFeeChanged(invoice.id, numericAmount);
        }
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Không thể thêm chi phí phát sinh!"
      );
    } finally {
      setSavingExtra(false);
    }
  };

  const handleCancelExtraFee = async (item, isCarryOverPending = false) => {
    if (!item?.id) return;
    try {
      setCancellingId(item.id);
      await extraFeeApi.cancel(item.id);
      toast.success(`Đã hủy khoản phí "${item.title}"!`);
      if (isCarryOverPending) {
        if (invoice.apartmentId && nextMonthInfo?.query) {
          await loadNextMonthPendingFees(invoice.apartmentId, nextMonthInfo.query);
        }
      } else {
        await loadExtraFees(invoice.id);
        if (onExtraFeeChanged) {
          await onExtraFeeChanged(invoice.id, -(Number(item.amount) || 0));
        }
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Không thể hủy khoản chi phí phát sinh!"
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="modal-overlay" onClick={() => onClose()}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 780,
          width: "min(780px, calc(100vw - 32px))",
          maxHeight: "92vh",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        <div
          className="modal-header"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              minWidth: 0,
              flex: 1,
            }}
          >
            <Receipt size={18} style={{ color: "#292524", flexShrink: 0 }} />
            <h3
              style={{
                margin: 0,
                fontSize: "16px",
                fontWeight: 700,
                color: "#1c1917",
                minWidth: 0,
                wordBreak: "break-word",
              }}
            >
              Chi Tiết Phiếu Thu: {invoice.invoiceCode || `INV-${invoice.id}`}
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            style={{ flexShrink: 0 }}
            onClick={() => onClose()}
          >
            <X size={16} />
          </button>
        </div>

        <div
          className="modal-body"
          style={{
            boxSizing: "border-box",
            overflowX: "hidden",
            overflowY: "auto",
            width: "100%",
          }}
        >
          {/* Header phiếu thu */}
          <div
            style={{
              padding: "14px 16px",
              backgroundColor: "#fafaf9",
              border: "1px solid #e7e5e4",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "100%",
              minWidth: 0,
              flexShrink: 0,
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  minWidth: 0,
                  flex: "1 1 auto",
                  flexWrap: "wrap",
                }}
              >
                <span className="apt-badge" style={{ flexShrink: 0 }}>
                  {invoice.apartmentCode}
                </span>
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: "14px",
                    color: "#1c1917",
                    wordBreak: "break-word",
                  }}
                >
                  {invoice.residentName}
                </span>
              </div>
              {getStatusBadge ? (
                getStatusBadge(invoice.status)
              ) : (
                <span className="status-pill">{invoice.status}</span>
              )}
            </div>
            <div
              style={{
                fontSize: "12.5px",
                color: "#78716c",
                marginTop: "6px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px 16px",
                flexWrap: "wrap",
              }}
            >
              <span style={{ wordBreak: "break-word" }}>
                Kỳ thu:{" "}
                <strong style={{ color: "#292524" }}>
                  Tháng{" "}
                  {invoice.month ||
                    (invoice.billingMonth
                      ? invoice.billingMonth.substring(0, 7)
                      : "")}
                </strong>{" "}
                {invoice.buildingName ? `(${invoice.buildingName})` : ""}
              </span>
              <span style={{ whiteSpace: "nowrap" }}>
                Hạn nộp:{" "}
                <strong style={{ color: "#292524" }}>{invoice.dueDate}</strong>
              </span>
            </div>
          </div>

          {/* Bảng kê chi tiết các khoản mục chi phí */}
          <div
            style={{
              border: "1px solid #e7e5e4",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "100%",
              minWidth: 0,
              flexShrink: 0,
              overflow: "hidden",
              boxSizing: "border-box",
              backgroundColor: "#ffffff",
            }}
          >
            <table
              style={{
                width: "100%",
                tableLayout: "fixed",
                borderCollapse: "collapse",
                fontSize: "13px",
                textAlign: "left",
              }}
            >
              <colgroup>
                <col />
                <col style={{ width: "160px" }} />
              </colgroup>
              <thead
                style={{
                  backgroundColor: "#fafaf9",
                  borderBottom: "1px solid #e7e5e4",
                  color: "#57534e",
                  fontWeight: 600,
                }}
              >
                <tr>
                  <th
                    style={{
                      padding: "10px 14px",
                      textAlign: "left",
                      fontSize: "12.5px",
                      fontWeight: 600,
                    }}
                  >
                    Khoản Mục Dịch Vụ
                  </th>
                  <th
                    style={{
                      padding: "10px 14px",
                      textAlign: "right",
                      whiteSpace: "nowrap",
                      fontSize: "12.5px",
                      fontWeight: 600,
                    }}
                  >
                    Số Tiền
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td
                    style={{
                      padding: "11px 14px",
                      borderBottom: "1px solid #f5f5f4",
                      color: "#292524",
                      wordBreak: "break-word",
                    }}
                  >
                    Phí dịch vụ quản lý tòa nhà
                  </td>
                  <td
                    style={{
                      padding: "11px 14px",
                      borderBottom: "1px solid #f5f5f4",
                      textAlign: "right",
                      fontFamily: "monospace",
                      fontWeight: 600,
                      color: "#1c1917",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {Number(
                      invoice.managementFee ?? invoice.serviceFee ?? 0
                    ).toLocaleString()}{" "}
                    ₫
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      padding: "11px 14px",
                      borderBottom: "1px solid #f5f5f4",
                      color: "#292524",
                      wordBreak: "break-word",
                    }}
                  >
                    Phí trông giữ phương tiện (Ô tô & Xe máy)
                  </td>
                  <td
                    style={{
                      padding: "11px 14px",
                      borderBottom: "1px solid #f5f5f4",
                      textAlign: "right",
                      fontFamily: "monospace",
                      fontWeight: 600,
                      color: "#1c1917",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {Number(
                      invoice.vehicleFee ?? invoice.parkingFee ?? 0
                    ).toLocaleString()}{" "}
                    ₫
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      padding: "11px 14px",
                      borderBottom: "1px solid #f5f5f4",
                      color: "#292524",
                      wordBreak: "break-word",
                    }}
                  >
                    Phí đặt tiện ích (Sân thể thao, BBQ...)
                  </td>
                  <td
                    style={{
                      padding: "11px 14px",
                      borderBottom: "1px solid #f5f5f4",
                      textAlign: "right",
                      fontFamily: "monospace",
                      fontWeight: 600,
                      color: "#1c1917",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {Number(invoice.facilityFee ?? 0).toLocaleString()} ₫
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      padding: "11px 14px",
                      borderBottom: "1px solid #f5f5f4",
                      color: "#292524",
                      wordBreak: "break-word",
                      minWidth: 0,
                    }}
                  >
                    <div>Chi phí khác (Cấp lại thẻ, phát sinh...)</div>
                    {extraFeeItems && extraFeeItems.length > 0 && (
                      <div
                        style={{
                          marginTop: "6px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "4px",
                          width: "100%",
                          minWidth: 0,
                        }}
                      >
                        {extraFeeItems.map((item, idx) => {
                          const isLateFee = String(item.feeType || "").toUpperCase() === "LATE_FEE";
                          return (
                          <div
                            key={item.id || idx}
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              justifyContent: "space-between",
                              gap: "8px",
                              width: "100%",
                              minWidth: 0,
                              paddingLeft: "8px",
                              borderLeft: isLateFee ? "2px solid #fb7185" : "2px solid #fcd34d",
                              fontSize: "12px",
                              lineHeight: "1.4",
                              color: isLateFee ? "#be123c" : "#57534e",
                              boxSizing: "border-box",
                            }}
                          >
                            <span
                              style={{
                                whiteSpace: "normal",
                                wordBreak: "break-word",
                                overflowWrap: "anywhere",
                                minWidth: 0,
                                flex: 1,
                                fontWeight: isLateFee ? 600 : 400,
                              }}
                              title={item.note ? `${item.title} (${item.note})` : item.title}
                            >
                              • {item.title}
                              {item.note ? (
                                <span style={{ color: isLateFee ? "#e11d48" : "#a8a29e", fontWeight: 400 }}> ({item.note})</span>
                              ) : null}
                            </span>
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                flexShrink: 0,
                                whiteSpace: "nowrap",
                              }}
                            >
                              <span
                                style={{
                                  fontFamily: "monospace",
                                  fontSize: "12px",
                                  fontWeight: isLateFee ? 600 : 500,
                                  color: isLateFee ? "#be123c" : "#44403c",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {Number(item.amount).toLocaleString()} ₫
                              </span>
                              {!readOnly && !isPaid && !isLateFee && item.id && (
                                <button
                                  type="button"
                                  title="Hủy khoản phí phát sinh này"
                                  disabled={cancellingId === item.id}
                                  onClick={() => handleCancelExtraFee(item)}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    width: "16px",
                                    height: "16px",
                                    padding: 0,
                                    margin: 0,
                                    border: "none",
                                    borderRadius: "4px",
                                    background: "transparent",
                                    color: "#a8a29e",
                                    cursor: cancellingId === item.id ? "not-allowed" : "pointer",
                                    opacity: cancellingId === item.id ? 0.4 : 1,
                                    flexShrink: 0,
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.color = "#e11d48";
                                    e.currentTarget.style.background = "#fff1f2";
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.color = "#a8a29e";
                                    e.currentTarget.style.background = "transparent";
                                  }}
                                >
                                  <Trash2 size={11} />
                                </button>
                              )}
                            </div>
                          </div>
                          );
                        })}
                      </div>
                    )}
                  </td>
                  <td
                    style={{
                      padding: "11px 14px",
                      borderBottom: "1px solid #f5f5f4",
                      textAlign: "right",
                      verticalAlign: "top",
                      fontFamily: "monospace",
                      fontWeight: 600,
                      color: "#1c1917",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {Number(invoice.otherFee ?? 0).toLocaleString()} ₫
                  </td>
                </tr>
                {(() => {
                  const service = Number(invoice.serviceFee ?? invoice.managementFee ?? 0);
                  const parking = Number(invoice.parkingFee ?? invoice.vehicleFee ?? 0);
                  const facility = Number(invoice.facilityFee ?? 0);
                  const other = Number(invoice.otherFee ?? 0);
                  const calculatedTotal = service + parking + facility + other;
                  const total = calculatedTotal > 0 ? calculatedTotal : Number(invoice.totalAmount ?? 0);

                  return (
                    <tr
                      style={{
                        backgroundColor: "#fafaf9",
                        fontWeight: 700,
                        color: "#1c1917",
                        fontSize: "14px",
                      }}
                    >
                      <td style={{ padding: "12px 14px" }}>TỔNG CỘNG HÓA ĐƠN</td>
                      <td
                        style={{
                          padding: "12px 14px",
                          textAlign: "right",
                          fontFamily: "monospace",
                          fontSize: "15px",
                          fontWeight: 700,
                          color: "#1c1917",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {total.toLocaleString()} ₫
                      </td>
                    </tr>
                  );
                })()}
              </tbody>
            </table>
          </div>

          {/* Danh sách khoản phát sinh đã chuyển sang tháng sau (chỉ hiện khi hóa đơn hiện tại đã thanh toán) */}
          {isPaid && nextMonthPendingFees && nextMonthPendingFees.length > 0 && (
            <div
              style={{
                padding: "12px 14px",
                backgroundColor: "#f0f9ff",
                border: "1px solid #bae6fd",
                borderRadius: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                width: "100%",
                maxWidth: "100%",
                minWidth: 0,
                flexShrink: 0,
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#0369a1",
                  wordBreak: "break-word",
                }}
              >
                Phí phát sinh chờ cộng vào hóa đơn kỳ {nextMonthInfo?.label} ({nextMonthPendingFees.length} khoản):
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", width: "100%", minWidth: 0 }}>
                {nextMonthPendingFees.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: "8px",
                      paddingLeft: "8px",
                      borderLeft: "2px solid #38bdf8",
                      fontSize: "12px",
                      lineHeight: "1.4",
                      color: "#334155",
                      width: "100%",
                      minWidth: 0,
                      boxSizing: "border-box",
                    }}
                  >
                    <span
                      style={{
                        whiteSpace: "normal",
                        wordBreak: "break-word",
                        overflowWrap: "anywhere",
                        minWidth: 0,
                        flex: 1,
                      }}
                      title={item.note ? `${item.title} (${item.note})` : item.title}
                    >
                      • {item.title}
                      {item.note ? (
                        <span style={{ color: "#64748b" }}> ({item.note})</span>
                      ) : null}
                    </span>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#0369a1",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {Number(item.amount).toLocaleString()} ₫
                      </span>
                      {!readOnly && item.id && (
                        <button
                          type="button"
                          title="Hủy khoản phí phát sinh này"
                          disabled={cancellingId === item.id}
                          onClick={() => handleCancelExtraFee(item, true)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "16px",
                            height: "16px",
                            padding: 0,
                            margin: 0,
                            border: "none",
                            borderRadius: "4px",
                            background: "transparent",
                            color: "#94a3b8",
                            cursor: cancellingId === item.id ? "not-allowed" : "pointer",
                            opacity: cancellingId === item.id ? 0.4 : 1,
                            flexShrink: 0,
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.color = "#e11d48";
                            e.currentTarget.style.background = "#fff1f2";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.color = "#94a3b8";
                            e.currentTarget.style.background = "transparent";
                          }}
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Form thêm nhanh chi phí phát sinh trực tiếp vào hóa đơn (hoặc chuyển tháng sau nếu đã thanh toán) */}
          {!readOnly && showAddExtraForm && (
            <form
              onSubmit={handleAddExtraFee}
              style={{
                flex: "none",
                overflowX: "hidden",
                overflowY: "visible",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                padding: "14px",
                backgroundColor: "#fffbeb",
                border: "1px solid #fde68a",
                borderRadius: "12px",
                marginBottom: "8px",
                width: "100%",
                maxWidth: "100%",
                minWidth: 0,
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#78350f",
                  }}
                >
                  <PlusCircle size={14} color="#d97706" />
                  {isPaid
                    ? `Thêm Chi Phí Phát Sinh (Chuyển Sang Kỳ ${nextMonthInfo?.label || "Tháng Sau"})`
                    : "Thêm Chi Phí Phát Sinh Vào Hóa Đơn"}
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddExtraForm(false)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "22px",
                    height: "22px",
                    padding: 0,
                    border: "none",
                    borderRadius: "6px",
                    background: "transparent",
                    color: "#b45309",
                    cursor: "pointer",
                  }}
                >
                  <X size={14} />
                </button>
              </div>

              {isPaid && (
                <div
                  style={{
                    fontSize: "11px",
                    lineHeight: "1.45",
                    color: "#0369a1",
                    backgroundColor: "#f0f9ff",
                    border: "1px solid #bae6fd",
                    borderRadius: "8px",
                    padding: "7px 10px",
                  }}
                >
                  Hóa đơn kỳ này đã thanh toán. Khoản phí mới sẽ tự động chuyển sang{" "}
                  <strong>kỳ tháng {nextMonthInfo?.label}</strong> (tự cộng vào hóa đơn tháng sau).
                </div>
              )}

              {/* Chọn nhanh mẫu phổ biến */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
                }}
              >
                <span style={{ color: "#92400e", fontWeight: 500 }}>Mẫu nhanh:</span>
                {[
                  { label: "+50k Thẻ cư dân", title: "Cấp lại thẻ cư dân", type: "CARD_REISSUE", amount: 50000 },
                  { label: "+50k Thẻ xe", title: "Cấp lại thẻ gửi xe", type: "CARD_REISSUE", amount: 50000 },
                  { label: "+100k Phạt vi phạm", title: "Phạt vi phạm nội quy", type: "PENALTY", amount: 100000 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset.title, preset.type, preset.amount)}
                    style={{
                      padding: "3px 8px",
                      fontSize: "11px",
                      fontWeight: 500,
                      backgroundColor: "#ffffff",
                      border: "1px solid #fcd34d",
                      borderRadius: "6px",
                      color: "#44403c",
                      cursor: "pointer",
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="form-grid-2">
                <div className="form-field-group mb-0">
                  <label className="text-xs font-medium text-stone-700">
                    Tên khoản phí *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Cấp lại thẻ xe..."
                    className="form-control-input text-xs bg-white"
                    value={extraTitle}
                    onChange={(e) => setExtraTitle(e.target.value)}
                    disabled={savingExtra}
                  />
                </div>
                <div className="form-field-group mb-0">
                  <label className="text-xs font-medium text-stone-700">
                    Số tiền (₫) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1000"
                    step="1000"
                    placeholder="VD: 50000"
                    className="form-control-input text-xs bg-white"
                    value={extraAmount}
                    onChange={(e) => setExtraAmount(e.target.value)}
                    disabled={savingExtra}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field-group mb-0">
                  <label className="text-xs font-medium text-stone-700">
                    Loại chi phí
                  </label>
                  <select
                    className="form-control-input text-xs bg-white"
                    value={extraFeeType}
                    onChange={(e) => setExtraFeeType(e.target.value)}
                    disabled={savingExtra}
                  >
                    {FEE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field-group mb-0">
                  <label className="text-xs font-medium text-stone-700">
                    Ghi chú
                  </label>
                  <input
                    type="text"
                    placeholder="Ghi chú thêm (nếu có)"
                    className="form-control-input text-xs bg-white"
                    value={extraNote}
                    onChange={(e) => setExtraNote(e.target.value)}
                    disabled={savingExtra}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: "5px",
                  paddingTop: "4px",
                }}
              >
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: "6px 12px", fontSize: "12px" }}
                  onClick={() => setShowAddExtraForm(false)}
                  disabled={savingExtra}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn-brand-primary"
                  style={{ padding: "6px 14px", fontSize: "12px" }}
                  disabled={savingExtra}
                >
                  {savingExtra
                    ? "Đang lưu..."
                    : isPaid
                    ? `Chuyển sang kỳ ${nextMonthInfo?.label || "sau"}`
                    : "Lưu vào hóa đơn"}
                </button>
              </div>
            </form>
          )}
        </div>

        <div
          className="modal-footer"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: "5px",
            flexWrap: "wrap",
          }}
        >
          {!isPaid && onShowPaymentQR && (
            <button
              type="button"
              className="btn-secondary"
              style={{
                padding: "8px 13px",
                fontSize: "13px",
                whiteSpace: "nowrap",
              }}
              onClick={() => onShowPaymentQR(invoice.id)}
            >
              <QrCode size={14} />
              Quét VietQR
            </button>
          )}
          {!readOnly && (
            <button
              type="button"
              className="btn-secondary"
              style={{
                padding: "8px 13px",
                fontSize: "13px",
                whiteSpace: "nowrap",
                ...(showAddExtraForm
                  ? {
                      backgroundColor: "#fef3c7",
                      borderColor: "#f59e0b",
                      color: "#92400e",
                    }
                  : {
                      backgroundColor: "#fffbeb",
                      borderColor: "#fcd34d",
                      color: "#b45309",
                    }),
              }}
              onClick={() => setShowAddExtraForm((prev) => !prev)}
            >
              <PlusCircle size={14} />
              {showAddExtraForm
                ? "Ẩn thêm phí"
                : isPaid
                ? "Thêm phí tháng sau"
                : "Thêm phí"}
            </button>
          )}

          {!readOnly && !isPaid && onMarkAsPaid && (
            <button
              type="button"
              className="btn-brand-primary"
              style={{
                padding: "8px 14px",
                fontSize: "13px",
                whiteSpace: "nowrap",
                backgroundColor: "#059669",
                borderColor: "#059669",
                color: "#ffffff",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#047857";
                e.currentTarget.style.borderColor = "#047857";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#059669";
                e.currentTarget.style.borderColor = "#059669";
              }}
              onClick={() => {
                onClose();
                onMarkAsPaid(invoice);
              }}
            >
              <CheckCircle2 size={14} />
              Xác nhận đã nộp
            </button>
          )}
             <button
            type="button"
            className="btn-secondary"
            style={{
              padding: "8px 14px",
              fontSize: "13px",
              whiteSpace: "nowrap",
            }}
            onClick={() => onClose()}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
