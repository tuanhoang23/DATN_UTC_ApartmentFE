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
import AdminOverview from "./AdminOverview";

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
  const [searchTerm, setSearchTerm] = useState("");

  // Đồng bộ prop initialView khi URL thay đổi
  useEffect(() => {
    if (initialView) {
      setActiveMenu(initialView);
    }
  }, [initialView]);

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
        { label: "Danh sách Căn hộ", icon: Home, badge: null },
        { label: "Hồ sơ Cư dân", icon: Users, badge: null },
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
            <AdminOverview
              setActiveMenu={setActiveMenu}
              setShowNoticeModal={setShowNoticeModal}
            />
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
