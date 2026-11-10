import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  LayoutDashboard,
  Home,
  Users,
  CreditCard,
  AlertTriangle,
  Wrench,
  Settings,
  ShieldCheck,
  Cpu,
  Bell,
  Search,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Clock,
  AlertCircle,
  Download,
  LogOut,
  Eye,
  Car,
  Video,
  Activity,
  FileText,
  Send,
  X,
  Sparkles,
  Flame,
  Menu,
  UserCog
} from "lucide-react";
import "../../assets/css/AdminDashboard.css";
import { doLogout } from "../../utils/auth";
import { toast } from "react-toastify";
import ApartmentList from "../apartments/ApartmentList";
import ResidentList from "../residents/ResidentList";
import UserList from "../admin/UserList";
import BuildingManagement from "../apartments/BuildingManagement";
import InvoiceList from "../finance/InvoiceList";
import MaintenanceRequestList from "../services/MaintenanceRequestList";
import FacilityBookingList from "../services/FacilityBookingList";
import VehicleManagement from "../vehicles/VehicleManagement";

// --- Dữ liệu thống kê tổng quan chung cư thông minh ---
const initialStats = [
  {
    title: "Tổng Căn Hộ",
    value: "342",
    meta: "298 Đang ở • 32 Trống • 12 Bảo trì",
    trend: "+1.2%",
    isUp: true,
    icon: Home,
    targetMenu: "Danh sách Căn hộ",
  },
  {
    title: "Cư Dân & Nhân Khẩu",
    value: "1,128",
    meta: "842 Thường trú • 286 Tạm trú",
    trend: "+3.4%",
    isUp: true,
    icon: Users,
    targetMenu: "Hồ sơ Cư dân",
  },
  {
    title: "Doanh Thu Phí Tháng",
    value: "846.5 Tr ₫",
    meta: "Đạt 91.2% chỉ tiêu • Còn 74.5 Tr ₫",
    trend: "+12.5%",
    isUp: true,
    icon: CreditCard,
    targetMenu: "Hóa đơn & Thu phí",
  },
  {
    title: "Sự Cố & Yêu Cầu",
    value: "28",
    meta: "4 Chờ duyệt • 8 Đang làm • 16 Đã xong",
    trend: "96.4% đúng hạn",
    isUp: true,
    icon: AlertTriangle,
    targetMenu: "Yêu cầu kỹ thuật",
  },
];

const iotDevicesList = [
  { name: "Thang máy khách (8 Cabin)", status: "Hoạt động tốt", online: true, icon: Activity },
  { name: "Hệ thống PCCC & Báo khói", status: "128/128 Cảm biến an toàn", online: true, icon: Flame },
  { name: "Cổng Barrier hầm B1-B2", status: "4 Làn kiểm soát tự động", online: true, icon: Car },
  { name: "Camera an ninh CCTV", status: "64/64 Mắt online 100%", online: true, icon: Video },
];

const revenueMonthly = [
  { month: "T1", revenue: 640, requests: 18 },
  { month: "T2", revenue: 610, requests: 14 },
  { month: "T3", revenue: 695, requests: 22 },
  { month: "T4", revenue: 730, requests: 19 },
  { month: "T5", revenue: 710, requests: 16 },
  { month: "T6", revenue: 780, requests: 25 },
  { month: "T7", revenue: 805, requests: 28 },
  { month: "T8", revenue: 790, requests: 21 },
  { month: "T9", revenue: 835, requests: 26 },
  { month: "T10", revenue: 846, requests: 28, isCurrent: true },
  { month: "T11", revenue: 810, requests: 20 },
  { month: "T12", revenue: 850, requests: 24 },
];

