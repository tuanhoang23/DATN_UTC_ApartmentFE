import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  LayoutDashboard,
  QrCode,
  Car,
  Users,
  AlertTriangle,
  Bell,
  LogOut,
  Menu,
  Building2,
  KeyRound,
  Clock
} from "lucide-react";
import "../../assets/css/AdminDashboard.css";
import { doLogout, getAuthUser } from "../../utils/auth";
import { toast } from "react-toastify";
import notificationApi from "../../api/notificationApi";
import userApi from "../../api/userApi";
import AccountProfileView from "../../components/common/AccountProfileView";
import NoticeDetailModal from "../../components/common/NoticeDetailModal";
import SecurityOverview from "../security/SecurityOverview";
import VisitorManagement from "../visitors/VisitorManagement";
import SecurityVehicleLookup from "../security/SecurityVehicleLookup";
import SecurityDirectory from "../security/SecurityDirectory";
import SecurityIncidentList from "../security/SecurityIncidentList";

export default function SecurityDashboard({ initialView = "Tổng quan ca trực" }) {
  const navigate = useNavigate();
  const authUser = getAuthUser();
  const [userProfile, setUserProfile] = useState(null);
  const guardDisplayName = userProfile?.fullName || authUser?.sub || "Bảo vệ trực ca";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState(initialView);

  // Thông báo
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedNoticeDetail, setSelectedNoticeDetail] = useState(null);

  useEffect(() => {
    if (initialView) {
      setActiveMenu(initialView);
    }
  }, [initialView]);

  useEffect(() => {
    if (!selectedNoticeDetail && !showNotifications) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedNoticeDetail(null);
        setShowNotifications(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedNoticeDetail, showNotifications]);

  const fetchNotifications = useCallback(async () => {
    try {
      const [notifsRes, unreadRes] = await Promise.allSettled([
        notificationApi.getMyNotifications(),
        notificationApi.getUnreadCount(),
      ]);

      if (notifsRes.status === "fulfilled") {
        const raw = notifsRes.value?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        setNotifications(list);
      }

      if (unreadRes.status === "fulfilled") {
        const count = unreadRes.value?.data?.data ?? unreadRes.value?.data ?? 0;
        setUnreadCount(Number(count) || 0);
      }
    } catch (err) {
      console.error("Lỗi tải thông báo an ninh:", err);
    }
  }, []);

  useEffect(() => {
    userApi
      .getMyProfile()
      .then((res) => {
        const data = res?.data?.data || res?.data;
        if (data) setUserProfile(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 60000);
    return () => clearInterval(timer);
  }, [fetchNotifications]);

  const currentShift = useMemo(() => {
    const h = new Date().getHours();
    if (h >= 6 && h < 14) return "Ca Sáng (06:00–14:00)";
    if (h >= 14 && h < 22) return "Ca Chiều (14:00–22:00)";
    return "Ca Đêm (22:00–06:00)";
  }, []);

  const handleOpenNotification = async (notif) => {
    setSelectedNoticeDetail(notif);
    setShowNotifications(false);

    if (!notif.isRead && notif.id) {
      try {
        await notificationApi.markAsRead(notif.id);
        setNotifications((prev) =>
          prev.map((item) => (item.id === notif.id ? { ...item, isRead: true } : item))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error("Lỗi đánh dấu đã đọc:", err);
      }
    }
  };

  const handleMarkReadAll = async () => {
    try {
      await notificationApi.markReadAll();
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc");
    } catch (err) {
      toast.error("Không thể cập nhật trạng thái thông báo");
    }
  };

  const handleLogout = async () => {
    await doLogout();
    toast.success("Đã kết thúc ca trực và đăng xuất!");
    navigate("/login", { replace: true });
  };

  const handleSelectMenu = (label) => {
    setActiveMenu(label);
    setMobileOpen(false);
  };

  const navigationSections = [
    {
      category: "TRỰC CA & AN NINH",
      items: [
        { label: "Tổng quan ca trực", icon: LayoutDashboard, badge: null },
        { label: "Kiểm soát Khách (QR)", icon: QrCode, badge: "Kiosk" },
      ],
    },
    {
      category: "KIỂM SOÁT CỔNG & HẦM XE",
      items: [
        { label: "Tra cứu Xe & Bãi đỗ", icon: Car, badge: null },
        { label: "Danh bạ Căn hộ & Cư dân", icon: Users, badge: null },
      ],
    },
    {
      category: "TUẦN TRA & SỰ CỐ",
      items: [
        { label: "Báo cáo Sự cố & Tuần tra", icon: AlertTriangle, badge: null },
      ],
    },
    {
      category: "TÀI KHOẢN",
      items: [
        { label: "Hồ sơ & Mật khẩu", icon: KeyRound, badge: null },
      ],
    },
  ];

  const initials = guardDisplayName.slice(0, 2).toUpperCase();

  return (
    <div className="admin-shell">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ================= SIDEBAR ================= */}
      <aside className={`admin-sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="sidebar-brand-box">
          <div className="brand-wrapper">
            <div className="brand-icon-shield">
              <ShieldCheck size={20} />
            </div>
            {!collapsed && (
              <div className="brand-texts">
                <span className="brand-main-title">Smart Apartment</span>
                <span className="brand-sub-badge">
                  <Building2 size={12} /> An Ninh & Bảo Vệ
                </span>
              </div>
            )}
          </div>
        </div>

        <nav className="sidebar-menu-scroll" aria-label="Điều hướng bộ phận bảo vệ">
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
                    onClick={() => handleSelectMenu(item.label)}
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

        <div className="sidebar-footer-box">
          <button
            type="button"
            className="admin-user-card w-full text-left cursor-pointer hover:bg-stone-100/80 transition-colors rounded-xl border-0 bg-transparent"
            onClick={() => handleSelectMenu("Hồ sơ & Mật khẩu")}
            title="Xem hồ sơ cá nhân & Đổi mật khẩu"
          >
            <div className="user-avatar-circle">{initials}</div>
            {!collapsed && (
              <div className="user-text-details">
                <span className="user-display-name">{guardDisplayName}</span>
                <span className="user-role-tag">Bảo vệ • Hồ sơ & Mật khẩu</span>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* ================= MAIN STAGE ================= */}
      <div className={`admin-main-stage ${collapsed ? "expanded" : ""}`}>
        <header className="admin-top-header">
          <div className="header-left-cluster">
            <button
              type="button"
              className="header-icon-action"
              onClick={() => {
                if (window.innerWidth <= 900) {
                  setMobileOpen(!mobileOpen);
                } else {
                  setCollapsed(!collapsed);
                }
              }}
              aria-label="Mở hoặc thu gọn thanh điều hướng"
            >
              <Menu size={18} />
            </button>

            <div className="hidden sm:flex items-center gap-2.5">
              <span className="text-xs font-bold text-stone-900">{activeMenu}</span>
              <span className="status-pill success tabular-nums">
                <span className="live-beacon" />
                <Clock size={11} /> {currentShift}
              </span>
            </div>
          </div>

          <div className="header-right-cluster">
            {/* Chuông thông báo */}
            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="header-icon-action"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  if (!showNotifications) fetchNotifications();
                }}
                aria-label="Mở danh sách thông báo ca trực"
              >
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "-3px",
                      right: "-3px",
                      backgroundColor: "#dc2626",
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
                <div className="notification-popover">
                  <div className="notif-header">
                    <span>
                      Thông báo ({unreadCount > 0 ? `${unreadCount} mới` : notifications.length})
                    </span>
                    <div className="flex items-center gap-2.5">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          className="text-xs text-sky-700 hover:underline font-medium"
                          onClick={handleMarkReadAll}
                        >
                          Đọc tất cả
                        </button>
                      )}
                      <button
                        type="button"
                        className="text-xs text-stone-500 hover:text-stone-900"
                        onClick={() => setShowNotifications(false)}
                      >
                        Đóng
                      </button>
                    </div>
                  </div>

                  <div style={{ maxHeight: 360, overflowY: "auto" }}>
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-stone-400 text-xs">
                        Hiện không có thông báo nào
                      </div>
                    ) : (
                      notifications.slice(0, 30).map((n) => {
                        const isUnread = !n.isRead;
                        return (
                          <div
                            key={n.id}
                            className="notif-item"
                            style={{ backgroundColor: isUnread ? "#f0fdf4" : undefined }}
                            onClick={() => handleOpenNotification(n)}
                          >
                            <div
                              className="notif-icon-wrap"
                              style={{
                                backgroundColor: isUnread ? "#dcfce7" : undefined,
                                color: isUnread ? "#15803d" : undefined,
                              }}
                            >
                              <Bell size={13} />
                            </div>
                            <div className="notif-item-body">
                              <div className="notif-item-title">{n.title}</div>
                              <div className="text-[11.5px] text-stone-500 line-clamp-2 mt-0.5">
                                {n.content}
                              </div>
                              <div className="notif-item-time tabular-nums">
                                {n.createdAt
                                  ? new Date(n.createdAt).toLocaleString("vi-VN", {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                      day: "2-digit",
                                      month: "2-digit",
                                    })
                                  : ""}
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

            <button
              type="button"
              className="header-icon-action"
              onClick={handleLogout}
              aria-label="Đăng xuất tài khoản"
              title="Kết thúc ca & Đăng xuất"
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>

        <main className="admin-content-pad">
          {activeMenu === "Kiểm soát Khách (QR)" ? (
            <VisitorManagement />
          ) : activeMenu === "Tra cứu Xe & Bãi đỗ" ? (
            <SecurityVehicleLookup />
          ) : activeMenu === "Danh bạ Căn hộ & Cư dân" ? (
            <SecurityDirectory />
          ) : activeMenu === "Báo cáo Sự cố & Tuần tra" ? (
            <SecurityIncidentList />
          ) : activeMenu === "Hồ sơ & Mật khẩu" ? (
            <AccountProfileView />
          ) : (
            <SecurityOverview setActiveMenu={setActiveMenu} guardName={guardDisplayName} />
          )}
        </main>
      </div>

      {/* Modal chi tiết thông báo */}
      <NoticeDetailModal
        notice={selectedNoticeDetail}
        onClose={() => setSelectedNoticeDetail(null)}
      />
    </div>
  );
}
