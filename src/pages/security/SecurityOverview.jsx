import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  ShieldCheck,
  QrCode,
  Car,
  AlertTriangle,
  CheckCircle2,
  ScanLine,
  Search,
  LogIn,
  LogOut,
  RefreshCw,
  ArrowRight,
  Users,
  Home,
  User,
  Clock,
  Wrench,
  Eye
} from "lucide-react";
import guestPassApi from "../../api/guestPassApi";
import VisitorQrImage from "../../components/visitors/VisitorQrImage";
import MaintenanceDetailModal from "../../components/maintenance/MaintenanceDetailModal";
import vehicleApi from "../../api/vehicleApi";
import maintenanceApi from "../../api/maintenanceApi";
import { toast } from "react-toastify";

const PRIORITY_ORDER = {
  URGENT: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

const isWaitingVisitorStatus = (status) =>
  status === "REGISTERED" || status === "APPROVED" || status === "PENDING";

const formatDateTimeShort = (val) => {
  if (!val) return "--";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "--";
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const extractList = (res) => {
  const raw = res?.data;
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.content)) return raw.content;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.content)) return raw.data.content;
  return [];
};

export default function SecurityOverview({ setActiveMenu, guardName = "Bảo vệ trực ca" }) {
  const [now, setNow] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [todayVisitors, setTodayVisitors] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [incidents, setIncidents] = useState([]);

  // Quick QR Gate Scanner state
  const [scanCode, setScanCode] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [visRes, vehRes, maintRes] = await Promise.allSettled([
        guestPassApi.getToday(),
        vehicleApi.getAll({ size: 500 }),
        maintenanceApi.getAll(),
      ]);

      if (visRes.status === "fulfilled") setTodayVisitors(extractList(visRes.value));
      if (vehRes.status === "fulfilled") setVehicles(extractList(vehRes.value));
      if (maintRes.status === "fulfilled") setIncidents(extractList(maintRes.value));
    } catch (err) {
      console.error("Lỗi tải dữ liệu tổng quan an ninh:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const currentShiftLabel = useMemo(() => {
    const hour = now.getHours();
    if (hour >= 6 && hour < 14) return "Ca Sáng (06:00 – 14:00)";
    if (hour >= 14 && hour < 22) return "Ca Chiều (14:00 – 22:00)";
    return "Ca Đêm (22:00 – 06:00)";
  }, [now]);

  const stats = useMemo(() => {
    const checkedInCount = todayVisitors.filter((v) => v.status === "CHECKED_IN").length;
    const pendingVisitors = todayVisitors.filter((v) => isWaitingVisitorStatus(v.status)).length;
    const checkedOutCount = todayVisitors.filter((v) => v.status === "CHECKED_OUT").length;

    const activeVehicles = vehicles.filter((v) => v.status === "ACTIVE").length;
    const lockedVehicles = vehicles.filter((v) => v.status === "INACTIVE").length;

    const openIncidents = incidents
      .filter((i) => i.status === "PENDING" || i.status === "APPROVED" || i.status === "IN_PROGRESS")
      .sort((a, b) => {
        const pa = PRIORITY_ORDER[a.priority] ?? 99;
        const pb = PRIORITY_ORDER[b.priority] ?? 99;
        if (pa !== pb) return pa - pb;
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
    const urgentIncidents = openIncidents.filter(
      (i) => i.priority === "URGENT" || i.priority === "HIGH"
    ).length;

    return {
      totalVisitorsToday: todayVisitors.length,
      checkedInCount,
      pendingVisitors,
      checkedOutCount,
      totalVehicles: vehicles.length,
      activeVehicles,
      lockedVehicles,
      openIncidentsCount: openIncidents.length,
      urgentIncidents,
      openIncidentsList: openIncidents,
    };
  }, [todayVisitors, vehicles, incidents]);

  const handleQuickLookup = async () => {
    const code = scanCode.trim();
    if (!code) {
      toast.warning("Vui lòng nhập hoặc quét mã vé vào cửa (VD: VP-XXXXXXXX)");
      return;
    }
    setLookingUp(true);
    setLookupResult(null);
    try {
      const res = await guestPassApi.getByAccessCode(code);
      const data = res?.data?.data || res?.data;
      if (data) {
        setLookupResult(data);
        toast.info(`Đã nhận diện vé ${data.accessCode} - ${data.visitorName || "Khách"}`);
      } else {
        toast.error("Không tìm thấy thông tin vé!");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || `Mã vé "${code}" không hợp lệ hoặc không tồn tại`);
    } finally {
      setLookingUp(false);
    }
  };

  const handleQuickCheckIn = async (accessCode) => {
    setActionLoading(true);
    try {
      const res = await guestPassApi.checkIn(accessCode);
      const updated = res?.data?.data || res?.data;
      toast.success(`Check-in thành công cho "${updated?.visitorName || accessCode}"!`);
      setLookupResult(updated);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể thực hiện Check-in!");
    } finally {
      setActionLoading(false);
    }
  };

  const handleQuickCheckOut = async (accessCode) => {
    setActionLoading(true);
    try {
      const res = await guestPassApi.checkOut(accessCode);
      const updated = res?.data?.data || res?.data;
      toast.success(`Check-out thành công cho "${updated?.visitorName || accessCode}"!`);
      setLookupResult(updated);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể thực hiện Check-out!");
    } finally {
      setActionLoading(false);
    }
  };

  const activeOrUpcomingVisitors = useMemo(() => {
    return todayVisitors
      .filter((v) => v.status === "CHECKED_IN" || isWaitingVisitorStatus(v.status))
      .slice(0, 6);
  }, [todayVisitors]);

  const getCategoryName = (cat) => {
    switch (cat) {
      case "WATER":
        return "Cấp thoát nước";
      case "ELECTRICITY":
        return "Hệ thống điện";
      case "ELEVATOR":
        return "Thang máy";
      case "INTERNET":
        return "Mạng / Viễn thông";
      case "AIR_CONDITIONER":
        return "Điều hòa";
      case "DOOR_LOCK":
        return "Khóa cửa";
      case "OTHER":
        return "An ninh / Khu vực chung";
      default:
        return cat || "Khác";
    }
  };

  const getPriorityBadge = (pr) => {
    switch (pr) {
      case "URGENT":
        return <span className="status-pill danger">Khẩn cấp</span>;
      case "HIGH":
        return <span className="status-pill warning">Ưu tiên cao</span>;
      case "MEDIUM":
        return <span className="status-pill info">Bình thường</span>;
      case "LOW":
        return <span className="status-pill">Thấp</span>;
      default:
        return <span className="status-pill">{pr || "Bình thường"}</span>;
    }
  };

  const getStatusBadge = (st) => {
    switch (st) {
      case "PENDING":
        return (
          <span className="status-pill warning">
            <Clock size={11} /> Chờ tiếp nhận
          </span>
        );
      case "APPROVED":
        return <span className="status-pill info">Đã tiếp nhận</span>;
      case "IN_PROGRESS":
        return (
          <span className="status-pill info">
            <Wrench size={11} /> Đang xử lý
          </span>
        );
      case "COMPLETED":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={11} /> Đã hoàn thành
          </span>
        );
      case "REJECTED":
      case "CANCELLED":
        return <span className="status-pill danger">Đã hủy / Từ chối</span>;
      default:
        return <span className="status-pill">{st || "--"}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* Executive Monochrome Shift Banner */}
      <div className="executive-shift-banner">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-stone-200 text-xs font-semibold border border-white/15">
            <ShieldCheck size={14} className="text-emerald-400" />
            Trung Tâm An Ninh • {currentShiftLabel}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Xin chào, {guardName}
          </h1>
          <p className="text-xs text-stone-300 max-w-2xl leading-relaxed">
            Giám sát khách ra vào bằng mã QR, kiểm tra biển số xe qua barie hầm và tiếp nhận sự cố tuần tra theo thời gian thực.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-2.5 text-right">
            <div className="font-mono text-lg font-bold text-white leading-tight tabular-nums">
              {now.toLocaleTimeString("vi-VN")}
            </div>
            <div className="text-[11px] text-stone-300 tabular-nums mt-0.5">
              {now.toLocaleDateString("vi-VN", {
                weekday: "long",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={fetchDashboardData}
            disabled={loading}
            aria-label="Làm mới dữ liệu ca trực"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors"
            title="Làm mới dữ liệu"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* 4 KPI Cards chuẩn .kpi-cards-grid */}
      <div className="kpi-cards-grid">
        <button
          type="button"
          className="kpi-card text-left cursor-pointer"
          onClick={() => setActiveMenu("Kiểm soát Khách (QR)")}
        >
          <div className="kpi-card-head">
            <span className="kpi-card-title">Khách Trong Tòa Nhà</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: "var(--ad-success-bg)",
                borderColor: "var(--ad-success-border)",
                color: "var(--ad-success)",
              }}
            >
              <Users size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums" style={{ color: "var(--ad-success)" }}>
            {stats.checkedInCount} Khách
          </div>
          <div className="kpi-card-meta">
            <span>
              {stats.pendingVisitors} chờ đến • {stats.totalVisitorsToday} lượt hôm nay
            </span>
          </div>
        </button>

        <button
          type="button"
          className="kpi-card text-left cursor-pointer"
          onClick={() => setActiveMenu("Kiểm soát Khách (QR)")}
        >
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đã Check-out Hôm Nay</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: "var(--ad-info-bg)",
                borderColor: "var(--ad-info-border)",
                color: "var(--ad-info)",
              }}
            >
              <QrCode size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums">{stats.checkedOutCount} Lượt</div>
          <div className="kpi-card-meta">
            <span>Hoàn tất rời tòa nhà trong ca</span>
          </div>
        </button>

        <button
          type="button"
          className="kpi-card text-left cursor-pointer"
          onClick={() => setActiveMenu("Tra cứu Xe & Bãi đỗ")}
        >
          <div className="kpi-card-head">
            <span className="kpi-card-title">Thẻ Xe Hợp Lệ</span>
            <div className="kpi-icon-pill">
              <Car size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums">
            {stats.activeVehicles}
            <span className="text-xs text-stone-400 font-normal ml-1.5">/ {stats.totalVehicles}</span>
          </div>
          <div className="kpi-card-meta">
            <span>
              {stats.lockedVehicles > 0
                ? `${stats.lockedVehicles} thẻ đang bị khóa`
                : "Toàn bộ thẻ hoạt động bình thường"}
            </span>
          </div>
        </button>

        <button
          type="button"
          className="kpi-card text-left cursor-pointer"
          onClick={() => setActiveMenu("Báo cáo Sự cố & Tuần tra")}
        >
          <div className="kpi-card-head">
            <span className="kpi-card-title">Sự Cố Đang Mở</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: stats.openIncidentsCount > 0 ? "var(--ad-warning-bg)" : undefined,
                borderColor: stats.openIncidentsCount > 0 ? "var(--ad-warning-border)" : undefined,
                color: stats.openIncidentsCount > 0 ? "var(--ad-warning)" : undefined,
              }}
            >
              <AlertTriangle size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number tabular-nums"
            style={{ color: stats.openIncidentsCount > 0 ? "var(--ad-warning)" : undefined }}
          >
            {stats.openIncidentsCount} Vụ
          </div>
          <div className="kpi-card-meta">
            <span>
              {stats.urgentIncidents > 0
                ? `${stats.urgentIncidents} sự cố ưu tiên cao / khẩn`
                : "Không có cảnh báo khẩn cấp"}
            </span>
          </div>
        </button>
      </div>

      {/* KIOSK CHECK-IN NHANH TẠI CỔNG */}
      <div className="kiosk-scanner-panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-200">
          <div className="flex items-center gap-2.5">
            <div className="kpi-icon-pill" style={{ width: 34, height: 34 }}>
              <ScanLine size={17} />
            </div>
            <div className="box-title-group">
              <h3>Cổng Kiểm Soát Nhanh (Quick Gate Check-in)</h3>
              <p>Quét mã QR hoặc nhập Access Code để xác thực khách vào / rời tòa nhà</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveMenu("Kiểm soát Khách (QR)")}
            className="text-xs font-semibold text-stone-900 hover:underline inline-flex items-center gap-1"
          >
            Mở Kiosk đầy đủ <ArrowRight size={13} />
          </button>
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
              value={scanCode}
              onChange={(e) => setScanCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleQuickLookup();
              }}
              aria-label="Nhập hoặc quét mã vé khách"
              className="form-control-input font-mono"
              style={{ paddingLeft: 38, width: "100%" }}
            />
          </div>

          <button
            type="button"
            onClick={handleQuickLookup}
            disabled={lookingUp || !scanCode.trim()}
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
            Kiểm Tra Mã Vé
          </button>
        </div>

        {lookupResult && (
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-300 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              {lookupResult.qrCodeBase64 && (
                <div className="p-1.5 bg-white rounded-xl border border-indigo-200 shrink-0 hidden sm:block">
                  <VisitorQrImage
                    src={lookupResult.qrCodeBase64}
                    accessCode={lookupResult.accessCode}
                    size={62}
                    rounded={6}
                  />
                </div>
              )}

              <div className="space-y-1 text-xs min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="apt-badge font-mono">{lookupResult.accessCode}</span>
                  <span className="font-bold text-stone-900 text-sm">
                    {lookupResult.visitorName || "Khách"} • {lookupResult.visitorPhone || "---"}
                  </span>
                </div>
                <div className="text-stone-600 flex flex-wrap gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <Home size={12} className="text-stone-400" />
                    Căn hộ: <strong>{lookupResult.apartmentCode}</strong> ({lookupResult.buildingName})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <User size={12} className="text-stone-400" />
                    Người mời: {lookupResult.registeredByName || "Cư dân"}
                  </span>
                  {lookupResult.note && <span className="italic">Ghi chú: {lookupResult.note}</span>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isWaitingVisitorStatus(lookupResult.status) && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleQuickCheckIn(lookupResult.accessCode)}
                  className="btn-brand-primary"
                  style={{ backgroundColor: "#15803d", borderColor: "#15803d" }}
                >
                  <LogIn size={14} /> Cho Vào (Check-in)
                </button>
              )}
              {lookupResult.status === "CHECKED_IN" && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleQuickCheckOut(lookupResult.accessCode)}
                  className="btn-brand-primary"
                  style={{ backgroundColor: "#0369a1", borderColor: "#0369a1" }}
                >
                  <LogOut size={14} /> Rời Đi (Check-out)
                </button>
              )}
              {lookupResult.status === "CHECKED_OUT" && (
                <span className="status-pill">Đã hoàn tất lượt thăm</span>
              )}
              {lookupResult.status === "CANCELLED" && (
                <span className="status-pill danger">Vé đã bị hủy</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bảng 1: Sự Cố & Cảnh Báo Đang Mở */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="box-title-group">
            <h3>
              Sự Cố & Cảnh Báo Đang Mở
              {stats.openIncidentsCount > 0 && (
                <span className="status-pill warning ml-2" style={{ verticalAlign: "middle" }}>
                  {stats.openIncidentsCount} vụ
                </span>
              )}
            </h3>
            <p>Tình trạng hạ tầng, an ninh ưu tiên cần theo dõi khi tuần tra trong ca trực</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveMenu("Báo cáo Sự cố & Tuần tra")}
            className="btn-secondary"
            style={{ fontSize: 12.5, padding: "7px 12px" }}
          >
            Báo cáo / Xem tất cả <ArrowRight size={13} />
          </button>
        </div>

        {loading && stats.openIncidentsList.length === 0 ? (
          <div className="loading-spinner-box" style={{ padding: "32px 16px" }}>
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách sự cố đang mở...</span>
          </div>
        ) : stats.openIncidentsList.length === 0 ? (
          <div className="empty-state-box" style={{ padding: "32px 16px" }}>
            <div
              className="empty-icon-shield"
              style={{
                color: "var(--ad-success)",
                backgroundColor: "var(--ad-success-bg)",
                borderColor: "var(--ad-success-border)",
              }}
            >
              <CheckCircle2 size={22} />
            </div>
            <div className="empty-state-title">Tòa nhà vận hành ổn định</div>
            <p className="empty-state-desc">
              Không có sự cố kỹ thuật hoặc cảnh báo an ninh nào đang mở.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Sự Cố / Cảnh Báo</th>
                  <th>Danh Mục</th>
                  <th>Vị Trí / Căn Hộ</th>
                  <th>Mức Độ</th>
                  <th>Trạng Thái</th>
                  <th>Thời Gian Ghi Nhận</th>
                  <th style={{ textAlign: "right" }}>Chi Tiết</th>
                </tr>
              </thead>
              <tbody>
                {stats.openIncidentsList.slice(0, 8).map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedIncident(item)}
                    style={{ cursor: "pointer" }}
                    title="Bấm để xem chi tiết sự cố"
                  >
                    <td style={{ maxWidth: 280 }}>
                      <div className="resident-name-title truncate" title={item.title}>
                        {item.title || "Sự cố chưa đặt tiêu đề"}
                      </div>
                      {item.description && (
                        <span
                          className="resident-sub-info block truncate"
                          title={item.description}
                        >
                          {item.description}
                        </span>
                      )}
                    </td>
                    <td className="text-stone-700 whitespace-nowrap">
                      {getCategoryName(item.category)}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="apt-badge">
                        {item.apartmentCode || `Căn hộ #${item.apartmentId}`}
                      </span>
                      {item.buildingName && (
                        <span className="resident-sub-info block mt-0.5">
                          {item.buildingName}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">{getPriorityBadge(item.priority)}</td>
                    <td className="whitespace-nowrap">{getStatusBadge(item.status)}</td>
                    <td className="text-stone-600 tabular-nums whitespace-nowrap">
                      {formatDateTimeShort(item.createdAt)}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="table-action-btn"
                        title="Xem chi tiết sự cố"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIncident(item);
                        }}
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bảng 2: Khách Hôm Nay (Đang Ở & Chờ Đến) */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="box-title-group">
            <h3>
              Khách Hôm Nay (Đang Ở & Chờ Đến)
              {activeOrUpcomingVisitors.length > 0 && (
                <span className="status-pill info ml-2" style={{ verticalAlign: "middle" }}>
                  {activeOrUpcomingVisitors.length} lượt
                </span>
              )}
            </h3>
            <p>Danh sách khách cần theo dõi check-in / check-out trong ca trực</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveMenu("Kiểm soát Khách (QR)")}
            className="btn-secondary"
            style={{ fontSize: 12.5, padding: "7px 12px" }}
          >
            Xem tất cả <ArrowRight size={13} />
          </button>
        </div>

        {activeOrUpcomingVisitors.length === 0 ? (
          <div className="empty-state-box" style={{ padding: "32px 16px" }}>
            <div className="empty-icon-shield">
              <QrCode size={22} />
            </div>
            <div className="empty-state-title">Chưa có khách hẹn hôm nay</div>
            <p className="empty-state-desc">
              Hiện chưa có khách đang chờ hoặc đang ở trong tòa nhà.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Mã Vé</th>
                  <th>Họ Tên Khách</th>
                  <th>Số Điện Thoại</th>
                  <th>Căn Hộ</th>
                  <th>Trạng Thái</th>
                  <th style={{ textAlign: "right" }}>Thao Tác Nhanh</th>
                </tr>
              </thead>
              <tbody>
                {activeOrUpcomingVisitors.map((v) => (
                  <tr key={v.id}>
                    <td className="whitespace-nowrap">
                      <span className="apt-badge font-mono">{v.accessCode || "---"}</span>
                    </td>
                    <td>
                      <span className="resident-name-title">{v.visitorName || "Khách thăm"}</span>
                    </td>
                    <td className="font-mono tabular-nums text-stone-700 whitespace-nowrap">
                      {v.visitorPhone || "---"}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="apt-badge">{v.apartmentCode || "---"}</span>
                      {v.buildingName && (
                        <span className="resident-sub-info block mt-0.5">{v.buildingName}</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {v.status === "CHECKED_IN" ? (
                        <span className="status-pill success">Đang ở tòa nhà</span>
                      ) : (
                        <span className="status-pill warning">Chờ đến</span>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {v.status === "CHECKED_IN" ? (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleQuickCheckOut(v.accessCode)}
                          className="btn-secondary"
                          style={{
                            padding: "5px 10px",
                            fontSize: 12,
                            color: "#0369a1",
                            borderColor: "#bae6fd",
                            backgroundColor: "#f0f9ff",
                          }}
                        >
                          <LogOut size={12} /> Check-out
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleQuickCheckIn(v.accessCode)}
                          className="btn-secondary"
                          style={{
                            padding: "5px 10px",
                            fontSize: 12,
                            color: "#15803d",
                            borderColor: "#bbf7d0",
                            backgroundColor: "#f0fdf4",
                          }}
                        >
                          <LogIn size={12} /> Check-in
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <MaintenanceDetailModal
        request={selectedIncident}
        onClose={() => setSelectedIncident(null)}
        getCategoryName={getCategoryName}
        getStatusBadge={getStatusBadge}
        getPriorityBadge={getPriorityBadge}
        readOnly={true}
      />
    </div>
  );
}