const initialActivities = [
  {
    id: "TX-9021",
    apt: "A-1204",
    block: "Tháp A",
    floor: "Tầng 12",
    resident: "Nguyễn Văn An",
    phone: "0903.123.456",
    type: "Phí dịch vụ",
    desc: "Phí quản lý & giữ xe máy tháng 10",
    amount: "2,450,000 ₫",
    date: "10 phút trước",
    status: "Đã thanh toán",
    statusType: "success",
  },
  {
    id: "REQ-4012",
    apt: "B-0802",
    block: "Tháp B",
    floor: "Tầng 8",
    resident: "Trần Thị Mai",
    phone: "0912.888.999",
    type: "Báo cáo sự cố",
    desc: "Rò rỉ ống nước khu vực ban công",
    amount: "Ưu tiên cao",
    date: "35 phút trước",
    status: "Đang xử lý",
    statusType: "warning",
  },
  {
    id: "TX-9020",
    apt: "A-0305",
    block: "Tháp A",
    floor: "Tầng 3",
    resident: "Lê Hoàng Long",
    phone: "0988.777.666",
    type: "Thẻ & Tiện ích",
    desc: "Cấp mới 02 thẻ từ thang máy và ô tô",
    amount: "400,000 ₫",
    date: "1 giờ trước",
    status: "Đã hoàn thành",
    statusType: "info",
  },
  {
    id: "TX-9018",
    apt: "B-1901",
    block: "Tháp B",
    floor: "Tầng 19",
    resident: "Phạm Đức Minh",
    phone: "0934.555.123",
    type: "Phí dịch vụ",
    desc: "Tiền điện & nước sinh hoạt kỳ T10",
    amount: "3,120,000 ₫",
    date: "3 giờ trước",
    status: "Chờ thanh toán",
    statusType: "warning",
  },
  {
    id: "TX-8994",
    apt: "A-0708",
    block: "Tháp A",
    floor: "Tầng 7",
    resident: "Vũ Hoài Thu",
    phone: "0977.444.333",
    type: "Phí dịch vụ",
    desc: "Phí quản lý chung cư Quý 3 còn nợ",
    amount: "5,800,000 ₫",
    date: "Hôm qua",
    status: "Quá hạn",
    statusType: "danger",
  },
  {
    id: "REQ-4009",
    apt: "B-1403",
    block: "Tháp B",
    floor: "Tầng 14",
    resident: "Đỗ Quốc Huy",
    phone: "0908.222.111",
    type: "Thẻ & Tiện ích",
    desc: "Đăng ký tiệc BBQ sân thượng tối CN",
    amount: "Đã đặt cọc",
    date: "Hôm qua",
    status: "Đã duyệt",
    statusType: "success",
  },
];

const mockNotifications = [
  {
    id: 1,
    title: "Căn B-0802 báo rò rỉ nước",
    desc: "Cư dân Trần Thị Mai vừa gửi phản ánh cần kỹ thuật kiểm tra gấp.",
    time: "35 phút trước",
    icon: AlertCircle,
  },
  {
    id: 2,
    title: "Thanh toán phí thành công",
    desc: "Căn A-1204 đã đóng phí quản lý 2,450,000 ₫ qua VNPay.",
    time: "45 phút trước",
    icon: CheckCircle2,
  },
  {
    id: 3,
    title: "Lịch bảo trì Thang máy Tháp A",
    desc: "Đơn vị Schindler sẽ kiểm tra định kỳ lúc 09:00 sáng mai.",
    time: "2 giờ trước",
    icon: Wrench,
  },
];

