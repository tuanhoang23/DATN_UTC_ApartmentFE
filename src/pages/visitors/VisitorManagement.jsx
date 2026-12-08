import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  QrCode,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  LogOut,
  LogIn,
  User,
  Phone,
  Home,
  ScanLine,
  UserCheck,
  XCircle
} from "lucide-react";
import visitorApi from "../../api/guestPassApi";
import VisitorQrPassModal from "../../components/visitors/VisitorQrPassModal";
import VisitorQrImage from "../../components/visitors/VisitorQrImage";
import ApartmentPagination from "../../components/common/Pagination";
import { toast } from "react-toastify";

export default function VisitorManagement() {
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewScope, setViewScope] = useState("TODAY"); // "TODAY" | "ALL"
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Kiosk Check-In state
  const [scanCodeInput, setScanCodeInput] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Modal QR
  const [selectedPassForQr, setSelectedPassForQr] = useState(null);

  const fetchVisitors = useCallback(async () => {
    setLoading(true);
    try {
      const res = viewScope === "TODAY" ? await visitorApi.getToday() : await visitorApi.getAll();
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : raw?.content || [];
      setVisitors(list);
    } catch (err) {
      console.error("Lỗi tải danh sách khách ra vào:", err);
      const errMsg = err?.response?.data?.message || err?.response?.data?.error;
      toast.error(errMsg ? `Không thể tải danh sách khách ra vào: ${errMsg}` : "Không thể tải danh sách khách ra vào!");
      setVisitors([]);
    } finally {
      setLoading(false);
    }
  }, [viewScope]);

  useEffect(() => {
    fetchVisitors();
  }, [fetchVisitors]);

  useEffect(() => {
    setCurrentPage(0);
  }, [viewScope, statusFilter, searchTerm]);

  const isWaitingStatus = (status) =>
    status === "REGISTERED" || status === "APPROVED" || status === "PENDING";

  const summary = useMemo(() => {
    const list = Array.isArray(visitors) ? visitors : [];
    const total = list.length;
    const checkedIn = list.filter((v) => v.status === "CHECKED_IN").length;
    const pending = list.filter((v) => isWaitingStatus(v.status)).length;
    const checkedOut = list.filter((v) => v.status === "CHECKED_OUT").length;
    return { total, checkedIn, pending, checkedOut };
  }, [visitors]);

  const handleLookupCode = async (codeToSearch) => {
    const code = (codeToSearch || scanCodeInput).trim();
    if (!code) {
      toast.warning("Vui lòng nhập hoặc quét mã vé vào cửa!");
      return;
    }

    setLookingUp(true);
    setLookupResult(null);
    try {
      const res = await visitorApi.getByAccessCode(code);
      const data = res?.data?.data || res?.data;
      if (data) {
        setLookupResult(data);
        toast.info(`Đã tìm thấy vé ${data.accessCode} (${data.visitorName || "Khách"})`);
      } else {
        toast.error("Không tìm thấy thông tin vé với mã này!");
      }
    } catch (err) {
      console.error("Lỗi tra cứu mã vé:", err);
      toast.error(err.response?.data?.message || `Không tìm thấy vé hợp lệ với mã "${code}"`);
    } finally {
      setLookingUp(false);
    }
  };

  const handleCheckIn = async (accessCode) => {
    setActionLoading(true);
    try {
      const res = await visitorApi.checkIn(accessCode);
      const updated = res?.data?.data || res?.data;
      toast.success(`Check-in thành công cho khách "${updated?.visitorName || accessCode}" vào tòa nhà!`);
      if (lookupResult && lookupResult.accessCode === accessCode) {
        setLookupResult(updated);
      }
      fetchVisitors();
    } catch (err) {
      console.error("Lỗi check-in:", err);
      toast.error(err.response?.data?.message || "Không thể thực hiện check-in!");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async (accessCode) => {
    setActionLoading(true);
    try {
      const res = await visitorApi.checkOut(accessCode);
      const updated = res?.data?.data || res?.data;
      toast.success(`Check-out thành công cho khách "${updated?.visitorName || accessCode}" rời tòa nhà!`);
      if (lookupResult && lookupResult.accessCode === accessCode) {
        setLookupResult(updated);
      }
      fetchVisitors();
    } catch (err) {
      console.error("Lỗi check-out:", err);
      toast.error(err.response?.data?.message || "Không thể thực hiện check-out!");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredVisitors = useMemo(() => {
    let list = Array.isArray(visitors) ? [...visitors] : [];

    if (statusFilter !== "ALL") {
      if (statusFilter === "REGISTERED") {
        list = list.filter((v) => isWaitingStatus(v.status));
      } else {
        list = list.filter((v) => v.status === statusFilter);
      }
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter(
        (v) =>
          (v.visitorName && v.visitorName.toLowerCase().includes(term)) ||
          (v.visitorPhone && v.visitorPhone.includes(term)) ||
          (v.accessCode && v.accessCode.toLowerCase().includes(term)) ||
          (v.apartmentCode && v.apartmentCode.toLowerCase().includes(term)) ||
          (v.registeredByName && v.registeredByName.toLowerCase().includes(term)) ||
          (v.note && v.note.toLowerCase().includes(term))
      );
    }

    return list;
  }, [visitors, statusFilter, searchTerm]);

  const paginatedVisitors = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredVisitors.slice(start, start + pageSize);
  }, [filteredVisitors, currentPage, pageSize]);

  const renderStatusBadge = (status) => {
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

  const formatDateTime = (dtStr) => {
    if (!dtStr) return "---";
    try {
      const d = new Date(dtStr);
      return (
        d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
        " " +
        d.toLocaleDateString("vi-VN")
      );
    } catch {
      return dtStr;
    }
  };

  const formatTimeOnly = (dtStr, fallback) => {
    if (!dtStr) return fallback;
    try {
      return new Date(dtStr).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return fallback;
    }
  };

  return (
    <div className="management-container">
      {/* ================= HERO BANNER CHUẨN ADMIN DASHBOARD ================= */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Kiểm Soát Khách Đến Thăm & Quét Mã QR</h1>
          <p className="dash-heading-subtitle">
            Kiosk xác thực thẻ khách điện tử, theo dõi lượt check-in / check-out và kiểm soát ra vào toàn tòa nhà theo thời gian thực.
          </p>
        </div>

        <div className="dash-actions-row">
          <div className="segmented-pill-tabs">
            <button
              type="button"
              className={`seg-tab-btn ${viewScope === "TODAY" ? "active" : ""}`}
              onClick={() => setViewScope("TODAY")}
            >
              Hôm nay
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${viewScope === "ALL" ? "active" : ""}`}
              onClick={() => setViewScope("ALL")}
            >
              Toàn bộ
            </button>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={fetchVisitors}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
        </div>
      </div>

      {/* ================= KIOSK QUÉT & TRA CỨU MÃ NHANH ================= */}
      <div className="kiosk-scanner-panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-200">
          <div className="flex items-center gap-2.5">
            <div className="kpi-icon-pill" style={{ width: 34, height: 34 }}>
              <ScanLine size={17} />
            </div>
            <div className="box-title-group">
              <h3>Quầy Check-in Nhanh / Quét Mã QR</h3>
              <p>Nhập mã vào cửa (Access Code) hoặc quét bằng máy đọc mã vạch tại sảnh</p>
            </div>
          </div>

          <span className="status-pill info">Kiosk An Ninh Cổng</span>
        </div>

        <div
          className="flex flex-row items-center gap-3"
          style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 12, width: "100%" }}
        >
          <div className="relative" style={{ flex: 1, minWidth: 0 }}>
            <QrCode size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Quét mã QR hoặc nhập Access Code (VD: VP-A1B2C3D4)..."
              value={scanCodeInput}
              onChange={(e) => setScanCodeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleLookupCode();
              }}
              aria-label="Nhập hoặc quét mã vé vào cửa"
              className="form-control-input font-mono"
              style={{ paddingLeft: 38, width: "100%" }}
            />
          </div>

          <button
            type="button"
            onClick={() => handleLookupCode()}
            disabled={lookingUp || !scanCodeInput.trim()}
            aria-busy={lookingUp}
            className="btn-brand-primary"
            style={{
              height: 40,
              paddingLeft: 20,
              paddingRight: 20,
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
          >
            {lookingUp ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14} />}
            Tra Cứu Vé
          </button>
        </div>

        {/* Kết quả tra cứu */}
        {lookupResult && (
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-300 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              {lookupResult.qrCodeBase64 && (
                <div className="p-1.5 bg-white rounded-xl border border-indigo-200 shrink-0 hidden sm:block">
                  <VisitorQrImage
                    src={lookupResult.qrCodeBase64}
                    accessCode={lookupResult.accessCode}
                    size={64}
                    rounded={6}
                  />
                </div>
              )}

              <div className="space-y-1.5 text-xs min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="apt-badge font-mono">{lookupResult.accessCode}</span>
                  {renderStatusBadge(lookupResult.status)}
                </div>

                <div className="font-bold text-sm text-stone-900">
                  {lookupResult.visitorName || "Khách thăm"}{" "}
                  <span className="font-mono font-normal text-xs text-stone-500 ml-1">
                    • {lookupResult.visitorPhone || "---"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-stone-600">
                  <span className="inline-flex items-center gap-1 font-medium text-stone-800">
                    <Home size={13} className="text-stone-500" />
                    Căn hộ: <strong>{lookupResult.apartmentCode}</strong> ({lookupResult.buildingName})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <User size={13} className="text-stone-400" />
                    Người mời: {lookupResult.registeredByName || "Cư dân"}
                  </span>
                  {lookupResult.note && (
                    <span className="text-stone-500 italic">Ghi chú: {lookupResult.note}</span>
                  )}
                </div>

                <div className="text-[11px] text-stone-500 tabular-nums">
                  Ngày hẹn:{" "}
                  {lookupResult.visitDate
                    ? new Date(lookupResult.visitDate).toLocaleDateString("vi-VN")
                    : "Hôm nay"}
                  {lookupResult.actualCheckIn && ` • Vào: ${formatDateTime(lookupResult.actualCheckIn)}`}
                  {lookupResult.actualCheckOut && ` • Ra: ${formatDateTime(lookupResult.actualCheckOut)}`}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSelectedPassForQr(lookupResult)}
              >
                <QrCode size={14} /> Xem Thẻ QR
              </button>

              {isWaitingStatus(lookupResult.status) && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleCheckIn(lookupResult.accessCode)}
                  className="btn-brand-primary"
                  style={{ backgroundColor: "#15803d", borderColor: "#15803d" }}
                >
                  <LogIn size={14} />
                  {actionLoading ? "Đang xử lý..." : "Xác Nhận Check-in"}
                </button>
              )}

              {lookupResult.status === "CHECKED_IN" && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleCheckOut(lookupResult.accessCode)}
                  className="btn-brand-primary"
                  style={{ backgroundColor: "#0369a1", borderColor: "#0369a1" }}
                >
                  <LogOut size={14} />
                  {actionLoading ? "Đang xử lý..." : "Xác Nhận Check-out"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ================= KPI CARDS CHUẨN .kpi-cards-grid ================= */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">
              Tổng Lượt {viewScope === "TODAY" ? "Hôm Nay" : "Hệ Thống"}
            </span>
            <div className="kpi-icon-pill">
              <UserCheck size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums">{summary.total}</div>
          <div className="kpi-card-meta">
            <span>Vé khách đã đăng ký</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đang Trong Tòa Nhà</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: summary.checkedIn > 0 ? "var(--ad-success-bg)" : undefined,
                borderColor: summary.checkedIn > 0 ? "var(--ad-success-border)" : undefined,
                color: summary.checkedIn > 0 ? "var(--ad-success)" : undefined,
              }}
            >
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number tabular-nums"
            style={{ color: summary.checkedIn > 0 ? "var(--ad-success)" : undefined }}
          >
            {summary.checkedIn}
          </div>
          <div className="kpi-card-meta">
            <span>Đã check-in tại cổng</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Lịch Hẹn Chờ Đến</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: summary.pending > 0 ? "var(--ad-info-bg)" : undefined,
                borderColor: summary.pending > 0 ? "var(--ad-info-border)" : undefined,
                color: summary.pending > 0 ? "var(--ad-info)" : undefined,
              }}
            >
              <Clock size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number tabular-nums"
            style={{ color: summary.pending > 0 ? "var(--ad-info)" : undefined }}
          >
            {summary.pending}
          </div>
          <div className="kpi-card-meta">
            <span>Sắp qua sảnh lễ tân</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đã Check-out</span>
            <div className="kpi-icon-pill">
              <LogOut size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums">{summary.checkedOut}</div>
          <div className="kpi-card-meta">
            <span>Hoàn tất lượt thăm</span>
          </div>
        </div>
      </div>

      {/* ================= BẢNG QUẢN LÝ DANH SÁCH KHÁCH ================= */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="segmented-pill-tabs">
            <button
              type="button"
              className={`seg-tab-btn ${statusFilter === "ALL" ? "active" : ""}`}
              onClick={() => setStatusFilter("ALL")}
            >
              Tất cả ({summary.total})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${statusFilter === "CHECKED_IN" ? "active" : ""}`}
              onClick={() => setStatusFilter("CHECKED_IN")}
            >
              Đang ở ({summary.checkedIn})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${statusFilter === "REGISTERED" ? "active" : ""}`}
              onClick={() => setStatusFilter("REGISTERED")}
            >
              Chờ đến ({summary.pending})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${statusFilter === "CHECKED_OUT" ? "active" : ""}`}
              onClick={() => setStatusFilter("CHECKED_OUT")}
            >
              Đã về ({summary.checkedOut})
            </button>
          </div>

          <div className="table-search-input" style={{ width: 270 }}>
            <Search size={14} className="text-stone-400 shrink-0" />
            <input
              type="text"
              placeholder="Tìm tên khách, SĐT, căn hộ, mã vé..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Tìm kiếm danh sách khách đến thăm"
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách khách ra vào...</span>
          </div>
        ) : paginatedVisitors.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <QrCode size={26} />
            </div>
            <div className="empty-state-title">Không tìm thấy lượt khách nào</div>
            <p className="empty-state-desc">
              {viewScope === "TODAY"
                ? "Chưa có lượt đăng ký khách nào trong ngày hôm nay hoặc không khớp bộ lọc."
                : "Không có dữ liệu khách đến thăm phù hợp với từ khóa tìm kiếm."}
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Mã Vé</th>
                  <th>Khách Đến Thăm</th>
                  <th>Căn Hộ</th>
                  <th>Cư Dân Bảo Lãnh</th>
                  <th>Lịch Hẹn Dự Kiến</th>
                  <th>Vào / Ra Thực Tế</th>
                  <th>Trạng Thái</th>
                  <th>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {paginatedVisitors.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="apt-badge font-mono">{item.accessCode}</span>
                    </td>
                    <td>
                      <span className="resident-name-title">{item.visitorName || "Khách thăm"}</span>
                      <span className="resident-sub-info inline-flex items-center gap-1">
                        <Phone size={10} /> {item.visitorPhone || "---"}
                      </span>
                      {item.note && (
                        <div className="text-[11px] text-stone-400 italic mt-0.5 line-clamp-1" title={item.note}>
                          {item.note}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="apt-badge">{item.apartmentCode || "---"}</span>
                      <span className="resident-sub-info block mt-0.5">{item.buildingName || "---"}</span>
                    </td>
                    <td>
                      <span className="font-medium text-stone-800">{item.registeredByName || "Cư dân"}</span>
                    </td>
                    <td>
                      <div className="font-medium text-stone-800 tabular-nums">
                        {item.visitDate ? new Date(item.visitDate).toLocaleDateString("vi-VN") : "---"}
                      </div>
                      <div className="resident-sub-info tabular-nums">
                        {formatTimeOnly(item.expectedCheckIn, "08:30")} –{" "}
                        {formatTimeOnly(item.expectedCheckOut, "18:00")}
                      </div>
                    </td>
                    <td>
                      {item.actualCheckIn && (
                        <div className="text-xs text-emerald-700 font-medium tabular-nums">
                          Vào: {formatDateTime(item.actualCheckIn)}
                        </div>
                      )}
                      {item.actualCheckOut && (
                        <div className="text-xs text-stone-500 tabular-nums">
                          Ra: {formatDateTime(item.actualCheckOut)}
                        </div>
                      )}
                      {!item.actualCheckIn && !item.actualCheckOut && (
                        <span className="resident-sub-info italic">Chưa check-in</span>
                      )}
                    </td>
                    <td>{renderStatusBadge(item.status)}</td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "5px 10px", fontSize: 12 }}
                          onClick={() => setSelectedPassForQr(item)}
                        >
                          <QrCode size={13} /> Thẻ
                        </button>

                        {isWaitingStatus(item.status) && (
                          <button
                            type="button"
                            className="btn-brand-primary"
                            style={{
                              padding: "5px 10px",
                              fontSize: 12,
                              backgroundColor: "#15803d",
                              borderColor: "#15803d",
                            }}
                            onClick={() => handleCheckIn(item.accessCode)}
                          >
                            <LogIn size={12} /> Check-in
                          </button>
                        )}

                        {item.status === "CHECKED_IN" && (
                          <button
                            type="button"
                            className="btn-brand-primary"
                            style={{
                              padding: "5px 10px",
                              fontSize: 12,
                              backgroundColor: "#0369a1",
                              borderColor: "#0369a1",
                            }}
                            onClick={() => handleCheckOut(item.accessCode)}
                          >
                            <LogOut size={12} /> Check-out
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredVisitors.length > 0 && (
          <ApartmentPagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredVisitors.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(0);
            }}
          />
        )}
      </div>

      {/* Modal QR Pass */}
      <VisitorQrPassModal
        pass={selectedPassForQr}
        isOpen={Boolean(selectedPassForQr)}
        onClose={() => setSelectedPassForQr(null)}
      />
    </div>
  );
}
