import React, { useState, useEffect, useCallback } from "react";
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
  UserCog,
  Megaphone,
  Layers,
  Check
} from "lucide-react";
import "../../assets/css/AdminDashboard.css";
import { doLogout } from "../../utils/auth";
import { toast } from "react-toastify";
import notificationApi from "../../api/notificationApi";
import buildingApi from "../../api/buildingApi";
import ApartmentList from "../apartments/ApartmentList";
import ResidentList from "../residents/ResidentList";
import UserList from "../admin/UserList";
import BuildingManagement from "../apartments/BuildingManagement";
import InvoiceList from "../finance/InvoiceList";
import MaintenanceRequestList from "../services/MaintenanceRequestList";
import FacilityBookingList from "../services/FacilityBookingList";
import VehicleManagement from "../vehicles/VehicleManagement";
import VisitorManagement from "../visitors/VisitorManagement";
import ReportStatistics from "../reports/ReportStatistics";
import AdminOverview from "./AdminOverview";
import NoticeDetailModal from "../../components/common/NoticeDetailModal";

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
  const [selectedNoticeDetail, setSelectedNoticeDetail] = useState(null);

  // State Thông báo thật từ Backend
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // State danh sách tòa nhà cho Modal phát thông báo
  const [buildings, setBuildings] = useState([]);
  const [targetScope, setTargetScope] = useState("ALL"); // "ALL" | "SINGLE" | "GROUP"
  const [selectedSingleBuilding, setSelectedSingleBuilding] = useState("");
  const [selectedGroupBuildings, setSelectedGroupBuildings] = useState([]);
  const [noticeType, setNoticeType] = useState("SYSTEM");
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeContent, setNoticeContent] = useState("");
  const [sendingNotice, setSendingNotice] = useState(false);

  // 1. Tải danh sách thông báo và số lượng chưa đọc của Admin
  const fetchNotifications = useCallback(async () => {
    try {
      const [notifsRes, unreadRes] = await Promise.allSettled([
        notificationApi.getMyNotifications(),
        notificationApi.getUnreadCount(),
      ]);

      if (notifsRes.status === "fulfilled") {
        const raw = notifsRes.value?.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
          ? raw.data
          : [];
        const sorted = [...list].sort((a, b) => {
          const dateB = new Date(b.createdAt || 0).getTime();
          const dateA = new Date(a.createdAt || 0).getTime();
          if (dateB !== dateA) return dateB - dateA;
          return (b.id || 0) - (a.id || 0);
        });
        setNotifications(sorted);
      }

      if (unreadRes.status === "fulfilled") {
        const count = unreadRes.value?.data?.data ?? unreadRes.value?.data ?? 0;
        setUnreadCount(Number(count) || 0);
      }
    } catch (err) {
      console.warn("Không thể tải thông báo Admin:", err);
    }
  }, []);

  // 2. Tải danh sách tòa nhà để phục vụ phát thông báo
  const fetchBuildings = useCallback(async () => {
    try {
      const res = await buildingApi.getAll();
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : [];
      setBuildings(list);
    } catch (err) {
      console.warn("Không thể tải danh sách tòa nhà:", err);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    fetchBuildings();
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, [fetchNotifications, fetchBuildings]);

  // Đánh dấu đã đọc khi click vào thông báo
  const handleOpenNotification = async (n) => {
    setSelectedNoticeDetail(n);
    if (!n.isRead) {
      try {
        await notificationApi.markAsRead(n.id);
        setNotifications((prev) =>
          prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error("Lỗi đánh dấu đã đọc:", err);
      }
    }
  };

  // Đánh dấu tất cả thông báo là đã đọc
  const handleMarkReadAll = async () => {
    try {
      await notificationApi.markReadAll();
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc!");
    } catch (err) {
      console.error("Lỗi đánh dấu tất cả đã đọc:", err);
    }
  };

  // Chọn / bỏ chọn tòa nhà trong nhóm
  const toggleGroupBuilding = (bId) => {
    setSelectedGroupBuildings((prev) =>
      prev.includes(bId) ? prev.filter((id) => id !== bId) : [...prev, bId]
    );
  };

  // Xử lý gửi thông báo đến cư dân
  const handleSendNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitle.trim()) {
      toast.error("Vui lòng nhập tiêu đề thông báo");
      return;
    }
    if (!noticeContent.trim()) {
      toast.error("Vui lòng nhập nội dung thông báo");
      return;
    }

    const payload = {
      title: noticeTitle.trim(),
      content: noticeContent.trim(),
      notificationType: noticeType,
      targetType: targetScope === "ALL" ? "SYSTEM" : "BUILDING",
    };

    if (targetScope === "SINGLE") {
      if (!selectedSingleBuilding) {
        toast.error("Vui lòng chọn 1 tòa nhà cần gửi");
        return;
      }
      payload.targetId = Number(selectedSingleBuilding);
    } else if (targetScope === "GROUP") {
      if (!selectedGroupBuildings || selectedGroupBuildings.length === 0) {
        toast.error("Vui lòng tích chọn ít nhất 1 tòa nhà trong nhóm");
        return;
      }
      payload.targetIds = selectedGroupBuildings.map(Number);
    }

    setSendingNotice(true);
    try {
      await notificationApi.sendNotification(payload);
      toast.success("Đã phát thông báo thành công đến cư dân!");
      setShowNoticeModal(false);
      setNoticeTitle("");
      setNoticeContent("");
      setTargetScope("ALL");
      setSelectedSingleBuilding("");
      setSelectedGroupBuildings([]);
      fetchNotifications();
    } catch (err) {
      console.error("Lỗi khi phát thông báo:", err);
      toast.error(err.response?.data?.message || "Không thể gửi thông báo. Vui lòng thử lại!");
    } finally {
      setSendingNotice(false);
    }
  };

  const handleLogout = async () => {
    await doLogout();
    toast.success("Đã đăng xuất thành công!");
    navigate("/login", { replace: true });
  };

  // Menu định tuyến danh mục bên Sidebar
  const navigationSections = [
    {
      category: "TỔNG QUAN",
      items: [
        { label: "Tổng quan", icon: LayoutDashboard, badge: null },
        { label: "Báo cáo thống kê", icon: FileText, badge: null },
        { label: "Quản lý Tài khoản", icon: UserCog, badge: null},
      ],
    },
    {
      category: "CĂN HỘ & CƯ DÂN",
      items: [
        { label: "Tòa nhà & Tầng", icon: Building2, badge: null },
        { label: "Danh sách Căn hộ", icon: Home, badge: null },
        { label: "Hồ sơ Cư dân", icon: Users, badge: null },
        { label: "Thẻ ra vào & Xe", icon: Car, badge: null },
        { label: "Khách đến thăm", icon: ShieldCheck, badge: null },
      ],
    },
    {
      category: "TÀI CHÍNH & DỊCH VỤ",
      items: [
        { label: "Hóa đơn & Thu phí", icon: CreditCard, badge: null },
        { label: "Yêu cầu kỹ thuật", icon: Wrench, badge: null },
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

            {/* Bộ chọn tòa nhà 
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
            </div> */}
          </div>

          <div className="header-right-cluster">
            {/* Thanh tìm kiếm toàn cục */}
            {/* <div className="search-input-pill">
              <Search size={15} className="text-stone-400" />
              <input
                type="text"
                placeholder="Tìm phòng, cư dân, hóa đơn..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <kbd className="search-kbd-key">Ctrl K</kbd>
            </div> */}

            {/* Nút Chuông Thông Báo */}
            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="header-icon-action"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  if (!showNotifications) fetchNotifications();
                }}
                title="Thông báo hệ thống"
              >
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "-2px",
                      right: "-2px",
                      backgroundColor: "#ef4444",
                      color: "#fff",
                      borderRadius: "9999px",
                      fontSize: "10px",
                      fontWeight: "700",
                      minWidth: "16px",
                      height: "16px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "0 4px",
                      border: "2px solid #fff",
                    }}
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div
                  className="notification-popover"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "calc(100% + 10px)",
                    width: "360px",
                    maxHeight: "480px",
                    backgroundColor: "#fff",
                    borderRadius: "12px",
                    boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)",
                    border: "1px solid #e5e7eb",
                    zIndex: 1000,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div
                    className="notif-header"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 16px",
                      borderBottom: "1px solid #f3f4f6",
                      backgroundColor: "#fafafa",
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: "13px", color: "#111827" }}>
                      Thông báo ({unreadCount > 0 ? `${unreadCount} mới` : notifications.length})
                    </div>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          className="text-xs text-blue-600 hover:underline font-medium"
                          onClick={handleMarkReadAll}
                        >
                          Đọc tất cả
                        </button>
                      )}
                      <button
                        type="button"
                        className="text-xs text-stone-500 hover:text-stone-800"
                        onClick={() => setShowNotifications(false)}
                      >
                        Đóng
                      </button>
                    </div>
                  </div>

                  <div style={{ maxHeight: "380px", overflowY: "auto" }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: "32px 16px", textAlign: "center", color: "#9ca3af", fontSize: "12px" }}>
                        Hiện không có thông báo nào
                      </div>
                    ) : (
                      notifications.slice(0, 30).map((n) => {
                        const isUnread = !n.isRead;
                        return (
                          <div
                            key={n.id}
                            onClick={() => handleOpenNotification(n)}
                            style={{
                              padding: "12px 16px",
                              borderBottom: "1px solid #f3f4f6",
                              cursor: "pointer",
                              backgroundColor: isUnread ? "#f0fdf4" : "#ffffff",
                              transition: "background-color 0.15s",
                              display: "flex",
                              gap: "10px",
                              alignItems: "flex-start",
                            }}
                            className="hover:bg-stone-50"
                          >
                            <div
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "8px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                                backgroundColor: isUnread ? "#dcfce7" : "#f3f4f6",
                                color: isUnread ? "#15803d" : "#6b7280",
                              }}
                            >
                              <Bell size={14} />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                                <span style={{ fontWeight: isUnread ? 700 : 500, fontSize: "12.5px", color: "#111827", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {n.title}
                                </span>
                                {isUnread && (
                                  <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#22c55e", flexShrink: 0 }} />
                                )}
                              </div>
                              <div style={{ fontSize: "11.5px", color: "#6b7280", marginTop: "2px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                                {n.content}
                              </div>
                              <div style={{ fontSize: "10.5px", color: "#9ca3af", marginTop: "4px" }}>
                                {n.createdAt ? new Date(n.createdAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : ""}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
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
          ) : activeMenu === "Khách đến thăm" ? (
            <VisitorManagement />
          ) : activeMenu === "Báo cáo thống kê" ? (
            <ReportStatistics />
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
          <div
            className="modal-dialog"
            style={{ maxWidth: 620 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-stone-900 text-white flex items-center justify-center shadow-sm flex-shrink-0">
                  <Megaphone size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-stone-900">
                    Phát Thông Báo Cho Cư Dân
                  </h3>
                  <p className="text-[11.5px] text-stone-500 font-normal mt-0.5">
                    Gửi tin nhắn thông báo tức thì đến toàn thể cư dân hoặc theo từng tòa nhà
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="table-action-btn"
                onClick={() => setShowNoticeModal(false)}
                disabled={sendingNotice}
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSendNotice}>
              <div className="modal-body space-y-4">
                {/* 1. Thông tin phân loại & Tiêu đề thông báo */}
                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>
                      Loại thông báo <span className="text-rose-500">*</span>
                    </label>
                    <select
                      className="form-control-input"
                      value={noticeType}
                      onChange={(e) => setNoticeType(e.target.value)}
                    >
                      <option value="SYSTEM">Thông báo chung / Ban quản lý</option>
                      <option value="REPAIR">Bảo trì & Sửa chữa kỹ thuật</option>
                      <option value="ELECTRICITY">Lịch tạm ngừng cấp điện</option>
                      <option value="WATER">Lịch tạm ngừng cấp nước</option>
                      <option value="INVOICE">Thu phí & Phát hành hóa đơn</option>
                      <option value="VISITOR">An ninh & Quản lý thẻ xe</option>
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label>
                      Tiêu đề thông báo <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: Lịch bảo dưỡng thang máy Tháp A..."
                      className="form-control-input"
                      value={noticeTitle}
                      onChange={(e) => setNoticeTitle(e.target.value)}
                    />
                  </div>
                </div>

                {/* 2. Phạm vi gửi tin (Panel thiết kế đồng bộ theo chuẩn chung cư) */}
                <div className="resident-search-panel flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                      <Building2 size={14} className="text-stone-600" />
                      Phạm vi đối tượng nhận tin <span className="text-rose-500">*</span>
                    </span>
                    <span className="text-[11px] font-medium text-stone-500">
                      {targetScope === "ALL"
                        ? "Toàn bộ khu chung cư"
                        : targetScope === "SINGLE"
                        ? "Đích danh 1 tòa nhà"
                        : `Đã chọn: ${selectedGroupBuildings.length}/${buildings.length} tòa`}
                    </span>
                  </div>

                  {/* 3 tabs chọn phạm vi gửi thông báo tách biệt */}
                  <div className="grid grid-cols-3 gap-10">
                    <button
                      type="button"
                      className={`py-2.5 px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                        targetScope === "ALL"
                          ? "border-stone-900 bg-stone-900 text-white shadow-sm"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-400 hover:bg-stone-50"
                      }`}
                      onClick={() => setTargetScope("ALL")}
                    >
                      <Building2 size={13} />
                      Tất cả các tòa
                    </button>
                    <button
                      type="button"
                      className={`py-2.5 px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                        targetScope === "SINGLE"
                          ? "border-stone-900 bg-stone-900 text-white shadow-sm"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-400 hover:bg-stone-50"
                      }`}
                      onClick={() => setTargetScope("SINGLE")}
                    >
                      <Home size={13} />
                      Từng tòa một
                    </button>
                    <button
                      type="button"
                      className={`py-2.5 px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                        targetScope === "GROUP"
                          ? "border-stone-900 bg-stone-900 text-white shadow-sm"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-400 hover:bg-stone-50"
                      }`}
                      onClick={() => setTargetScope("GROUP")}
                    >
                      <Layers size={13} />
                      Nhóm các tòa
                    </button>
                  </div>

                  {/* Tùy chọn: Từng tòa một */}
                  {targetScope === "SINGLE" && (
                    <div className="pt-1">
                      <label className="text-[11.5px] font-medium text-stone-700 mb-1.5 block">
                        Chọn tòa nhà nhận thông báo:
                      </label>
                      <select
                        className="form-control-input bg-white"
                        value={selectedSingleBuilding}
                        onChange={(e) => setSelectedSingleBuilding(e.target.value)}
                        required
                      >
                        <option value="">-- Chọn tòa nhà nhận thông báo --</option>
                        {buildings.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name || b.buildingName} ({b.buildingCode || b.code || `ID: ${b.id}`})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Tùy chọn: Nhóm các tòa nhà (Checkbox grid) */}
                  {targetScope === "GROUP" && (
                    <div className="pt-1 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-stone-700">
                          Tích chọn các tòa nhà nhận tin:
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline px-2 py-0.5 rounded"
                            onClick={() => setSelectedGroupBuildings(buildings.map((b) => b.id))}
                            disabled={buildings.length > 0 && selectedGroupBuildings.length === buildings.length}
                          >
                            Chọn tất cả ({buildings.length})
                          </button>
                          <span className="text-stone-300">|</span>
                          <button
                            type="button"
                            className="text-xs font-semibold text-stone-500 hover:text-stone-700 hover:underline px-2 py-0.5 rounded"
                            onClick={() => setSelectedGroupBuildings([])}
                            disabled={selectedGroupBuildings.length === 0}
                          >
                            Bỏ chọn
                          </button>
                        </div>
                      </div>

                      {buildings.length === 0 ? (
                        <div className="p-4 text-center text-xs text-stone-400 bg-white rounded-lg border border-stone-200">
                          Đang tải danh sách tòa nhà...
                        </div>
                      ) : (
                        <div
                          className="building-select-list"
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "8px",
                            maxHeight: "240px",
                            overflowY: "auto",
                            width: "100%",
                          }}
                        >
                          {buildings.map((b) => {
                            const isChecked = selectedGroupBuildings.includes(b.id);
                            return (
                              <label
                                key={b.id}
                                htmlFor={`building-check-${b.id}`}
                                className={`building-select-item ${isChecked ? "selected" : ""}`}
                                style={{
                                  display: "flex",
                                  flexDirection: "row",
                                  alignItems: "center",
                                  gap: "12px",
                                  width: "100%",
                                  boxSizing: "border-box",
                                }}
                              >
                                <input
                                  type="checkbox"
                                  id={`building-check-${b.id}`}
                                  checked={isChecked}
                                  onChange={() => toggleGroupBuilding(b.id)}
                                />
                                <span className="building-name">
                                  {b.name || b.buildingName}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Strip tóm tắt phạm vi gửi */}
                  <div className="p-2.5 bg-stone-100/90 border border-stone-200/60 rounded-lg text-xs text-stone-600 flex items-center gap-2">
                    <CheckCircle2 size={13} className="text-emerald-600 flex-shrink-0" />
                    <span className="truncate">
                      {targetScope === "ALL" && (
                        <>
                          Phạm vi gửi: Sẽ phát tới <strong>toàn thể cư dân</strong> trong tất cả các tòa nhà.
                        </>
                      )}
                      {targetScope === "SINGLE" &&
                        (selectedSingleBuilding ? (
                          <>
                            Phạm vi gửi: Chỉ gửi riêng cho cư dân{" "}
                            <strong>
                              {buildings.find(
                                (b) => String(b.id) === String(selectedSingleBuilding)
                              )?.name || "tòa đã chọn"}
                            </strong>
                            .
                          </>
                        ) : (
                          <span className="text-amber-600 font-medium">
                            Vui lòng chọn 1 tòa nhà ở danh sách trên.
                          </span>
                        ))}
                      {targetScope === "GROUP" &&
                        (selectedGroupBuildings.length > 0 ? (
                          <>
                            Phạm vi gửi: Gửi tới cư dân của{" "}
                            <strong>{selectedGroupBuildings.length} tòa nhà</strong> đã chọn.
                          </>
                        ) : (
                          <span className="text-amber-600 font-medium">
                            Vui lòng tích chọn ít nhất 1 tòa nhà ở trên.
                          </span>
                        ))}
                    </span>
                  </div>
                </div>

                {/* 3. Nội dung thông báo */}
                <div className="form-field-group">
                  <div className="flex items-center justify-between mb-1">
                    <label>
                      Nội dung chi tiết thông báo <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-stone-400">
                      {noticeContent.length} ký tự
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    required
                    placeholder="Nhập nội dung thông báo chi tiết gửi đến ứng dụng của cư dân (kế hoạch, thời gian, hướng dẫn phối hợp...)..."
                    className="form-control-textarea"
                    value={noticeContent}
                    onChange={(e) => setNoticeContent(e.target.value)}
                    style={{ resize: "vertical", minHeight: "100px" }}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowNoticeModal(false)}
                  disabled={sendingNotice}
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="btn-brand-primary"
                  disabled={sendingNotice}
                >
                  <Send size={14} className={sendingNotice ? "animate-spin" : ""} />
                  {sendingNotice ? "Đang gửi..." : "Phát Thông Báo Ngay"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL XEM CHI TIẾT THÔNG BÁO ================= */}
      <NoticeDetailModal
        notice={selectedNoticeDetail}
        onClose={() => setSelectedNoticeDetail(null)}
      />
    </div>
  );
}

export default AdminDashboard;