function AdminDashboard({ initialView = "Tổng quan" }) {
  const navigate = useNavigate();

  // State quản lý giao diện
  const [collapsed, setCollapsed] = useState(false);
  const [activeMenu, setActiveMenu] = useState(initialView);
  const [selectedBuilding, setSelectedBuilding] = useState("all");
  const [chartMode, setChartMode] = useState("revenue"); // 'revenue' | 'requests'

  // Đồng bộ prop initialView khi URL thay đổi
  useEffect(() => {
    if (initialView) {
      setActiveMenu(initialView);
    }
  }, [initialView]);

  // State tìm kiếm & lọc bảng Overview
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  // State popovers & modals
  const [showNotifications, setShowNotifications] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);

  // Form State tạo thông báo
  const [noticeForm, setNoticeForm] = useState({
    title: "",
    target: "all",
    content: "",
  });

  const handleLogout = async () => {
    await doLogout();
    toast.success("Đã đăng xuất thành công!");
    navigate("/login", { replace: true });
  };

  const handleSendNotice = (e) => {
    e.preventDefault();
    toast.success(`Đã gửi thông báo "${noticeForm.title}" đến toàn thể cư dân thành công!`);
    setShowNoticeModal(false);
    setNoticeForm({ title: "", target: "all", content: "" });
  };

  // Lọc danh sách hoạt động ở tab Tổng quan
  const filteredActivities = initialActivities.filter((item) => {
    const matchSearch =
      item.apt.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.resident.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.desc.toLowerCase().includes(searchTerm.toLowerCase());

    const matchType = filterType === "all" || item.type === filterType;
    const matchStatus =
      filterStatus === "all" ||
      (filterStatus === "paid" && (item.status === "Đã thanh toán" || item.status === "Đã hoàn thành" || item.status === "Đã duyệt")) ||
      (filterStatus === "pending" && (item.status === "Đang xử lý" || item.status === "Chờ thanh toán")) ||
      (filterStatus === "overdue" && item.status === "Quá hạn");

    return matchSearch && matchType && matchStatus;
  });

  // Menu định tuyến danh mục bên Sidebar
  const navigationSections = [
    {
      category: "TỔNG QUAN",
      items: [
        { label: "Tổng quan", icon: LayoutDashboard, badge: null },
        { label: "Báo cáo thống kê", icon: FileText, badge: null },
        { label: "Quản lý Tài khoản", icon: UserCog, badge: "Mới" },
      ],
    },
    {
      category: "CĂN HỘ & CƯ DÂN",
      items: [
        { label: "Tòa nhà & Tầng", icon: Building2, badge: null },
        { label: "Danh sách Căn hộ", icon: Home, badge: "Backend" },
        { label: "Hồ sơ Cư dân", icon: Users, badge: "Backend" },
        { label: "Thẻ ra vào & Xe", icon: Car, badge: null },
      ],
    },
    {
      category: "TÀI CHÍNH & DỊCH VỤ",
      items: [
        { label: "Hóa đơn & Thu phí", icon: CreditCard, badge: "5 Nợ" },
        { label: "Yêu cầu kỹ thuật", icon: Wrench, badge: "4 Mới" },
        { label: "Tiện ích & Đặt chỗ", icon: Sparkles, badge: null },
      ],
    },
    {
      category: "SMART BUILDING & IOT",
      items: [
        { label: "Giám sát thiết bị IoT", icon: Cpu, badge: "Live" },
        { label: "Camera an ninh", icon: Video, badge: null },
        { label: "Cài đặt hệ thống", icon: Settings, badge: null },
      ],
    },
  ];

  return (
    <div className="admin-shell">
      {/* ================= SIDEBAR ================= */}
      <aside className={`admin-sidebar ${collapsed ? "collapsed" : ""}`}>
        {/* Brand Header */}
        <div className="sidebar-brand-box">
          <div className="brand-wrapper">
            <div className="brand-icon-shield">
              <Building2 size={20} />
            </div>
            {!collapsed && (
              <div className="brand-texts">
                <span className="brand-main-title">Smart Apartment</span>
                <span className="brand-sub-badge">
                  <ShieldCheck size={12} /> Ban Quản Lý
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Nav Items */}
        <nav className="sidebar-menu-scroll">
          {navigationSections.map((sec) => (
            <div className="menu-category" key={sec.category}>
              <span className="category-caption">{sec.category}</span>
              {sec.items.map((item) => {
                const ItemIcon = item.icon;
                const isActive = activeMenu === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    className={`nav-action-btn ${isActive ? "active" : ""}`}
                    onClick={() => setActiveMenu(item.label)}
                    title={collapsed ? item.label : undefined}
                  >
                    <span className="nav-btn-icon">
                      <ItemIcon size={18} />
                    </span>
                    <span className="nav-btn-label">{item.label}</span>
                    {item.badge && <span className="nav-btn-badge">{item.badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="sidebar-footer-box">
          <div className="admin-user-card">
            <div className="user-avatar-circle">AD</div>
            {!collapsed && (
              <div className="user-text-details">
                <span className="user-display-name">Administrator</span>
                <span className="user-role-tag">admin@smartapartment.vn</span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ================= MAIN STAGE ================= */}
      <div className={`admin-main-stage ${collapsed ? "expanded" : ""}`}>
        {/* Top Header */}
        <header className="admin-top-header">
          <div className="header-left-cluster">
            <button
              type="button"
              className="header-icon-action"
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            >
              <Menu size={18} />
            </button>

            {/* Bộ chọn tòa nhà */}
            <div className="building-selector">
              <Building2 size={15} />
              <select
                value={selectedBuilding}
                onChange={(e) => setSelectedBuilding(e.target.value)}
              >
                <option value="all">Toàn bộ Tòa Nhà (Tháp A & B)</option>
                <option value="tower-a">Tòa Tháp A - The Lotus</option>
                <option value="tower-b">Tòa Tháp B - The Jasmine</option>
              </select>
            </div>
          </div>

          <div className="header-right-cluster">
            {/* Thanh tìm kiếm toàn cục */}
            <div className="search-input-pill">
              <Search size={15} className="text-stone-400" />
              <input
                type="text"
                placeholder="Tìm phòng, cư dân, hóa đơn..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <kbd className="search-kbd-key">Ctrl K</kbd>
            </div>

            {/* Nút Chuông Thông Báo */}
            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="header-icon-action"
                onClick={() => setShowNotifications(!showNotifications)}
                title="Thông báo hệ thống"
              >
                <Bell size={17} />
                <span className="notif-badge-dot" />
              </button>

              {showNotifications && (
                <div className="notification-popover">
                  <div className="notif-header">
                    <span>Thông báo mới ({mockNotifications.length})</span>
                    <button
                      type="button"
                      className="text-xs text-stone-600 hover:underline"
                      onClick={() => setShowNotifications(false)}
                    >
                      Đóng
                    </button>
                  </div>
                  {mockNotifications.map((n) => {
                    const NIcon = n.icon;
                    return (
                      <div className="notif-item" key={n.id}>
                        <div className="notif-icon-wrap">
                          <NIcon size={15} />
                        </div>
                        <div className="notif-item-body">
                          <div className="notif-item-title">{n.title}</div>
                          <div className="text-stone-500 text-xs mt-0.5">{n.desc}</div>
                          <div className="notif-item-time">{n.time}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Nút Đăng xuất */}
            <button
              type="button"
              className="header-icon-action"
              onClick={handleLogout}
              title="Đăng xuất tài khoản"
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>

        {/* Dashboard Content Container */}
        <main className="admin-content-pad">
          {/* HIỂN THỊ THEO MENU ĐƯỢC CHỌN */}
          {activeMenu === "Tòa nhà & Tầng" ? (
            <BuildingManagement />
          ) : activeMenu === "Danh sách Căn hộ" ? (
            <ApartmentList />
          ) : activeMenu === "Hồ sơ Cư dân" ? (
            <ResidentList />
          ) : activeMenu === "Quản lý Tài khoản" ? (
            <UserList />
          ) : activeMenu === "Hóa đơn & Thu phí" ? (
            <InvoiceList />
          ) : activeMenu === "Yêu cầu kỹ thuật" ? (
            <MaintenanceRequestList />
          ) : activeMenu === "Tiện ích & Đặt chỗ" ? (
            <FacilityBookingList />
          ) : activeMenu === "Thẻ ra vào & Xe" ? (
            <VehicleManagement />
          ) : (
            /* ================= MÀN HÌNH TỔNG QUAN (DASHBOARD) ================= */
            <>
              {/* Banner chào mừng & Hành động nhanh */}
              <div className="dash-hero-banner">
                <div>
                  <h1 className="dash-heading-title">Trung Tâm Điều Hành Chung Cư</h1>
                  <p className="dash-heading-subtitle">
                    Hôm nay là {new Date().toLocaleDateString("vi-VN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })} • Vận hành ổn định.
                  </p>
                </div>
                <div className="dash-actions-row">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => window.print()}
                  >
                    <Download size={14} /> Xuất Báo Cáo
                  </button>
                  <button
                    type="button"
                    className="btn-brand-primary"
                    onClick={() => setShowNoticeModal(true)}
                  >
                    <Send size={14} /> Phát Thông Báo
                  </button>
                </div>
              </div>

              {/* Dải trạng thái IoT Smart Building */}
              <div className="iot-ribbon-card">
                <div className="iot-ribbon-title">
                  <Cpu size={17} />
                  <span>Hệ Thống Thiết Bị Tự Động (IoT Smart Building)</span>
                  <div className="iot-live-pulse">
                    <span className="live-beacon" />
                    <span>Trực Tuyến</span>
                  </div>
                </div>
                <div className="iot-devices-track">
                  {iotDevicesList.map((dev, idx) => {
                    const DevIcon = dev.icon;
                    return (
                      <div className="iot-device-badge" key={idx}>
                        <DevIcon size={14} />
                        <span>{dev.name}</span>
                        <span className="status-online">• {dev.status}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4 Thẻ KPI Chỉ Số Nổi Bật (Có thể click để nhảy đến màn hình tương ứng) */}
              <div className="kpi-cards-grid">
                {initialStats.map((st, i) => {
                  const StIcon = st.icon;
                  return (
                    <div
                      className="kpi-card"
                      key={i}
                      style={{ cursor: st.targetMenu ? "pointer" : "default" }}
                      onClick={() => {
                        if (st.targetMenu) setActiveMenu(st.targetMenu);
                      }}
                      title={st.targetMenu ? `Nhấp để xem ${st.targetMenu}` : undefined}
                    >
                      <div className="kpi-card-head">
                        <span className="kpi-card-title">{st.title}</span>
                        <div className="kpi-icon-pill">
                          <StIcon size={18} />
                        </div>
                      </div>
                      <div className="kpi-card-number">{st.value}</div>
                      <div className="kpi-card-meta">
                        <span className={`kpi-trend-pill ${st.isUp ? "up" : "down"}`}>
                          {st.isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                          {st.trend}
                        </span>
                        <span>{st.meta}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Analytics Layout (Biểu đồ doanh thu & Phân bổ căn hộ) */}
              <div className="charts-analytics-layout">
                {/* Biểu đồ tương tác */}
                <div className="surface-box">
                  <div className="surface-box-header">
                    <div className="box-title-group">
                      <h3>Thống Kê Vận Hành 12 Tháng</h3>
                      <p>Số liệu thu phí quản lý và số lượng phản ánh kỹ thuật theo chu kỳ</p>
                    </div>
                    <div className="segmented-pill-tabs">
                      <button
                        type="button"
                        className={`seg-tab-btn ${chartMode === "revenue" ? "active" : ""}`}
                        onClick={() => setChartMode("revenue")}
                      >
                        Doanh Thu Phí
                      </button>
                      <button
                        type="button"
                        className={`seg-tab-btn ${chartMode === "requests" ? "active" : ""}`}
                        onClick={() => setChartMode("requests")}
                      >
                        Sự Cố Kỹ Thuật
                      </button>
                    </div>
                  </div>

                  {/* Biểu đồ cột Bar Chart */}
                  <div className="bar-chart-stage">
                    <div className="y-axis-labels">
                      {chartMode === "revenue" ? (
                        <>
                          <span>900 Tr</span>
                          <span>675 Tr</span>
                          <span>450 Tr</span>
                          <span>225 Tr</span>
                          <span>0 Tr</span>
                        </>
                      ) : (
                        <>
                          <span>35 Ca</span>
                          <span>25 Ca</span>
                          <span>15 Ca</span>
                          <span>5 Ca</span>
                          <span>0 Ca</span>
                        </>
                      )}
                    </div>

                    <div className="chart-bars-viewport">
                      <div className="chart-grid-line" style={{ top: "0%" }} />
                      <div className="chart-grid-line" style={{ top: "25%" }} />
                      <div className="chart-grid-line" style={{ top: "50%" }} />
                      <div className="chart-grid-line" style={{ top: "75%" }} />

                      {revenueMonthly.map((m, idx) => {
                        const val = chartMode === "revenue" ? m.revenue : m.requests;
                        const maxVal = chartMode === "revenue" ? 900 : 35;
                        const heightPercent = Math.min(100, Math.round((val / maxVal) * 100));

                        return (
                          <div
                            className={`bar-column-item ${m.isCurrent ? "highlight" : ""}`}
                            key={idx}
                          >
                            <div
                              className="bar-fill-body"
                              style={{ height: `${heightPercent}%` }}
                            />
                            <div className="bar-tooltip">
                              {chartMode === "revenue" ? `${m.revenue} Triệu ₫` : `${m.requests} Sự cố`}
                              {m.isCurrent ? " (Hiện tại)" : ""}
                            </div>
                            <span className="bar-x-label">{m.month}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Phân bổ tỷ lệ căn hộ */}
                <div className="surface-box">
                  <div className="surface-box-header">
                    <div className="box-title-group">
                      <h3>Cơ Cấu Căn Hộ</h3>
                      <p>Tỷ lệ lấp đầy cư dân theo phân khúc</p>
                    </div>
                  </div>

                  <div className="occupancy-card-body">
                    <div className="occupancy-hero-stat">
                      <div>
                        <div className="occupancy-hero-number">87.1%</div>
                        <div className="occupancy-hero-sub">Tỷ lệ lấp đầy toàn chung cư</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div className="text-stone-900 font-bold text-sm">298 / 342 Căn</div>
                        <div className="text-stone-500 text-xs">32 căn sẵn sàng cho thuê</div>
                      </div>
                    </div>

                    <div className="breakdown-row">
                      <div className="breakdown-label-row">
                        <span>Căn 1 Phòng Ngủ (55m²)</span>
                        <span className="breakdown-count">103 / 110 (94%)</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: "94%" }} />
                      </div>
                    </div>

                    <div className="breakdown-row">
                      <div className="breakdown-label-row">
                        <span>Căn 2 Phòng Ngủ (75m²)</span>
                        <span className="breakdown-count">141 / 160 (88%)</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: "88%" }} />
                      </div>
                    </div>

                    <div className="breakdown-row">
                      <div className="breakdown-label-row">
                        <span>Căn 3 Phòng Ngủ (110m²)</span>
                        <span className="breakdown-count">46 / 56 (82%)</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: "82%" }} />
                      </div>
                    </div>

                    <div className="breakdown-row">
                      <div className="breakdown-label-row">
                        <span>Penthouse & Duplex (220m²)</span>
                        <span className="breakdown-count">12 / 16 (75%)</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: "75%" }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bảng hoạt động & Hóa đơn gần đây */}
              <section className="table-section-card">
                <div className="table-toolbar-head">
                  <div className="box-title-group">
                    <h3>Nhật Ký Giao Dịch & Sự Cố Gần Đây</h3>
                    <p>Theo dõi tức thời tình trạng đóng phí dịch vụ và các phản ánh từ căn hộ</p>
                  </div>

                  <div className="table-filter-group">
                    <div className="table-search-input">
                      <Search size={14} className="text-stone-400" />
                      <input
                        type="text"
                        placeholder="Lọc số phòng, tên..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>

                    <select
                      className="filter-select"
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                    >
                      <option value="all">Tất cả danh mục</option>
                      <option value="Phí dịch vụ">Phí dịch vụ</option>
                      <option value="Báo cáo sự cố">Báo cáo sự cố</option>
                      <option value="Thẻ & Tiện ích">Thẻ & Tiện ích</option>
                    </select>

                    <select
                      className="filter-select"
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="all">Tất cả trạng thái</option>
                      <option value="paid">Đã thanh toán / Xong</option>
                      <option value="pending">Đang xử lý / Chờ thu</option>
                      <option value="overdue">Quá hạn thanh toán</option>
                    </select>
                  </div>
                </div>

                <div className="data-table-responsive">
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Mã Căn Hộ</th>
                        <th>Cư Dân Đại Diện</th>
                        <th>Nội Dung Yêu Cầu / Thu Phí</th>
                        <th>Số Tiền / Mức Độ</th>
                        <th>Thời Gian</th>
                        <th>Trạng Thái</th>
                        <th style={{ textAlign: "right" }}>Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredActivities.length > 0 ? (
                        filteredActivities.map((act) => (
                          <tr key={act.id}>
                            <td>
                              <div className="apartment-cell">
                                <span className="apt-badge">{act.apt}</span>
                                <span className="text-xs text-stone-400">{act.floor}</span>
                              </div>
                            </td>
                            <td>
                              <span className="resident-name-title">{act.resident}</span>
                              <span className="resident-sub-info">{act.phone}</span>
                            </td>
                            <td>
                              <span className="font-medium text-stone-900">
                                {act.desc}
                              </span>
                              <span className="block text-xs text-stone-400">{act.type}</span>
                            </td>
                            <td>
                              <span className="amount-value">{act.amount}</span>
                            </td>
                            <td>
                              <span className="text-xs text-stone-400">{act.date}</span>
                            </td>
                            <td>
                              <span className={`status-pill ${act.statusType}`}>
                                {act.statusType === "success" && <CheckCircle2 size={12} />}
                                {act.statusType === "warning" && <Clock size={12} />}
                                {act.statusType === "danger" && <AlertCircle size={12} />}
                                {act.statusType === "info" && <CheckCircle2 size={12} />}
                                {act.status}
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <button
                                type="button"
                                className="table-action-btn"
                                title="Xem chi tiết"
                                onClick={() => toast.info(`Xem chi tiết hồ sơ căn hộ ${act.apt}`)}
                              >
                                <Eye size={15} />
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ textAlign: "center", padding: "32px" }}>
                            <span className="text-stone-400 text-sm">
                              Không tìm thấy dữ liệu giao dịch phù hợp với từ khóa "{searchTerm}".
                            </span>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* ================= MODAL PHÁT THÔNG BÁO ================= */}
      {showNoticeModal && (
        <div className="modal-overlay" onClick={() => setShowNoticeModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Gửi Thông Báo Khẩn Cho Cư Dân</h3>
              <button
                type="button"
                className="table-action-btn"
                onClick={() => setShowNoticeModal(false)}
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleSendNotice}>
              <div className="modal-body">
                <div className="form-field-group">
                  <label>Tiêu đề thông báo</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Lịch diễn tập PCCC định kỳ Quý 4..."
                    className="form-control-input"
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                  />
                </div>
                <div className="form-field-group">
                  <label>Đối tượng nhận tin</label>
                  <select
                    className="form-control-input"
                    value={noticeForm.target}
                    onChange={(e) => setNoticeForm({ ...noticeForm, target: e.target.value })}
                  >
                    <option value="all">Toàn bộ cư dân (Tòa Tháp A & B)</option>
                    <option value="tower-a">Chỉ cư dân Tòa Tháp A</option>
                    <option value="tower-b">Chỉ cư dân Tòa Tháp B</option>
                  </select>
                </div>
                <div className="form-field-group">
                  <label>Nội dung chi tiết</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Nhập nội dung cần gửi đến ứng dụng di động của cư dân..."
                    className="form-control-textarea"
                    value={noticeForm.content}
                    onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowNoticeModal(false)}
                >
                  Hủy bỏ
                </button>
                <button type="submit" className="btn-brand-primary">
                  <Send size={14} /> Gửi thông báo ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
