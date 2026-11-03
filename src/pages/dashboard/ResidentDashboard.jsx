import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Home,
  CreditCard,
  Wrench,
  Sparkles,
  Bell,
  Search,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Send,
  X,
  LogOut,
  Building2,
  ShieldCheck,
  User,
  Phone,
  Mail,
  Zap,
  Droplets,
  Flame,
  Car,
  KeyRound,
  ChevronRight,
  TrendingUp,
  QrCode,
  DollarSign,
  MessageSquare,
  HelpCircle,
  Layers,
  Menu,
  Receipt
} from "lucide-react";
import "../../assets/css/AdminDashboard.css";
import { doLogout } from "../../utils/auth";
import { toast } from "react-toastify";

function ResidentDashboard() {
  const navigate = useNavigate();

  // State giao diện
  const [collapsed, setCollapsed] = useState(false);
  const [activeMenu, setActiveMenu] = useState("Tổng quan");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedBillForPay, setSelectedBillForPay] = useState(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(null);

  // Thông tin căn hộ & cư dân hiện tại (Mock profile)
  const currentResident = {
    fullName: "Nguyễn Văn An",
    phone: "0903.123.456",
    email: "an.nguyen@email.com",
    apartmentCode: "A-1204",
    buildingName: "Tháp A - The Lotus",
    floorNumber: 12,
    area: 85.5,
    role: "Chủ hộ (Thường trú)",
    memberCount: 3,
    vehicleCount: 2, // 1 ô tô, 1 xe máy
  };

  // State danh sách yêu cầu hỗ trợ / sửa chữa
  const [requests, setRequests] = useState([
    {
      id: "REQ-108",
      title: "Rò rỉ vòi nước khu vực bếp",
      category: "Kỹ thuật nước",
      date: "21/10/2026",
      status: "Đang xử lý",
      statusType: "warning",
      priority: "Bình thường",
      note: "Kỹ thuật viên dự kiến kiểm tra lúc 15:30 chiều nay.",
    },
    {
      id: "REQ-095",
      title: "Đăng ký cấp thêm thẻ từ thang máy",
      category: "Thẻ & An ninh",
      date: "14/10/2026",
      status: "Đã hoàn thành",
      statusType: "success",
      priority: "Thấp",
      note: "Đã nhận 01 thẻ từ mới tại quầy Lễ tân sảnh A.",
    },
    {
      id: "REQ-082",
      title: "Bóng đèn ban công bị chập chờn",
      category: "Kỹ thuật điện",
      date: "28/09/2026",
      status: "Đã hoàn thành",
      statusType: "success",
      priority: "Bình thường",
      note: "Đã thay bóng LED Philips mới 12W.",
    },
  ]);

  // State form tạo yêu cầu hỗ trợ mới
  const [requestForm, setRequestForm] = useState({
    title: "",
    category: "Sửa chữa điện nước",
    priority: "Bình thường",
    description: "",
  });

  // Danh sách hóa đơn của căn hộ
  const [bills, setBills] = useState([
    {
      id: "HD-2026-10",
      month: "Tháng 10/2026",
      items: [
        { name: "Phí dịch vụ quản lý (85.5 m² x 15.000đ)", amount: 1282500 },
        { name: "Phí giữ xe ô tô (1 vị trí tầng B1)", amount: 1200000 },
        { name: "Phí giữ xe máy (1 xe)", amount: 100000 },
        { name: "Tiền điện sinh hoạt (214 kWh)", amount: 568000 },
        { name: "Tiền nước sinh hoạt (18 m³)", amount: 216000 },
      ],
      totalAmount: 3366500,
      dueDate: "30/10/2026",
      status: "Chờ thanh toán",
      statusType: "warning",
    },
    {
      id: "HD-2026-09",
      month: "Tháng 09/2026",
      items: [
        { name: "Phí dịch vụ quản lý", amount: 1282500 },
        { name: "Phí giữ xe ô tô & xe máy", amount: 1300000 },
        { name: "Tiền điện & nước", amount: 745000 },
      ],
      totalAmount: 3327500,
      dueDate: "30/09/2026",
      status: "Đã thanh toán",
      statusType: "success",
      paidAt: "25/09/2026 qua VNPay-QR",
    },
    {
      id: "HD-2026-08",
      month: "Tháng 08/2026",
      items: [
        { name: "Phí dịch vụ quản lý", amount: 1282500 },
        { name: "Phí giữ xe ô tô & xe máy", amount: 1300000 },
        { name: "Tiền điện & nước", amount: 812000 },
      ],
      totalAmount: 3394500,
      dueDate: "30/08/2026",
      status: "Đã thanh toán",
      statusType: "success",
      paidAt: "28/08/2026 qua Chuyển khoản",
    },
  ]);

  // Thông báo từ BQL tòa nhà
  const notices = [
    {
      id: 1,
      title: "Bảo trì định kỳ hệ thống Thang máy Tháp A",
      content:
        "Kính gửi cư dân Tháp A, Ban Quản Lý xin thông báo lịch bảo trì hệ thống thang máy khách từ 08:30 - 11:30 sáng Thứ Bảy (24/10). Trong thời gian này, thang máy số 1 và 2 sẽ tạm dừng luân phiên.",
      date: "Hôm nay, 08:00",
      sender: "Ban Quản Lý Chung Cư",
      badge: "Quan trọng",
      badgeType: "warning",
    },
    {
      id: 2,
      title: "Lịch phun khử khuẩn & vệ sinh khuôn viên tháng 10",
      content:
        "Công tác phun thuốc diệt muỗi và vệ sinh hành lang các tầng sẽ diễn ra vào lúc 19:30 Thứ Sáu (23/10). Quý cư dân vui lòng đóng cửa sổ ban công và lưu ý bảo vệ vật nuôi.",
      date: "Hôm qua, 14:15",
      sender: "Bộ phận Vận hành & Vệ sinh",
      badge: "Thông báo chung",
      badgeType: "info",
    },
    {
      id: 3,
      title: "Mở đăng ký tiệc nướng BBQ sân thượng cuối tuần",
      content:
        "Cư dân có nhu cầu sử dụng khu vườn BBQ tầng thượng cuối tuần vui lòng gửi yêu cầu đặt chỗ trước 48h thông qua ứng dụng hoặc liên hệ trực tiếp quầy Lễ tân.",
      date: "18/10/2026",
      sender: "Dịch vụ Tiện ích",
      badge: "Tiện ích",
      badgeType: "success",
    },
  ];

  // Thành viên trong căn hộ
  const familyMembers = [
    { name: "Nguyễn Văn An", role: "Chủ hộ", phone: "0903.123.456", cccd: "001201012345" },
    { name: "Trần Thu Hà", role: "Vợ", phone: "0908.654.321", cccd: "001203054321" },
    { name: "Nguyễn Minh Khôi", role: "Con trai", phone: "--", cccd: "Chưa cấp" },
  ];

  // Danh mục điều hướng Sidebar
  const navigationSections = [
    {
      category: "CƯ DÂN",
      items: [
        { label: "Tổng quan", icon: Home, badge: null },
        { label: "Hóa đơn & Thanh toán", icon: CreditCard, badge: "1 Cần đóng" },
        { label: "Phản ánh & Sự cố", icon: Wrench, badge: "1 Đang xử lý" },
      ],
    },
    {
      category: "TIỆN ÍCH CĂN HỘ",
      items: [
        { label: "Thông báo từ BQL", icon: Bell, badge: "3 Mới" },
        { label: "Thành viên căn hộ", icon: User, badge: "3 Người" },
        { label: "Thẻ xe & Ra vào", icon: Car, badge: "2 Xe" },
        { label: "Đặt chỗ tiện ích", icon: Sparkles, badge: null },
      ],
    },
  ];

  const handleLogout = async () => {
    await doLogout();
    toast.success("Đã đăng xuất thành công!");
    navigate("/login", { replace: true });
  };

  const handleOpenPay = (bill) => {
    setSelectedBillForPay(bill);
    setShowPayModal(true);
  };

  const handleConfirmPayment = () => {
    if (!selectedBillForPay) return;
    setBills((prev) =>
      prev.map((b) =>
        b.id === selectedBillForPay.id
          ? { ...b, status: "Đã thanh toán", statusType: "success", paidAt: "Vừa thanh toán online" }
          : b
      )
    );
    setShowPayModal(false);
    toast.success(`Thanh toán thành công ${selectedBillForPay.totalAmount.toLocaleString()} đ cho kỳ ${selectedBillForPay.month}!`);
  };

  const handleCreateRequest = (e) => {
    e.preventDefault();
    if (!requestForm.title.trim()) {
      toast.warning("Vui lòng nhập tiêu đề sự cố!");
      return;
    }

    const newReq = {
      id: `REQ-${Math.floor(100 + Math.random() * 900)}`,
      title: requestForm.title,
      category: requestForm.category,
      date: new Date().toLocaleDateString("vi-VN"),
      status: "Chờ tiếp nhận",
      statusType: "info",
      priority: requestForm.priority,
      note: requestForm.description || "Đã gửi đến tổ Kỹ thuật ban quản lý.",
    };

    setRequests([newReq, ...requests]);
    setShowRequestModal(false);
    setRequestForm({ title: "", category: "Sửa chữa điện nước", priority: "Bình thường", description: "" });
    toast.success("Yêu cầu hỗ trợ của bạn đã được gửi thành công đến Ban Quản Lý!");
  };

  return (
    <div className="admin-shell">
      {/* ================= SIDEBAR CƯ DÂN ================= */}
      <aside className={`admin-sidebar ${collapsed ? "collapsed" : ""}`}>
        {/* Brand Header */}
        <div className="sidebar-brand-box">
          <div className="brand-wrapper">
            <div className="brand-icon-shield bg-blue-600 text-white">
              <Building2 size={20} />
            </div>
            {!collapsed && (
              <div className="brand-texts">
                <span className="brand-main-title">Smart Apartment</span>
                <span className="brand-sub-badge bg-blue-50 text-blue-700 border-blue-200">
                  <ShieldCheck size={12} /> Cổng Cư Dân
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Thẻ căn hộ của cư dân */}
        {!collapsed && (
          <div className="mx-3.5 my-2 p-3 bg-stone-50 border border-stone-200 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Căn Hộ</span>
              <span className="text-xs font-bold text-stone-900 bg-stone-200 px-2 py-0.5 rounded">
                {currentResident.apartmentCode}
              </span>
            </div>
            <div className="text-xs font-semibold text-stone-800 mt-1">{currentResident.buildingName}</div>
            <div className="text-[11px] text-stone-500 mt-0.5">Tầng {currentResident.floorNumber} • {currentResident.area} m²</div>
          </div>
        )}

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
            <div className="user-avatar-circle bg-blue-600 text-white">NA</div>
            {!collapsed && (
              <div className="user-text-details">
                <span className="user-display-name">{currentResident.fullName}</span>
                <span className="user-role-tag">{currentResident.role}</span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ================= MAIN CONTENT ================= */}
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

            <div className="flex items-center gap-2 text-sm font-semibold text-stone-800">
              <Home size={16} className="text-stone-500" />
              <span>Căn hộ: <strong className="text-stone-900">{currentResident.apartmentCode}</strong> ({currentResident.buildingName})</span>
            </div>
          </div>

          <div className="header-right-cluster">
            {/* Nút Chuông Thông Báo */}
            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="header-icon-action"
                onClick={() => setShowNotifications(!showNotifications)}
                title="Thông báo mới"
              >
                <Bell size={17} />
                <span className="notif-badge-dot" />
              </button>

              {showNotifications && (
                <div className="notification-popover">
                  <div className="notif-header">
                    <span>Thông báo tòa nhà ({notices.length})</span>
                    <button
                      type="button"
                      className="text-xs text-stone-600 hover:underline"
                      onClick={() => setShowNotifications(false)}
                    >
                      Đóng
                    </button>
                  </div>
                  {notices.map((n) => (
                    <div className="notif-item" key={n.id}>
                      <div className="notif-icon-wrap">
                        <Bell size={15} />
                      </div>
                      <div className="notif-item-body">
                        <div className="notif-item-title">{n.title}</div>
                        <div className="text-stone-500 text-xs mt-0.5 line-clamp-2">{n.content}</div>
                        <div className="notif-item-time">{n.date}</div>
                      </div>
                    </div>
                  ))}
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

        {/* Main Body */}
        <main className="admin-content-pad">
          {/* ================= TAB TỔNG QUAN ================= */}
          {activeMenu === "Tổng quan" && (
            <>
              {/* Banner Chào Mừng Cư Dân */}
              <div className="dash-hero-banner">
                <div>
                  <h1 className="dash-heading-title">Xin chào, {currentResident.fullName}! 👋</h1>
                  <p className="dash-heading-subtitle">
                    Chào mừng bạn về nhà tại căn hộ <strong>{currentResident.apartmentCode}</strong> ({currentResident.buildingName}). Dưới đây là tình trạng phí và các tiện ích căn hộ của bạn.
                  </p>
                </div>
                <div className="dash-actions-row">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setActiveMenu("Hóa đơn & Thanh toán")}
                  >
                    <Receipt size={14} /> Xem Hóa Đơn
                  </button>
                  <button
                    type="button"
                    className="btn-brand-primary"
                    onClick={() => setShowRequestModal(true)}
                  >
                    <Wrench size={14} /> Gửi Phản Ánh
                  </button>
                </div>
              </div>

              {/* 4 Thẻ Trạng Thái Căn Hộ */}
              <div className="kpi-cards-grid">
                <div className="kpi-card" onClick={() => setActiveMenu("Hóa đơn & Thanh toán")} style={{ cursor: "pointer" }}>
                  <div className="kpi-card-head">
                    <span className="kpi-card-title">Phí Cần Thanh Toán</span>
                    <div className="kpi-icon-pill text-amber-600 bg-amber-50">
                      <CreditCard size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-number text-amber-700">3,366,500 ₫</div>
                  <div className="kpi-card-meta">
                    <span className="kpi-trend-pill down">Hạn: 30/10/2026</span>
                    <span>Kỳ phí Tháng 10/2026</span>
                  </div>
                </div>

                <div className="kpi-card" onClick={() => setActiveMenu("Phản ánh & Sự cố")} style={{ cursor: "pointer" }}>
                  <div className="kpi-card-head">
                    <span className="kpi-card-title">Yêu Cầu Kỹ Thuật</span>
                    <div className="kpi-icon-pill text-blue-600 bg-blue-50">
                      <Wrench size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-number">01 Đang Xử Lý</div>
                  <div className="kpi-card-meta">
                    <span className="kpi-trend-pill up">Tiến độ 60%</span>
                    <span>Rò rỉ vòi nước khu bếp</span>
                  </div>
                </div>

                <div className="kpi-card" onClick={() => setActiveMenu("Thành viên căn hộ")} style={{ cursor: "pointer" }}>
                  <div className="kpi-card-head">
                    <span className="kpi-card-title">Nhân Khẩu Đăng Ký</span>
                    <div className="kpi-icon-pill text-emerald-600 bg-emerald-50">
                      <User size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-number">03 Thành Viên</div>
                  <div className="kpi-card-meta">
                    <span className="text-stone-500 text-xs">Chủ hộ + 2 thành viên</span>
                  </div>
                </div>

                <div className="kpi-card" onClick={() => setActiveMenu("Thẻ xe & Ra vào")} style={{ cursor: "pointer" }}>
                  <div className="kpi-card-head">
                    <span className="kpi-card-title">Phương Tiện & Thẻ</span>
                    <div className="kpi-icon-pill text-purple-600 bg-purple-50">
                      <Car size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-number">02 Xe Đăng Ký</div>
                  <div className="kpi-card-meta">
                    <span className="text-stone-500 text-xs">1 Ô tô (B1-42) • 1 Xe máy</span>
                  </div>
                </div>
              </div>

              {/* Layout 2 cột: Hóa đơn chờ nộp & Bảng thông báo BQL */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5">
                {/* Cột trái: Hóa đơn tháng này */}
                <div className="lg:col-span-2 surface-box">
                  <div className="surface-box-header">
                    <div className="box-title-group">
                      <h3>Hóa Đơn Dịch Vụ Mới Nhất</h3>
                      <p>Kỳ phí tháng 10/2026 bao gồm phí quản lý, xe và điện nước</p>
                    </div>
                    <span className="status-pill warning">Chờ thanh toán</span>
                  </div>

                  <div className="p-4 border-b border-stone-100 bg-stone-50/50 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-stone-500">Mã hóa đơn: <strong>HD-2026-10</strong></div>
                      <div className="text-xl font-bold text-stone-900 mt-0.5">3,366,500 ₫</div>
                    </div>
                    <button
                      type="button"
                      className="btn-brand-primary"
                      onClick={() => handleOpenPay(bills[0])}
                    >
                      <CreditCard size={14} /> Thanh Toán Trực Tuyến
                    </button>
                  </div>

                  <div className="divide-y divide-stone-100 text-xs">
                    {bills[0].items.map((item, idx) => (
                      <div className="p-3.5 flex items-center justify-between" key={idx}>
                        <span className="text-stone-700 font-medium">{item.name}</span>
                        <span className="font-semibold text-stone-900 font-mono">
                          {item.amount.toLocaleString()} ₫
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cột phải: Thông báo bảng tin */}
                <div className="surface-box">
                  <div className="surface-box-header">
                    <div className="box-title-group">
                      <h3>Bảng Tin Tòa Nhà</h3>
                      <p>Thông báo mới nhất từ BQL</p>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col gap-3">
                    {notices.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 bg-stone-50 border border-stone-200 rounded-xl hover:border-stone-300 transition-colors cursor-pointer"
                        onClick={() => setShowDetailModal(n)}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`status-pill ${n.badgeType}`}>{n.badge}</span>
                          <span className="text-[11px] text-stone-400">{n.date}</span>
                        </div>
                        <div className="font-semibold text-xs text-stone-900 mt-2 line-clamp-1">{n.title}</div>
                        <p className="text-[11px] text-stone-500 mt-1 line-clamp-2 leading-relaxed">{n.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ================= TAB HÓA ĐƠN & THANH TOÁN ================= */}
          {activeMenu === "Hóa đơn & Thanh toán" && (
            <div className="table-section-card">
              <div className="dash-hero-banner mb-0 border-b border-stone-200 rounded-none bg-transparent">
                <div>
                  <h2 className="dash-heading-title">Lịch Sử Hóa Đơn & Đóng Phí</h2>
                  <p className="dash-heading-subtitle">
                    Theo dõi chi tiết chi phí sinh hoạt, phí dịch vụ quản lý và tình trạng thanh toán của căn hộ {currentResident.apartmentCode}.
                  </p>
                </div>
              </div>

              <div className="data-table-responsive">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Kỳ Hóa Đơn</th>
                      <th>Chi Tiết Các Khoản Phí</th>
                      <th>Tổng Tiền</th>
                      <th>Hạn Thanh Toán</th>
                      <th>Trạng Thái</th>
                      <th style={{ textAlign: "right" }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <div className="font-semibold text-stone-900 text-sm">{b.month}</div>
                          <div className="text-xs text-stone-400 font-mono">Mã: {b.id}</div>
                        </td>
                        <td>
                          <div className="text-xs text-stone-600 space-y-0.5">
                            {b.items.map((it, i) => (
                              <div key={i}>• {it.name}: <strong>{it.amount.toLocaleString()} ₫</strong></div>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span className="font-bold text-sm text-stone-900 font-mono">
                            {b.totalAmount.toLocaleString()} ₫
                          </span>
                        </td>
                        <td>
                          <span className="text-xs text-stone-500">{b.dueDate}</span>
                        </td>
                        <td>
                          <span className={`status-pill ${b.statusType}`}>{b.status}</span>
                          {b.paidAt && <div className="text-[11px] text-stone-400 mt-0.5">{b.paidAt}</div>}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {b.status === "Chờ thanh toán" ? (
                            <button
                              type="button"
                              className="btn-brand-primary text-xs py-1.5 px-3"
                              onClick={() => handleOpenPay(b)}
                            >
                              <CreditCard size={13} /> Thanh Toán
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn-secondary text-xs py-1.5 px-3"
                              onClick={() => toast.info(`Hóa đơn ${b.id} đã được thanh toán đầy đủ!`)}
                            >
                              <CheckCircle2 size={13} /> Đã Nộp
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= TAB PHẢN ÁNH & SỰ CỐ ================= */}
          {activeMenu === "Phản ánh & Sự cố" && (
            <div className="table-section-card">
              <div className="dash-hero-banner mb-0 border-b border-stone-200 rounded-none bg-transparent">
                <div>
                  <h2 className="dash-heading-title">Phản Ánh & Yêu Cầu Kỹ Thuật</h2>
                  <p className="dash-heading-subtitle">
                    Gửi yêu cầu bảo trì, sửa chữa điện nước hoặc phản ánh các vấn đề an ninh trật tự đến Ban Quản Lý.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-brand-primary"
                  onClick={() => setShowRequestModal(true)}
                >
                  <Wrench size={14} /> Tạo Phản Ánh Mới
                </button>
              </div>

              <div className="data-table-responsive">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Mã Yêu Cầu</th>
                      <th>Nội Dung Sự Cố</th>
                      <th>Danh Mục</th>
                      <th>Ngày Gửi</th>
                      <th>Trạng Thái</th>
                      <th>Ghi Chú Xử Lý</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <span className="font-mono text-xs font-semibold bg-stone-100 px-2 py-0.5 rounded text-stone-800">
                            {r.id}
                          </span>
                        </td>
                        <td>
                          <div className="font-semibold text-stone-900 text-sm">{r.title}</div>
                          <div className="text-xs text-stone-400">Mức độ ưu tiên: {r.priority}</div>
                        </td>
                        <td>
                          <span className="text-xs text-stone-600 font-medium">{r.category}</span>
                        </td>
                        <td>
                          <span className="text-xs text-stone-500">{r.date}</span>
                        </td>
                        <td>
                          <span className={`status-pill ${r.statusType}`}>{r.status}</span>
                        </td>
                        <td>
                          <span className="text-xs text-stone-600">{r.note}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= TAB THÔNG BÁO TỪ BQL ================= */}
          {activeMenu === "Thông báo từ BQL" && (
            <div className="space-y-4">
              <div className="dash-hero-banner">
                <div>
                  <h2 className="dash-heading-title">Bảng Tin & Thông Báo Tòa Nhà</h2>
                  <p className="dash-heading-subtitle">
                    Toàn bộ thông báo, lịch cắt điện/nước bảo trì và tin tức nội bộ từ Ban Quản Lý chung cư.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {notices.map((n) => (
                  <div key={n.id} className="surface-box p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className={`status-pill ${n.badgeType}`}>{n.badge}</span>
                        <span className="text-xs text-stone-400">{n.date}</span>
                      </div>
                      <h4 className="font-bold text-base text-stone-900 mb-2 leading-snug">{n.title}</h4>
                      <p className="text-xs text-stone-600 leading-relaxed">{n.content}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-400">
                      <span>Người gửi: <strong>{n.sender}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= TAB THÀNH VIÊN CĂN HỘ ================= */}
          {activeMenu === "Thành viên căn hộ" && (
            <div className="table-section-card">
              <div className="dash-hero-banner mb-0 border-b border-stone-200 rounded-none bg-transparent">
                <div>
                  <h2 className="dash-heading-title">Danh Sách Thành Viên Trong Căn Hộ</h2>
                  <p className="dash-heading-subtitle">
                    Hồ sơ nhân khẩu đã đăng ký thường trú/tạm trú tại căn hộ {currentResident.apartmentCode}.
                  </p>
                </div>
              </div>

              <div className="data-table-responsive">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Họ Và Tên</th>
                      <th>Mối Quan Hệ</th>
                      <th>Số Điện Thoại</th>
                      <th>Số CCCD / CMND</th>
                      <th>Trạng Thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {familyMembers.map((m, idx) => (
                      <tr key={idx}>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center font-bold text-xs text-stone-900">
                              {m.name.substring(0, 2).toUpperCase()}
                            </div>
                            <span className="resident-name-title">{m.name}</span>
                          </div>
                        </td>
                        <td>
                          <span className="text-xs font-semibold text-stone-800">{m.role}</span>
                        </td>
                        <td>
                          <span className="text-xs text-stone-600 font-mono">{m.phone}</span>
                        </td>
                        <td>
                          <span className="text-xs text-stone-600 font-mono">{m.cccd}</span>
                        </td>
                        <td>
                          <span className="status-pill success">Hợp lệ</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= TAB THẺ XE & RA VÀO ================= */}
          {activeMenu === "Thẻ xe & Ra vào" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="surface-box p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Car size={18} className="text-blue-600" />
                  <h3 className="font-bold text-base text-stone-900">Phương Tiện 01 (Ô tô)</h3>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-stone-100">
                    <span className="text-stone-500">Biển số xe:</span>
                    <strong className="font-mono text-stone-900 text-sm">30G - 888.99</strong>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-stone-100">
                    <span className="text-stone-500">Loại xe:</span>
                    <span className="text-stone-800 font-medium">Mazda CX-5 (Màu Trắng)</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-stone-100">
                    <span className="text-stone-500">Vị trí đỗ:</span>
                    <span className="text-stone-800 font-medium">Ô B1-42 (Hầm B1)</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-stone-500">Mã thẻ từ:</span>
                    <span className="font-mono text-stone-700">RFID-CAR-0482</span>
                  </div>
                </div>
              </div>

              <div className="surface-box p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Car size={18} className="text-emerald-600" />
                  <h3 className="font-bold text-base text-stone-900">Phương Tiện 02 (Xe máy)</h3>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-stone-100">
                    <span className="text-stone-500">Biển số xe:</span>
                    <strong className="font-mono text-stone-900 text-sm">29H1 - 567.89</strong>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-stone-100">
                    <span className="text-stone-500">Loại xe:</span>
                    <span className="text-stone-800 font-medium">Honda SH 150i</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-stone-100">
                    <span className="text-stone-500">Khu vực đỗ:</span>
                    <span className="text-stone-800 font-medium">Khu xe máy Tháp A (Hầm B2)</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-stone-500">Mã thẻ từ:</span>
                    <span className="font-mono text-stone-700">RFID-BIKE-1290</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB ĐẶT CHỖ TIỆN ÍCH ================= */}
          {activeMenu === "Đặt chỗ tiện ích" && (
            <div className="surface-box p-6 text-center">
              <Sparkles size={32} className="mx-auto text-stone-400 mb-2" />
              <h3 className="text-base font-bold text-stone-900">Tiện Ích Chung Cư Đang Hoạt Động</h3>
              <p className="text-xs text-stone-500 max-w-md mx-auto mt-1">
                Bao gồm: Bể bơi vô cực tầng 5, Khu tiệc nướng BBQ sân thượng, Sân tennis và Phòng tập Gym & Yoga. Vui lòng liên hệ Lễ tân hoặc đặt trực tiếp qua Hotline Ban Quản Lý: <strong>1900.8888</strong>.
              </p>
            </div>
          )}
        </main>
      </div>

      {/* ================= MODAL THANH TOÁN QR ================= */}
      {showPayModal && selectedBillForPay && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <QrCode size={18} className="text-stone-800" />
                <h3 className="font-semibold text-base text-stone-900">Thanh Toán Trực Tuyến VNPay-QR</h3>
              </div>
              <button type="button" className="table-action-btn" onClick={() => setShowPayModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body text-center">
              <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl mb-4 text-left">
                <div className="text-xs text-stone-500">Khoản thanh toán:</div>
                <div className="font-bold text-stone-900 text-sm">Hóa đơn {selectedBillForPay.month} - Căn {currentResident.apartmentCode}</div>
                <div className="text-xl font-bold text-stone-900 font-mono mt-1">
                  {selectedBillForPay.totalAmount.toLocaleString()} ₫
                </div>
              </div>

              {/* Giả lập mã QR ngân hàng */}
              <div className="p-5 bg-white border-2 border-dashed border-stone-300 rounded-2xl inline-block mx-auto shadow-sm">
                <div className="w-48 h-48 bg-stone-900 text-white flex flex-col items-center justify-center rounded-xl p-3">
                  <QrCode size={120} />
                  <span className="text-[10px] tracking-wider uppercase mt-2 font-mono">Quét mã VietQR / VNPay</span>
                </div>
              </div>

              <p className="text-xs text-stone-500 mt-3">
                Sử dụng ứng dụng Ngân hàng (Vietcombank, MB, Techcombank, ...) hoặc Ví điện tử để quét mã thanh toán tự động.
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowPayModal(false)}>
                Đóng
              </button>
              <button type="button" className="btn-brand-primary" onClick={handleConfirmPayment}>
                <CheckCircle2 size={14} /> Tôi Đã Thanh Toán
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL TẠO YÊU CẦU HỖ TRỢ ================= */}
      {showRequestModal && (
        <div className="modal-overlay" onClick={() => setShowRequestModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <Wrench size={18} className="text-stone-800" />
                <h3 className="font-semibold text-base text-stone-900">Gửi Phản Ánh / Yêu Cầu Kỹ Thuật</h3>
              </div>
              <button type="button" className="table-action-btn" onClick={() => setShowRequestModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateRequest}>
              <div className="modal-body">
                <div className="form-field-group">
                  <label>Tiêu Đề Yêu Cầu *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Rò rỉ vòi nước chậu rửa bát..."
                    className="form-control-input"
                    value={requestForm.title}
                    onChange={(e) => setRequestForm({ ...requestForm, title: e.target.value })}
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Danh Mục Sự Cố</label>
                    <select
                      className="form-control-input"
                      value={requestForm.category}
                      onChange={(e) => setRequestForm({ ...requestForm, category: e.target.value })}
                    >
                      <option value="Sửa chữa điện nước">Sửa chữa điện nước</option>
                      <option value="Thẻ & An ninh">Thẻ từ & Thẻ xe</option>
                      <option value="Vệ sinh & Môi trường">Vệ sinh & Rác thải</option>
                      <option value="Tiếng ồn & Trật tự">Tiếng ồn & Trật tự</option>
                      <option value="Khác">Phản ánh khác</option>
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label>Mức Độ Ưu Tiên</label>
                    <select
                      className="form-control-input"
                      value={requestForm.priority}
                      onChange={(e) => setRequestForm({ ...requestForm, priority: e.target.value })}
                    >
                      <option value="Thấp">Thấp</option>
                      <option value="Bình thường">Bình thường</option>
                      <option value="Khẩn cấp">Khẩn cấp (Cần ngay)</option>
                    </select>
                  </div>
                </div>

                <div className="form-field-group">
                  <label>Mô Tả Chi Tiết Sự Cố</label>
                  <textarea
                    rows={4}
                    placeholder="Mô tả cụ thể vị trí, hiện tượng và thời gian bạn có mặt ở căn hộ để kỹ thuật qua hỗ trợ..."
                    className="form-control-input py-2"
                    value={requestForm.description}
                    onChange={(e) => setRequestForm({ ...requestForm, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowRequestModal(false)}>
                  Hủy bỏ
                </button>
                <button type="submit" className="btn-brand-primary">
                  <Send size={14} /> Gửi Đến Ban Quản Lý
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL XEM CHI TIẾT THÔNG BÁO ================= */}
      {showDetailModal && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <Bell size={18} className="text-stone-800" />
                <h3 className="font-semibold text-base text-stone-900">Chi Tiết Thông Báo</h3>
              </div>
              <button type="button" className="table-action-btn" onClick={() => setShowDetailModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="flex items-center justify-between mb-2">
                <span className={`status-pill ${showDetailModal.badgeType}`}>{showDetailModal.badge}</span>
                <span className="text-xs text-stone-400">{showDetailModal.date}</span>
              </div>
              <h4 className="font-bold text-base text-stone-900 mb-3">{showDetailModal.title}</h4>
              <p className="text-xs text-stone-700 leading-relaxed whitespace-pre-line">{showDetailModal.content}</p>
              <div className="mt-4 pt-3 border-t border-stone-100 text-xs text-stone-500">
                Gửi bởi: <strong>{showDetailModal.sender}</strong>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowDetailModal(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ResidentDashboard;
