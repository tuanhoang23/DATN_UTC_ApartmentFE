import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Layers,
  AlertTriangle,
  Loader2,
  RotateCcw,
} from "lucide-react";
import invoiceApi from "../../api/invoiceApi";
import { toast } from "react-toastify";

function getCurrentMonthString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function getDefaultDueDateForMonth(monthStr) {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return "";
  return `${monthStr}-16`;
}

function formatMonthLabel(monthStr) {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return "--/--";
  const [y, m] = monthStr.split("-");
  return `Tháng ${m}/${y}`;
}

export default function BatchInvoiceModal({
  show,
  onClose,
  buildings = [],
  apartments = [],
  onCompleted,
}) {
  const [month, setMonth] = useState(getCurrentMonthString());
  const [buildingId, setBuildingId] = useState("all");
  const [dueDate, setDueDate] = useState(getDefaultDueDateForMonth(getCurrentMonthString()));
  const [serviceFeeRate, setServiceFeeRate] = useState("10000");
  const [skipVacant, setSkipVacant] = useState(true);
  const [overrideExisting, setOverrideExisting] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [resultFilter, setResultFilter] = useState("ALL");

  useEffect(() => {
    if (show) {
      const currentMonth = getCurrentMonthString();
      setMonth(currentMonth);
      setDueDate(getDefaultDueDateForMonth(currentMonth));
      setBuildingId("all");
      setServiceFeeRate("10000");
      setSkipVacant(true);
      setOverrideExisting(false);
      setSubmitting(false);
      setResult(null);
      setResultFilter("ALL");
    }
  }, [show]);

  useEffect(() => {
    if (!show) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [show, submitting, onClose]);

  const buildingOptions = useMemo(() => {
    if (!Array.isArray(buildings)) return [];
    const seen = new Set();
    return buildings.filter((b) => {
      if (!b || b.id == null) return false;
      const key = String(b.id);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [buildings]);

  const selectedBuildingName = useMemo(() => {
    if (buildingId === "all") return "Toàn bộ tòa nhà";
    const found = buildingOptions.find((b) => String(b.id) === String(buildingId));
    return found?.name || found?.buildingName || "Tòa nhà đã chọn";
  }, [buildingId, buildingOptions]);

  const estimatedScopeCount = useMemo(() => {
    if (!Array.isArray(apartments) || apartments.length === 0) return null;
    let list = apartments;
    if (buildingId !== "all") {
      const bldName = selectedBuildingName.trim().toLowerCase();
      list = list.filter((a) => {
        if (a.buildingId != null && String(a.buildingId) === String(buildingId)) return true;
        return bldName && String(a.buildingName || "").trim().toLowerCase() === bldName;
      });
    }
    if (skipVacant) {
      list = list.filter(
        (a) => a.status !== "AVAILABLE" && a.status !== "MAINTENANCE"
      );
    }
    return list.length;
  }, [apartments, buildingId, selectedBuildingName, skipVacant]);

  const filteredDetails = useMemo(() => {
    const items = Array.isArray(result?.details) ? result.details : [];
    if (resultFilter === "ALL") return items;
    if (resultFilter === "SUCCESS") {
      return items.filter((i) => i.status === "CREATED" || i.status === "UPDATED");
    }
    return items.filter((i) => i.status === resultFilter);
  }, [result, resultFilter]);

  if (!show) return null;

  const handleMonthChange = (val) => {
    setMonth(val);
    if (val) {
      setDueDate(getDefaultDueDateForMonth(val));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!month) {
      toast.warning("Vui lòng chọn tháng lập hóa đơn!");
      return;
    }

    const parsedRate = Number(serviceFeeRate);
    if (serviceFeeRate !== "" && (Number.isNaN(parsedRate) || parsedRate < 0)) {
      toast.warning("Đơn giá phí dịch vụ không hợp lệ!");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        billingMonth: `${month}-01`,
        buildingId: buildingId !== "all" ? Number(buildingId) : null,
        dueDate: dueDate || null,
        serviceFeeRate: serviceFeeRate !== "" ? parsedRate : null,
        skipVacant,
        overrideExisting,
      };

      const res = await invoiceApi.generateBatch(payload);
      const data = res?.data?.data || res?.data;
      setResult(data);
      setResultFilter("ALL");

      const created = Number(data?.successCount || 0);
      const skipped = Number(data?.skippedCount || 0);
      const failed = Number(data?.failedCount || 0);

      if (created > 0) {
        toast.success(
          `Đã lập thành công ${created} hóa đơn${skipped > 0 ? `, bỏ qua ${skipped} căn` : ""}${
            failed > 0 ? `, lỗi ${failed} căn` : ""
          }.`
        );
        if (onCompleted) onCompleted(data);
      } else if (failed > 0) {
        toast.warning(
          `Không có hóa đơn mới nào được tạo (Bỏ qua ${skipped}, Lỗi ${failed}).`
        );
      } else {
        toast.info(
          `Tất cả căn hộ trong phạm vi đều đã có hóa đơn hoặc được bỏ qua (${skipped} căn).`
        );
      }
    } catch (err) {
      console.error("Lỗi lập hóa đơn hàng loạt:", err);
      const msg =
        err.response?.data?.message ||
        (typeof err.response?.data === "string" ? err.response.data : null) ||
        "Không thể lập hóa đơn hàng loạt. Vui lòng thử lại!";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const renderItemStatusBadge = (status) => {
    switch (status) {
      case "CREATED":
        return <span className="status-pill success">Tạo mới</span>;
      case "UPDATED":
        return <span className="status-pill info">Cập nhật</span>;
      case "SKIPPED":
        return <span className="status-pill">Bỏ qua</span>;
      case "FAILED":
        return <span className="status-pill danger">Lỗi</span>;
      default:
        return <span className="status-pill">{status || "--"}</span>;
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className={`modal-dialog batch-modal-dialog${result ? " is-result" : ""}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="batch-invoice-modal-title"
      >
        {/* Header */}
        <div className="batch-modal-header">
          <div className="batch-modal-head-left">
            <div className="batch-modal-icon" aria-hidden="true">
              <Layers size={19} />
            </div>
            <div className="min-w-0">
              <h2 id="batch-invoice-modal-title" className="batch-modal-title">
                {result ? "Kết Quả Lập Hóa Đơn Hàng Loạt" : "Lập Hóa Đơn Tháng Hàng Loạt"}
              </h2>
              <p className="batch-modal-subtitle">
                {result
                  ? `${formatMonthLabel(month)} · ${selectedBuildingName} · Tổng duyệt ${
                      result.totalApartments ?? 0
                    } căn hộ`
                  : "Chọn kỳ thu và phạm vi tòa nhà để hệ thống tự động lập phiếu thu đồng loạt."}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="batch-modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng hộp thoại"
          >
            <X size={18} />
          </button>
        </div>

        {!result ? (
          <form onSubmit={handleSubmit}>
            <div className="batch-modal-body">
              {/* Live Summary Strip */}
              <div className="batch-scope-strip">
                <div className="batch-scope-cell">
                  <div className="batch-scope-label">Kỳ thu phí</div>
                  <div className="batch-scope-value">{formatMonthLabel(month)}</div>
                </div>
                <div className="batch-scope-cell">
                  <div className="batch-scope-label">Phạm vi áp dụng</div>
                  <div className="batch-scope-value" title={selectedBuildingName}>
                    {selectedBuildingName}
                  </div>
                </div>
                <div className="batch-scope-cell">
                  <div className="batch-scope-label">Số căn dự kiến</div>
                  <div className="batch-scope-value">
                    {estimatedScopeCount !== null ? `${estimatedScopeCount} căn hộ` : "Tất cả"}
                  </div>
                </div>
              </div>

              {/* Section 01: Thông số kỳ lập */}
              <div>
                <div className="batch-section-label">Thông số kỳ hóa đơn</div>
                <div className="batch-fields-grid">
                  <div className="form-field-group">
                    <label htmlFor="batch-inv-month">
                      Tháng lập hóa đơn <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="batch-inv-month"
                      type="month"
                      className="form-control-input"
                      value={month}
                      onChange={(e) => handleMonthChange(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="batch-inv-building">Tòa nhà</label>
                    <select
                      id="batch-inv-building"
                      className="form-control-input"
                      value={buildingId}
                      onChange={(e) => setBuildingId(e.target.value)}
                    >
                      <option value="all">Tất cả các tòa nhà</option>
                      {buildingOptions.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name || b.buildingName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="batch-inv-due">Hạn thanh toán</label>
                    <input
                      id="batch-inv-due"
                      type="date"
                      className="form-control-input"
                      style={{ cursor: "pointer" }}
                      value={dueDate}
                      onKeyDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {
                          // Fallback for browsers without showPicker
                        }
                      }}
                      onChange={(e) => setDueDate(e.target.value)}
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="batch-inv-rate">Đơn giá phí quản lý</label>
                    <div className="batch-input-suffix-wrap">
                      <input
                        id="batch-inv-rate"
                        type="number"
                        min="0"
                        step="500"
                        className="form-control-input"
                        value={serviceFeeRate}
                        onChange={(e) => setServiceFeeRate(e.target.value)}
                        placeholder="10000"
                      />
                      <span className="batch-input-suffix">đ/m²</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 02: Tùy chọn xử lý */}
              <div>
                <div className="batch-section-label">Tùy chọn xử lý</div>
                <div className="batch-toggle-list">
                  <div
                    role="switch"
                    tabIndex={0}
                    aria-checked={skipVacant}
                    className={`batch-toggle-card${skipVacant ? " is-on" : ""}`}
                    onClick={() => setSkipVacant((prev) => !prev)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSkipVacant((prev) => !prev);
                      }
                    }}
                  >
                    <div className="batch-toggle-text">
                      <div className="batch-toggle-title">Bỏ qua căn hộ trống & đang bảo trì</div>
                      <div className="batch-toggle-desc">
                        Chỉ phát hành phiếu thu cho căn đã có chủ sở hữu hoặc đang có cư dân ở.
                      </div>
                    </div>
                    <span className={`batch-switch${skipVacant ? " checked" : ""}`} aria-hidden="true" />
                  </div>

                  <div
                    role="switch"
                    tabIndex={0}
                    aria-checked={overrideExisting}
                    className={`batch-toggle-card${overrideExisting ? " is-warning-on" : ""}`}
                    onClick={() => setOverrideExisting((prev) => !prev)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setOverrideExisting((prev) => !prev);
                      }
                    }}
                  >
                    <div className="batch-toggle-text">
                      <div className="batch-toggle-title">
                        Tính lại & ghi đè hóa đơn đã tồn tại trong kỳ
                      </div>
                      <div className="batch-toggle-desc">
                        Tắt mặc định để tự động bỏ qua những căn đã có hóa đơn tháng này.
                      </div>
                    </div>
                    <span
                      className={`batch-switch${overrideExisting ? " checked is-amber" : ""}`}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              {overrideExisting && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    Chế độ ghi đè đang bật: các hóa đơn đã lập của{" "}
                    <strong>{formatMonthLabel(month)}</strong> trong phạm vi sẽ được tính lại theo
                    dữ liệu phí mới nhất.
                  </span>
                </div>
              )}

              {/* Tự động tổng hợp các khoản phí */}
              <div className="batch-fee-tags">
                <span className="font-medium">Tự động tổng hợp:</span>
                <span className="batch-fee-chip">Phí quản lý</span>
                <span className="batch-fee-chip">Phí gửi xe</span>
                <span className="batch-fee-chip">Phí tiện ích</span>
                <span className="batch-fee-chip">Phí phát sinh</span>
              </div>
            </div>

            <div className="batch-modal-footer">
              <span className="batch-footer-hint">
                Tự động gửi thông báo hóa đơn mới tới cư dân
              </span>
              <div className="batch-footer-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onClose}
                  disabled={submitting}
                  style={{ height: 40, paddingLeft: 16, paddingRight: 16 }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn-brand-primary"
                  disabled={submitting}
                  style={{ height: 40, paddingLeft: 18, paddingRight: 18 }}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Đang lập hóa đơn...
                    </>
                  ) : (
                    <>
                      <Layers size={14} /> Lập Hóa Đơn Hàng Loạt
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <>
            <div className="batch-modal-body">
              {/* 4 KPI tóm tắt kết quả */}
              <div className="batch-result-kpis">
                <div className="batch-kpi-box is-subtle">
                  <div className="batch-kpi-label">Tổng số căn</div>
                  <div className="batch-kpi-num">{result.totalApartments ?? 0}</div>
                </div>
                <div className="batch-kpi-box is-success">
                  <div className="batch-kpi-label">Thành công</div>
                  <div className="batch-kpi-num">{result.successCount ?? 0}</div>
                </div>
                <div className="batch-kpi-box">
                  <div className="batch-kpi-label">Bỏ qua</div>
                  <div className="batch-kpi-num">{result.skippedCount ?? 0}</div>
                </div>
                <div className="batch-kpi-box is-danger">
                  <div className="batch-kpi-label">Lỗi</div>
                  <div className="batch-kpi-num">{result.failedCount ?? 0}</div>
                </div>
              </div>

              {/* Bộ lọc kết quả */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="segmented-pill-tabs">
                  {[
                    { id: "ALL", label: `Tất cả (${result.details?.length || 0})` },
                    { id: "SUCCESS", label: `Thành công (${result.successCount || 0})` },
                    { id: "SKIPPED", label: `Bỏ qua (${result.skippedCount || 0})` },
                    { id: "FAILED", label: `Lỗi (${result.failedCount || 0})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`seg-tab-btn ${resultFilter === tab.id ? "active" : ""}`}
                      onClick={() => setResultFilter(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bảng chi tiết từng căn hộ */}
              <div
                className="data-table-responsive border border-stone-200 rounded-xl"
                style={{ maxHeight: 330, overflowY: "auto" }}
              >
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Căn Hộ</th>
                      <th>Mã Hóa Đơn</th>
                      <th style={{ textAlign: "right" }}>Tổng Tiền</th>
                      <th>Kết Quả</th>
                      <th>Ghi Chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDetails.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-xs text-stone-500 py-6">
                          Không có bản ghi nào trong nhóm này.
                        </td>
                      </tr>
                    ) : (
                      filteredDetails.map((item, idx) => (
                        <tr key={`${item.apartmentId || idx}-${idx}`}>
                          <td>
                            <span className="apt-badge">{item.apartmentCode || "--"}</span>
                          </td>
                          <td className="font-mono text-xs text-stone-700">
                            {item.invoiceCode || "--"}
                          </td>
                          <td
                            style={{ textAlign: "right" }}
                            className="font-semibold text-stone-900 tabular-nums"
                          >
                            {item.totalAmount != null
                              ? `${Number(item.totalAmount).toLocaleString("vi-VN")} ₫`
                              : "--"}
                          </td>
                          <td>{renderItemStatusBadge(item.status)}</td>
                          <td className="text-xs text-stone-600">{item.message || "--"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="batch-modal-footer">
              <span className="batch-footer-hint">
                Danh sách hóa đơn bên ngoài đã được tự động làm mới
              </span>
              <div className="batch-footer-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setResult(null)}
                  style={{ height: 40, paddingLeft: 16, paddingRight: 16 }}
                >
                  <RotateCcw size={14} /> Lập Kỳ Khác
                </button>
                <button
                  type="button"
                  className="btn-brand-primary"
                  onClick={onClose}
                  style={{ height: 40, paddingLeft: 20, paddingRight: 20 }}
                >
                  Hoàn Tất
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
