import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Home,
  CreditCard,
  Wrench,
  Sparkles,
  Bell,
  CheckCircle2,
  Clock,
  AlertCircle,
  Send,
  X,
  LogOut,
  Building2,
  ShieldCheck,
  User,
  Car,
  QrCode,
  Menu,
  Receipt,
  RefreshCw,
  Copy,
  Info,
  Lock,
  Key,
  Check
} from "lucide-react";
import "../../assets/css/AdminDashboard.css";
import { doLogout, getAuthUser } from "../../utils/auth";
import { toast } from "react-toastify";
import ResidentVehicleList from "../../components/vehicles/ResidentVehicleList";
import ResidentFacilityBooking from "../../components/facilities/ResidentFacilityBooking";
import vehicleApi from "../../api/vehicleApi";
import maintenanceApi from "../../api/maintenanceApi";
import notificationApi from "../../api/notificationApi";
import invoiceApi from "../../api/invoiceApi";
import apartmentApi from "../../api/apartmentApi";
import residentApi from "../../api/residentApi";
import userApi from "../../api/userApi";

function ResidentDashboard({ initialView = "Tổng quan" }) {
  const navigate = useNavigate();
  const authUser = getAuthUser();

  // State giao diện
  const [collapsed, setCollapsed] = useState(false);
  const [activeMenu, setActiveMenu] = useState(initialView);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedBillForPay, setSelectedBillForPay] = useState(null);
  const [qrPaymentData, setQrPaymentData] = useState(null);
  const [loadingQr, setLoadingQr] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(null);

  // State dữ liệu thực tế từ Backend
  const [userProfile, setUserProfile] = useState(null);
  const [myApartments, setMyApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState(null);
  const [loadingApartments, setLoadingApartments] = useState(true);
  const [apartmentInfo, setApartmentInfo] = useState(null);
  const [apartmentId, setApartmentId] = useState(null);
  const [apartmentCode, setApartmentCode] = useState("");

  const [residentVehicles, setResidentVehicles] = useState([]);
  const [requests, setRequests] = useState([]);
  const [bills, setBills] = useState([]);
  const [notices, setNotices] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [familyMembers, setFamilyMembers] = useState([]);

  // Loading states
  const [loadingData, setLoadingData] = useState({
    profile: true,
    vehicles: false,
    requests: false,
    bills: false,
    notices: false,
    members: false,
  });

  // State form tạo yêu cầu hỗ trợ mới (Backend MaintenanceCategory & Priority)
  const [requestForm, setRequestForm] = useState({
    title: "",
    category: "WATER",
    priority: "MEDIUM",
    description: "",
  });
  const [submittingRequest, setSubmittingRequest] = useState(false);

  useEffect(() => {
    if (initialView) {
      setActiveMenu(initialView);
    }
  }, [initialView]);

  // 1. Tải thông tin tài khoản người dùng đăng nhập
  const fetchUserProfile = useCallback(async () => {
    try {
      const meRes = await residentApi.getMyProfile();
      const meData = meRes?.data?.data || meRes?.data;
      if (meData) {
        setUserProfile(meData);
        if (meData.apartmentId) setApartmentId(meData.apartmentId);
        if (meData.apartmentCode) setApartmentCode(meData.apartmentCode);
        return;
      }
    } catch {
      // Nếu chưa có hồ sơ cư dân thì fallback về userApi
    }

    if (!authUser?.userId) return;
    try {
      const res = await userApi.getById(authUser.userId);
      const data = res?.data?.data || res?.data;
      if (data) {
        setUserProfile(data);
      }
    } catch (err) {
      console.warn("Không thể tải thông tin profile người dùng:", err);
    } finally {
      setLoadingData((prev) => ({ ...prev, profile: false }));
    }
  }, [authUser?.userId]);

  // 2. Tải danh sách căn hộ cư dân sở hữu / cư trú từ Backend
  const fetchMyApartments = useCallback(async () => {
    setLoadingApartments(true);
    try {
      const res = await apartmentApi.getMyApartments();
      const list = res?.data?.data || res?.data || [];
      if (Array.isArray(list) && list.length > 0) {
        setMyApartments(list);
        setSelectedApartment((prev) => {
          if (prev) {
            const found = list.find((a) => a.apartmentId === prev.apartmentId);
            if (found) return found;
          }
          // Ưu tiên chọn căn hộ đang ở (isLivingHere == true), fallback căn đầu tiên
          const defaultApt = list.find((a) => a.isLivingHere) || list[0];
          setApartmentId(defaultApt.apartmentId);
          setApartmentCode(defaultApt.apartmentCode || "");
          return defaultApt;
        });
        return list;
      } else {
        setMyApartments([]);
      }
    } catch (err) {
      console.warn("Không thể tải danh sách căn hộ của tôi:", err);
      setMyApartments([]);
    } finally {
      setLoadingApartments(false);
    }
    return [];
  }, []);

  // Chuyển đổi căn hộ đang xem
  const handleSwitchApartment = (targetAptId) => {
    const target = myApartments.find((a) => a.apartmentId === Number(targetAptId));
    if (target) {
      setSelectedApartment(target);
      setApartmentId(target.apartmentId);
      setApartmentCode(target.apartmentCode || "");
      toast.info(
        `Đã chuyển sang xem căn hộ ${target.apartmentCode} (${
          target.isLivingHere ? "Đang cư trú" : "Cho thuê"
        })`
      );
    }
  };

  // 3. Tải danh sách xe
  const fetchVehicles = useCallback(async () => {
    setLoadingData((prev) => ({ ...prev, vehicles: true }));
    try {
      const res = await vehicleApi.getMyVehicles();
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : raw?.content || [];
      setResidentVehicles(list);

      // Dự phòng nếu chưa có apartmentId từ getMyApartments
      if (list.length > 0) {
        setApartmentId((prev) => prev || list[0].apartmentId);
        setApartmentCode((prev) => prev || list[0].apartmentCode);
      }
    } catch (err) {
      console.warn("Không thể tải danh sách phương tiện:", err);
      setResidentVehicles([]);
    } finally {
      setLoadingData((prev) => ({ ...prev, vehicles: false }));
    }
  }, []);

  // 4. Tải danh sách yêu cầu sửa chữa
  const fetchRequests = useCallback(async () => {
    setLoadingData((prev) => ({ ...prev, requests: true }));
    try {
      const res = await maintenanceApi.getMyRequests();
      const list = res?.data?.data || res?.data || [];
      setRequests(Array.isArray(list) ? list : []);

      // Dự phòng nếu chưa có apartmentId
      if (Array.isArray(list) && list.length > 0 && list[0].apartmentId) {
        setApartmentId((prev) => prev || list[0].apartmentId);
      }
    } catch (err) {
      console.warn("Không thể tải danh sách yêu cầu kỹ thuật:", err);
      setRequests([]);
    } finally {
      setLoadingData((prev) => ({ ...prev, requests: false }));
    }
  }, []);

  // 5. Tải thông báo tòa nhà & số lượng chưa đọc
  const fetchNotices = useCallback(async () => {
    setLoadingData((prev) => ({ ...prev, notices: true }));
    try {
      const [noticesRes, unreadRes] = await Promise.allSettled([
        notificationApi.getMyNotifications(),
        notificationApi.getUnreadCount(),
      ]);

      if (noticesRes.status === "fulfilled") {
        const raw = noticesRes.value?.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
          ? raw.data
          : [];
        setNotices(list);
      }

      if (unreadRes.status === "fulfilled") {
        const count = unreadRes.value?.data?.data ?? unreadRes.value?.data ?? 0;
        setUnreadCount(Number(count) || 0);
      }
    } catch (err) {
      console.warn("Không thể tải thông báo:", err);
    } finally {
      setLoadingData((prev) => ({ ...prev, notices: false }));
    }
  }, []);

  // 6. Tải dữ liệu căn hộ (hóa đơn, thành viên, chi tiết căn hộ) khi có apartmentId
  const fetchApartmentData = useCallback(async (aptId) => {
    if (!aptId) return;

    // Chi tiết căn hộ
    try {
      const res = await apartmentApi.getById(aptId);
      const data = res?.data?.data || res?.data;
      if (data) {
        setApartmentInfo(data);
        if (data.apartmentCode) setApartmentCode(data.apartmentCode);
      }
    } catch (err) {
      console.warn("Không thể tải thông tin căn hộ:", err);
    }

    // Hóa đơn
    setLoadingData((prev) => ({ ...prev, bills: true }));
    try {
      const res = await invoiceApi.getByApartment(aptId);
      const list = res?.data?.data || res?.data || [];
      setBills(Array.isArray(list) ? list : []);
    } catch (err) {
      console.warn("Không thể tải danh sách hóa đơn:", err);
      setBills([]);
    } finally {
      setLoadingData((prev) => ({ ...prev, bills: false }));
    }

    // Thành viên gia đình
    setLoadingData((prev) => ({ ...prev, members: true }));
    try {
      const res = await apartmentApi.getMemberInHousehold(aptId);
      const list = res?.data?.data || res?.data || [];
      setFamilyMembers(Array.isArray(list) ? list : []);
    } catch (err) {
      console.warn("Không thể tải danh sách thành viên:", err);
      setFamilyMembers([]);
    } finally {
      setLoadingData((prev) => ({ ...prev, members: false }));
    }
  }, []);

  // Khởi tạo tải dữ liệu lần đầu
  useEffect(() => {
    fetchUserProfile();
    fetchMyApartments();
    fetchVehicles();
    fetchRequests();
    fetchNotices();
  }, [fetchUserProfile, fetchMyApartments, fetchVehicles, fetchRequests, fetchNotices]);

  // Khi apartmentId thay đổi, kích hoạt tải hóa đơn & thành viên của căn hộ đó
  useEffect(() => {
    if (apartmentId) {
      fetchApartmentData(apartmentId);
    }
  }, [apartmentId, fetchApartmentData]);

  // Đăng xuất
  const handleLogout = async () => {
    await doLogout();
    toast.success("Đã đăng xuất thành công!");
    navigate("/login", { replace: true });
  };

  // Mở modal thanh toán hóa đơn
  const handleOpenPay = async (bill) => {
    setSelectedBillForPay(bill);
    setShowPayModal(true);
    setLoadingQr(true);
    setQrPaymentData(null);

    try {
      const res = await invoiceApi.getPaymentQr(bill.id);
      const data = res?.data?.data || res?.data;
      setQrPaymentData(data);
    } catch (err) {
      console.error("Lỗi tạo mã QR thanh toán:", err);
      toast.error(err.response?.data?.message || "Không thể tạo mã QR thanh toán vào lúc này");
    } finally {
      setLoadingQr(false);
    }
  };

  // Cư dân gửi phản ánh / yêu cầu kỹ thuật mới
  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!requestForm.title.trim()) {
      toast.warning("Vui lòng nhập tiêu đề sự cố!");
      return;
    }

    setSubmittingRequest(true);
    try {
      await maintenanceApi.create(requestForm);
      toast.success("Yêu cầu hỗ trợ của bạn đã được gửi thành công đến Ban Quản Lý!");
      setShowRequestModal(false);
      setRequestForm({
        title: "",
        category: "WATER",
        priority: "MEDIUM",
        description: "",
      });
      fetchRequests();
    } catch (err) {
      console.error("Lỗi gửi yêu cầu hỗ trợ:", err);
      toast.error(err.response?.data?.message || "Không thể gửi yêu cầu hỗ trợ");
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Cư dân hủy yêu cầu đã gửi (nếu đang ở trạng thái PENDING)
  const handleCancelRequest = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn hủy yêu cầu sửa chữa này không?")) return;
    try {
      await maintenanceApi.cancel(id);
      toast.success("Đã hủy yêu cầu sửa chữa!");
      fetchRequests();
    } catch (err) {
      console.error("Lỗi hủy yêu cầu:", err);
      toast.error(err.response?.data?.message || "Không thể hủy yêu cầu");
    }
  };

  // Đánh dấu thông báo đã đọc khi nhấn xem
  const handleOpenNotice = async (notice) => {
    setShowDetailModal(notice);
    if (!notice.isRead) {
      try {
        await notificationApi.markAsRead(notice.id);
        setNotices((prev) =>
          prev.map((n) => (n.id === notice.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.warn("Không thể đánh dấu đã đọc:", err);
      }
    }
  };

  // Đánh dấu tất cả thông báo đã đọc
  const handleMarkReadAll = async () => {
    try {
      await notificationApi.markReadAll();
      setNotices((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc!");
    } catch (err) {
      console.error("Lỗi đánh dấu đã đọc:", err);
      toast.error("Không thể đánh dấu đã đọc");
    }
  };

  // Helpers hiển thị Enum
  const formatMaintenanceCategory = (cat) => {
    switch (cat) {
      case "ELECTRICITY":
        return "Kỹ thuật điện";
      case "WATER":
        return "Kỹ thuật nước";
      case "AIR_CONDITIONER":
        return "Điều hòa & Thông gió";
      case "INTERNET":
        return "Mạng & Internet";
      case "DOOR_LOCK":
        return "Khóa cửa & An ninh";
      case "OTHER":
      default:
        return "Phản ánh khác";
    }
  };

  const formatMaintenancePriority = (p) => {
    switch (p) {
      case "LOW":
        return { label: "Thấp", pill: "status-paid" };
      case "MEDIUM":
        return { label: "Bình thường", pill: "status-draft" };
      case "HIGH":
        return { label: "Ưu tiên", pill: "status-unpaid" };
      case "URGENT":
        return { label: "Khẩn cấp", pill: "status-cancelled" };
      default:
        return { label: p || "Bình thường", pill: "" };
    }
  };

  const formatMaintenanceStatus = (s) => {
    switch (s) {
      case "PENDING":
        return <span className="status-pill warning"><Clock size={12} /> Chờ tiếp nhận</span>;
      case "APPROVED":
        return <span className="status-pill info"><CheckCircle2 size={12} /> Đã tiếp nhận</span>;
      case "IN_PROGRESS":
        return <span className="status-pill info"><Wrench size={12} /> Đang xử lý</span>;
      case "COMPLETED":
        return <span className="status-pill success"><CheckCircle2 size={12} /> Đã hoàn thành</span>;
      case "REJECTED":
        return <span className="status-pill danger"><AlertCircle size={12} /> Bị từ chối</span>;
      case "CANCELLED":
        return <span className="status-pill"><X size={12} /> Đã hủy</span>;
      default:
        return <span className="status-pill">{s || "Chưa rõ"}</span>;
    }
  };

  // Tính hóa đơn chưa thanh toán
  const unpaidBills = useMemo(() => {
    return bills.filter((b) => b.status === "UNPAID" || b.status === "OVERDUE");
  }, [bills]);

  const totalUnpaidAmount = useMemo(() => {
    return unpaidBills.reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);
  }, [unpaidBills]);

  // Danh mục điều hướng Sidebar
  const navigationSections = [
    {
      category: "CƯ DÂN",
      items: [
        { label: "Tổng quan", icon: Home, badge: null },
        {
          label: "Căn hộ của tôi",
          icon: Building2,
          badge: myApartments.length > 1 ? `${myApartments.length} Căn` : null,
        },
        {
          label: "Hóa đơn & Thanh toán",
          icon: CreditCard,
          badge: unpaidBills.length > 0 ? `${unpaidBills.length} Cần đóng` : null,
        },
        {
          label: "Phản ánh & Sự cố",
          icon: Wrench,
          badge: requests.filter((r) => r.status === "PENDING" || r.status === "IN_PROGRESS").length > 0
            ? `${requests.filter((r) => r.status === "PENDING" || r.status === "IN_PROGRESS").length} Đang xử lý`
            : null,
        },
      ],
    },
    {
      category: "TIỆN ÍCH CĂN HỘ",
      items: [
        {
          label: "Thông báo từ BQL",
          icon: Bell,
          badge: unreadCount > 0 ? `${unreadCount} Mới` : null,
        },
        {
          label: "Thành viên căn hộ",
          icon: User,
          badge: familyMembers.length > 0 ? `${familyMembers.length} Người` : null,
        },
        {
          label: "Thẻ xe & Ra vào",
          icon: Car,
          badge: residentVehicles.length > 0 ? `${residentVehicles.length} Xe` : null,
        },
        { label: "Đặt chỗ tiện ích", icon: Sparkles, badge: null },
      ],
    },
  ];

  const displayName = userProfile?.fullName || authUser?.sub || "Cư dân";
  const displayApartmentCode =
    selectedApartment?.apartmentCode ||
    apartmentCode ||
    apartmentInfo?.apartmentCode ||
    "Chưa liên kết";
  const displayBuildingName =
    selectedApartment?.buildingName ||
    apartmentInfo?.buildingName ||
    "Căn hộ Smart Apartment";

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
              <div className="flex items-center gap-1">
                {selectedApartment && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      selectedApartment.isLivingHere
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {selectedApartment.isLivingHere ? "Đang ở" : "Cho thuê"}
                  </span>
                )}
                <span className="text-xs font-bold text-stone-900 bg-stone-200 px-2 py-0.5 rounded">
                  {displayApartmentCode}
                </span>
              </div>
            </div>
            <div className="text-xs font-semibold text-stone-800 mt-1">{displayBuildingName}</div>
            <div className="text-[11px] text-stone-500 mt-0.5 flex items-center justify-between">
              <span>
                {selectedApartment?.area
                  ? `${selectedApartment.area} m²`
                  : apartmentInfo?.area
                  ? `${apartmentInfo.area} m²`
                  : "Hồ sơ chính chủ"}
              </span>
              {myApartments.length > 1 && (
                <button
                  type="button"
                  className="text-[11px] text-blue-600 hover:underline font-semibold"
                  onClick={() => setActiveMenu("Căn hộ của tôi")}
                >
                  Đổi căn ({myApartments.length})
                </button>
              )}
            </div>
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
            <div className="user-avatar-circle bg-blue-600 text-white">
              {displayName.substring(0, 2).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="user-text-details">
                <span className="user-display-name">{displayName}</span>
                <span className="user-role-tag">Cư Dân</span>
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
              <Home size={16} className="text-blue-600 shrink-0" />
              {myApartments.length > 1 ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-stone-500 hidden sm:inline">Căn hộ:</span>
                  <select
                    value={selectedApartment?.apartmentId || apartmentId || ""}
                    onChange={(e) => handleSwitchApartment(Number(e.target.value))}
                    className="text-xs font-bold text-stone-900 bg-white hover:bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 shadow-sm cursor-pointer outline-none transition"
                  >
                    {myApartments.map((apt) => (
                      <option key={apt.apartmentId} value={apt.apartmentId}>
                        {apt.apartmentCode} - {apt.buildingName || "Tòa nhà"} ({apt.isLivingHere ? "Đang ở" : "Cho thuê"})
                      </option>
                    ))}
                  </select>
                  {selectedApartment && (
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        selectedApartment.canManage
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {selectedApartment.canManage ? "Đang cư trú" : "Cho thuê (Chỉ xem)"}
                    </span>
                  )}
                </div>
              ) : (
                <span>
                  Căn hộ: <strong className="text-stone-900">{displayApartmentCode}</strong> ({displayBuildingName})
                </span>
              )}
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
                {unreadCount > 0 && <span className="notif-badge-dot" />}
              </button>

              {showNotifications && (
                <div className="notification-popover">
                  <div className="notif-header">
                    <span>Thông báo tòa nhà ({notices.length})</span>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          className="text-[11px] text-blue-600 hover:underline"
                          onClick={handleMarkReadAll}
                        >
                          Đọc tất cả
                        </button>
                      )}
                      <button
                        type="button"
                        className="text-xs text-stone-600 hover:underline"
                        onClick={() => setShowNotifications(false)}
                      >
                        Đóng
                      </button>
                    </div>
                  </div>
                  {notices.length === 0 ? (
                    <div className="p-4 text-center text-xs text-stone-400">
                      Không có thông báo nào từ Ban Quản Lý
                    </div>
                  ) : (
                    notices.slice(0, 5).map((n) => (
                      <div
                        className={`notif-item ${!n.isRead ? "bg-blue-50/40" : ""}`}
                        key={n.id}
                        onClick={() => {
                          handleOpenNotice(n);
                          setShowNotifications(false);
                        }}
                      >
                        <div className="notif-icon-wrap">
                          <Bell size={15} />
                        </div>
                        <div className="notif-item-body">
                          <div className="notif-item-title flex items-center justify-between">
                            <span className="font-semibold">{n.title}</span>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                            )}
                          </div>
                          <div className="text-stone-500 text-xs mt-0.5 line-clamp-2">{n.content}</div>
                          <div className="notif-item-time">
                            {n.createdAt ? new Date(n.createdAt).toLocaleDateString("vi-VN") : "Gần đây"}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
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
          {/* Cảnh báo nếu chưa liên kết căn hộ */}
          {!apartmentId && myApartments.length === 0 && !loadingApartments && !loadingData.profile && (
            <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-3">
              <Info size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block text-sm mb-0.5">Tài khoản chưa liên kết căn hộ</strong>
                <span>
                  Hồ sơ tài khoản của bạn hiện chưa được phân bổ vào căn hộ cụ thể trong hệ thống. Một số tính năng như xem hóa đơn dịch vụ và danh sách thành viên sẽ khả dụng sau khi Ban Quản Lý phê duyệt hợp đồng căn hộ.
                </span>
              </div>
            </div>
          )}

          {/* Banner thông báo chế độ Chỉ xem đối với căn hộ đang cho thuê */}
          {selectedApartment && !selectedApartment.canManage && (
            <div className="mb-4 p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-xl text-xs text-amber-950 flex items-start gap-3 shadow-sm">
              <AlertCircle size={20} className="text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <strong className="font-bold text-sm text-amber-900">
                    Căn hộ cho thuê: {selectedApartment.apartmentCode} ({selectedApartment.buildingName || displayBuildingName})
                  </strong>
                  <span className="status-pill warning text-[11px] font-semibold">Chế độ Chỉ xem</span>
                </div>
                <p className="mt-1 text-amber-800 leading-relaxed text-[12px]">
                  Căn hộ này thuộc quyền sở hữu của bạn nhưng hiện đang trong trạng thái <strong>cho thuê</strong>. Bạn có quyền xem thông tin tài sản, lịch sử hóa đơn và danh sách cư dân tạm trú. Các quyền dịch vụ sinh hoạt (gửi phản ánh sự cố, đăng ký xe mới, đặt tiện ích) do người thuê trực tiếp thực hiện.
                </p>
              </div>
            </div>
          )}

          {/* ================= TAB TỔNG QUAN ================= */}
          {activeMenu === "Tổng quan" && (
            <>
              {/* Banner Chào Mừng Cư Dân */}
              <div className="dash-hero-banner">
                <div>
                  <h1 className="dash-heading-title">Xin chào, {displayName}! 👋</h1>
                  <p className="dash-heading-subtitle">
                    Chào mừng bạn về nhà tại căn hộ <strong>{displayApartmentCode}</strong> ({displayBuildingName}). Dưới đây là tình trạng phí và các tiện ích căn hộ của bạn.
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
                  {selectedApartment?.canManage ? (
                    <button
                      type="button"
                      className="btn-brand-primary"
                      onClick={() => setShowRequestModal(true)}
                    >
                      <Wrench size={14} /> Gửi Phản Ánh
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary opacity-60 cursor-not-allowed"
                      title="Căn hộ đang cho thuê. Quyền gửi phản ánh thuộc về người thuê căn hộ."
                      onClick={() => toast.warning("Căn hộ này đang cho thuê. Quyền gửi phản ánh thuộc về người thuê căn hộ.")}
                    >
                      <Wrench size={14} /> Gửi Phản Ánh (Đang cho thuê)
                    </button>
                  )}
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
                  <div className="kpi-card-number text-amber-700">
                    {totalUnpaidAmount.toLocaleString("vi-VN")} ₫
                  </div>
                  <div className="kpi-card-meta">
                    <span className="kpi-trend-pill down">{unpaidBills.length} Hóa đơn chờ nộp</span>
                  </div>
                </div>

                <div className="kpi-card" onClick={() => setActiveMenu("Phản ánh & Sự cố")} style={{ cursor: "pointer" }}>
                  <div className="kpi-card-head">
                    <span className="kpi-card-title">Yêu Cầu Kỹ Thuật</span>
                    <div className="kpi-icon-pill text-blue-600 bg-blue-50">
                      <Wrench size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-number">
                    {requests.length > 0 ? `${requests.length} Yêu Cầu` : "0 Yêu Cầu"}
                  </div>
                  <div className="kpi-card-meta">
                    <span className="text-stone-500 text-xs">
                      {requests.filter((r) => r.status === "PENDING" || r.status === "IN_PROGRESS").length} đang chờ xử lý
                    </span>
                  </div>
                </div>

                <div className="kpi-card" onClick={() => setActiveMenu("Thành viên căn hộ")} style={{ cursor: "pointer" }}>
                  <div className="kpi-card-head">
                    <span className="kpi-card-title">Nhân Khẩu Đăng Ký</span>
                    <div className="kpi-icon-pill text-emerald-600 bg-emerald-50">
                      <User size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-number">
                    {familyMembers.length > 0 ? `${familyMembers.length} Thành Viên` : "Chưa có hồ sơ"}
                  </div>
                  <div className="kpi-card-meta">
                    <span className="text-stone-500 text-xs">Hồ sơ cư dân căn hộ</span>
                  </div>
                </div>

                <div className="kpi-card" onClick={() => setActiveMenu("Thẻ xe & Ra vào")} style={{ cursor: "pointer" }}>
                  <div className="kpi-card-head">
                    <span className="kpi-card-title">Phương Tiện & Thẻ</span>
                    <div className="kpi-icon-pill text-purple-600 bg-purple-50">
                      <Car size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-number">
                    {residentVehicles.length > 0
                      ? `${String(residentVehicles.length).padStart(2, "0")} Xe Đăng Ký`
                      : "00 Xe Đăng Ký"}
                  </div>
                  <div className="kpi-card-meta">
                    <span className="text-stone-500 text-xs">
                      {residentVehicles.length > 0
                        ? residentVehicles.map((v) => v.licensePlate).join(" • ")
                        : "Chưa đăng ký phương tiện"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Layout 2 cột: Hóa đơn chờ nộp & Bảng thông báo BQL */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5">
                {/* Cột trái: Hóa đơn mới nhất */}
                <div className="lg:col-span-2 surface-box">
                  <div className="surface-box-header">
                    <div className="box-title-group">
                      <h3>Hóa Đơn Dịch Vụ Mới Nhất</h3>
                      <p>Danh sách các kỳ phí sinh hoạt, phí dịch vụ quản lý và gửi xe</p>
                    </div>
                    {unpaidBills.length > 0 ? (
                      <span className="status-pill warning">{unpaidBills.length} Chờ thanh toán</span>
                    ) : (
                      <span className="status-pill success">Đã thanh toán đủ</span>
                    )}
                  </div>

                  {unpaidBills.length > 0 ? (
                    <div>
                      <div className="p-4 border-b border-stone-100 bg-stone-50/50 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs text-stone-500">
                            Mã hóa đơn: <strong>{unpaidBills[0].invoiceCode || `HD-${unpaidBills[0].id}`}</strong>
                          </div>
                          <div className="text-xl font-bold text-stone-900 mt-0.5">
                            {Number(unpaidBills[0].totalAmount || 0).toLocaleString("vi-VN")} ₫
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn-brand-primary"
                          onClick={() => handleOpenPay(unpaidBills[0])}
                        >
                          <CreditCard size={14} /> Thanh Toán Trực Tuyến
                        </button>
                      </div>

                      <div className="divide-y divide-stone-100 text-xs">
                        {unpaidBills[0].serviceFee > 0 && (
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-stone-700 font-medium">Phí dịch vụ quản lý</span>
                            <span className="font-semibold text-stone-900 font-mono">
                              {Number(unpaidBills[0].serviceFee).toLocaleString("vi-VN")} ₫
                            </span>
                          </div>
                        )}
                        {unpaidBills[0].electricityFee > 0 && (
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-stone-700 font-medium">Tiền điện sinh hoạt</span>
                            <span className="font-semibold text-stone-900 font-mono">
                              {Number(unpaidBills[0].electricityFee).toLocaleString("vi-VN")} ₫
                            </span>
                          </div>
                        )}
                        {unpaidBills[0].waterFee > 0 && (
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-stone-700 font-medium">Tiền nước sinh hoạt</span>
                            <span className="font-semibold text-stone-900 font-mono">
                              {Number(unpaidBills[0].waterFee).toLocaleString("vi-VN")} ₫
                            </span>
                          </div>
                        )}
                        {unpaidBills[0].parkingFee > 0 && (
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-stone-700 font-medium">Phí trông giữ xe</span>
                            <span className="font-semibold text-stone-900 font-mono">
                              {Number(unpaidBills[0].parkingFee).toLocaleString("vi-VN")} ₫
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-xs text-stone-500">
                      {bills.length === 0 ? "Hiện chưa có hóa đơn nào được phát hành cho căn hộ này." : "Tuyệt vời! Căn hộ của bạn không còn khoản phí nào chưa thanh toán."}
                    </div>
                  )}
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
                    {notices.length === 0 ? (
                      <div className="p-6 text-center text-xs text-stone-400">
                        Chưa có thông báo mới từ Ban Quản Lý
                      </div>
                    ) : (
                      notices.slice(0, 3).map((n) => (
                        <div
                          key={n.id}
                          className="p-3 bg-stone-50 border border-stone-200 rounded-xl hover:border-stone-300 transition-colors cursor-pointer"
                          onClick={() => handleOpenNotice(n)}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`status-pill ${n.isRead ? "" : "info"}`}>
                              {n.notificationType || "Thông báo"}
                            </span>
                            <span className="text-[11px] text-stone-400">
                              {n.createdAt ? new Date(n.createdAt).toLocaleDateString("vi-VN") : ""}
                            </span>
                          </div>
                          <div className="font-semibold text-xs text-stone-900 mt-2 line-clamp-1">{n.title}</div>
                          <p className="text-[11px] text-stone-500 mt-1 line-clamp-2 leading-relaxed">{n.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ================= TAB CĂN HỘ CỦA TÔI ================= */}
          {activeMenu === "Căn hộ của tôi" && (
            <div className="space-y-4">
              <div className="dash-hero-banner">
                <div>
                  <h2 className="dash-heading-title">Danh Sách Căn Hộ Sở Hữu & Cư Trú</h2>
                  <p className="dash-heading-subtitle">
                    Quản lý toàn bộ danh mục bất động sản căn hộ bạn sở hữu hoặc đang sinh sống. Chọn căn hộ tương ứng để tra cứu thông tin chi tiết và lịch sử phí.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={fetchMyApartments}
                  disabled={loadingApartments}
                >
                  <RefreshCw size={14} className={loadingApartments ? "animate-spin" : ""} /> Làm Mới
                </button>
              </div>

              {myApartments.length === 0 ? (
                <div className="surface-box p-12 text-center text-stone-400 text-xs">
                  {loadingApartments
                    ? "Đang tải danh sách căn hộ..."
                    : "Tài khoản của bạn hiện chưa được liên kết với căn hộ nào trong hệ thống."}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {myApartments.map((apt) => {
                    const isSelected = selectedApartment?.apartmentId === apt.apartmentId;
                    const isLiving = apt.isLivingHere;
                    return (
                      <div
                        key={apt.apartmentId}
                        className={`surface-box p-5 flex flex-col justify-between transition-all rounded-2xl border ${
                          isSelected
                            ? "ring-2 ring-blue-500 border-blue-400 shadow-md bg-blue-50/20"
                            : "border-stone-200 hover:border-stone-300 hover:shadow-sm"
                        }`}
                      >
                        <div>
                          {/* Header card */}
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                                  isLiving
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                <Building2 size={20} />
                              </div>
                              <div>
                                <span className="font-extrabold text-base text-stone-900 block leading-tight">
                                  {apt.apartmentCode}
                                </span>
                                <span className="text-[11px] text-stone-500">
                                  {apt.buildingName || "Tòa nhà"} • Tầng {apt.floorNumber || "--"}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-1">
                              {isLiving ? (
                                <span className="status-pill success font-semibold">
                                  <CheckCircle2 size={12} /> Đang cư trú
                                </span>
                              ) : (
                                <span className="status-pill warning font-semibold">
                                  <Lock size={12} /> Đang cho thuê
                                </span>
                              )}
                              {isSelected && (
                                <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full border border-blue-200">
                                  Đang xem
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Chi tiết thông số căn hộ */}
                          <div className="grid grid-cols-2 gap-2 p-3 bg-stone-50 rounded-xl my-3 text-xs border border-stone-100">
                            <div>
                              <span className="text-stone-400 block text-[11px]">Diện tích</span>
                              <strong className="text-stone-800">
                                {apt.area ? `${apt.area} m²` : "--"}
                              </strong>
                            </div>
                            <div>
                              <span className="text-stone-400 block text-[11px]">Số phòng</span>
                              <strong className="text-stone-800">
                                {apt.numberOfRooms ? `${apt.numberOfRooms} Phòng` : "--"}
                              </strong>
                            </div>
                            <div>
                              <span className="text-stone-400 block text-[11px]">Hiện trạng căn</span>
                              <strong className="text-stone-800">
                                {apt.status === "OWNER_OCCUPIED"
                                  ? "Chủ hộ đang ở"
                                  : apt.status === "RENTED"
                                  ? "Đang cho thuê"
                                  : apt.status || "--"}
                              </strong>
                            </div>
                            <div>
                              <span className="text-stone-400 block text-[11px]">Quyền sở hữu</span>
                              <strong className="text-stone-800">
                                {apt.ownershipStatus || "Chính chủ"}
                              </strong>
                            </div>
                          </div>

                          {/* Quyền hạn của chủ hộ */}
                          <div className="text-xs mt-2 space-y-1.5 leading-relaxed">
                            {isLiving ? (
                              <div className="flex items-start gap-1.5 text-emerald-700 bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
                                <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                                <span>
                                  <strong>Toàn quyền sử dụng:</strong> Gửi phản ánh kỹ thuật, đăng ký vé xe, thanh toán hóa đơn sinh hoạt.
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-start gap-1.5 text-amber-800 bg-amber-50/50 p-2 rounded-lg border border-amber-200">
                                <Lock size={14} className="shrink-0 mt-0.5 text-amber-600" />
                                <span>
                                  <strong>Chế độ chỉ xem:</strong> Chỉ xem thông tin tài sản và lịch sử hóa đơn. Quyền sinh hoạt do người thuê thực hiện.
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Nút hành động */}
                        <div className="mt-4 pt-3 border-t border-stone-100">
                          {isSelected ? (
                            <button
                              type="button"
                              className="btn-secondary w-full justify-center text-xs text-blue-700 bg-blue-50 border-blue-200 font-semibold cursor-default"
                              disabled
                            >
                              <CheckCircle2 size={13} /> Căn hộ đang được chọn
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn-brand-primary w-full justify-center text-xs py-2"
                              onClick={() => handleSwitchApartment(apt.apartmentId)}
                            >
                              Chuyển Sang Căn Này
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB HÓA ĐƠN & THANH TOÁN ================= */}
          {activeMenu === "Hóa đơn & Thanh toán" && (
            <div className="table-section-card">
              <div className="dash-hero-banner mb-0 border-b border-stone-200 rounded-none bg-transparent">
                <div>
                  <h2 className="dash-heading-title">Lịch Sử Hóa Đơn & Đóng Phí</h2>
                  <p className="dash-heading-subtitle">
                    Theo dõi chi tiết chi phí sinh hoạt, phí dịch vụ quản lý và tình trạng thanh toán của căn hộ {displayApartmentCode}.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => apartmentId && fetchApartmentData(apartmentId)}
                  disabled={loadingData.bills}
                >
                  <RefreshCw size={14} className={loadingData.bills ? "animate-spin" : ""} /> Làm Mới
                </button>
              </div>

              <div className="data-table-responsive">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Mã Hóa Đơn</th>
                      <th>Kỳ Phí</th>
                      <th>Chi Tiết Các Khoản Phí</th>
                      <th>Tổng Tiền</th>
                      <th>Hạn Thanh Toán</th>
                      <th>Trạng Thái</th>
                      <th style={{ textAlign: "right" }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-8 text-stone-400 text-xs">
                          {loadingData.bills ? "Đang tải dữ liệu hóa đơn..." : "Chưa có hóa đơn nào được tạo cho căn hộ này."}
                        </td>
                      </tr>
                    ) : (
                      bills.map((b) => (
                        <tr key={b.id}>
                          <td>
                            <div className="font-semibold font-mono text-stone-900 text-xs">
                              {b.invoiceCode || `HD-${b.id}`}
                            </div>
                          </td>
                          <td>
                            <span className="text-xs text-stone-700 font-medium">
                              {b.billingMonth ? `Tháng ${new Date(b.billingMonth).toLocaleDateString("vi-VN", { month: "2-digit", year: "numeric" })}` : "Kỳ phí"}
                            </span>
                          </td>
                          <td>
                            <div className="text-xs text-stone-600 space-y-0.5">
                              {Number(b.serviceFee) > 0 && <div>• Phí dịch vụ: <strong>{Number(b.serviceFee).toLocaleString("vi-VN")} ₫</strong></div>}
                              {Number(b.electricityFee) > 0 && <div>• Tiền điện: <strong>{Number(b.electricityFee).toLocaleString("vi-VN")} ₫</strong></div>}
                              {Number(b.waterFee) > 0 && <div>• Tiền nước: <strong>{Number(b.waterFee).toLocaleString("vi-VN")} ₫</strong></div>}
                              {Number(b.parkingFee) > 0 && <div>• Phí gửi xe: <strong>{Number(b.parkingFee).toLocaleString("vi-VN")} ₫</strong></div>}
                              {Number(b.facilityFee) > 0 && <div>• Phí tiện ích: <strong>{Number(b.facilityFee).toLocaleString("vi-VN")} ₫</strong></div>}
                              {Number(b.otherFee) > 0 && <div>• Phí khác: <strong>{Number(b.otherFee).toLocaleString("vi-VN")} ₫</strong></div>}
                            </div>
                          </td>
                          <td>
                            <span className="font-bold text-sm text-stone-900 font-mono">
                              {Number(b.totalAmount || 0).toLocaleString("vi-VN")} ₫
                            </span>
                          </td>
                          <td>
                            <span className="text-xs text-stone-500">
                              {b.dueDate ? new Date(b.dueDate).toLocaleDateString("vi-VN") : "--"}
                            </span>
                          </td>
                          <td>
                            {b.status === "PAID" ? (
                              <span className="status-pill success">Đã thanh toán</span>
                            ) : b.status === "OVERDUE" ? (
                              <span className="status-pill danger">Quá hạn</span>
                            ) : (
                              <span className="status-pill warning">Chờ thanh toán</span>
                            )}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {b.status !== "PAID" ? (
                              <button
                                type="button"
                                className="btn-brand-primary text-xs py-1.5 px-3"
                                onClick={() => handleOpenPay(b)}
                              >
                                <CreditCard size={13} /> Thanh Toán
                              </button>
                            ) : (
                              <span className="text-xs text-emerald-600 font-medium flex items-center justify-end gap-1">
                                <CheckCircle2 size={13} /> Hoàn tất
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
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
                <div className="dash-actions-row">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={fetchRequests}
                    disabled={loadingData.requests}
                  >
                    <RefreshCw size={14} className={loadingData.requests ? "animate-spin" : ""} /> Làm Mới
                  </button>
                  {selectedApartment?.canManage ? (
                    <button
                      type="button"
                      className="btn-brand-primary"
                      onClick={() => setShowRequestModal(true)}
                    >
                      <Wrench size={14} /> Tạo Phản Ánh Mới
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary opacity-60 cursor-not-allowed"
                      title="Căn hộ đang cho thuê. Quyền gửi phản ánh thuộc về người thuê căn hộ."
                      onClick={() => toast.warning("Căn hộ này đang cho thuê. Quyền gửi phản ánh thuộc về người thuê căn hộ.")}
                    >
                      <Wrench size={14} /> Tạo Phản Ánh (Đang cho thuê)
                    </button>
                  )}
                </div>
              </div>

              <div className="data-table-responsive">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Mã Yêu Cầu</th>
                      <th>Tiêu Đề & Nội Dung</th>
                      <th>Danh Mục</th>
                      <th>Mức Độ Ưu Tiên</th>
                      <th>Ngày Gửi</th>
                      <th>Trạng Thái</th>
                      <th style={{ textAlign: "right" }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-8 text-stone-400 text-xs">
                          {loadingData.requests ? "Đang tải danh sách yêu cầu..." : "Bạn chưa gửi yêu cầu kỹ thuật nào."}
                        </td>
                      </tr>
                    ) : (
                      requests.map((r) => {
                        const pri = formatMaintenancePriority(r.priority);
                        return (
                          <tr key={r.id}>
                            <td>
                              <span className="font-mono text-xs font-semibold bg-stone-100 px-2 py-0.5 rounded text-stone-800">
                                REQ-{r.id}
                              </span>
                            </td>
                            <td>
                              <div className="font-semibold text-stone-900 text-sm">{r.title}</div>
                              {r.description && (
                                <div className="text-xs text-stone-500 mt-0.5 line-clamp-2">{r.description}</div>
                              )}
                            </td>
                            <td>
                              <span className="text-xs text-stone-600 font-medium">
                                {formatMaintenanceCategory(r.category)}
                              </span>
                            </td>
                            <td>
                              <span className={`status-pill ${pri.pill}`}>{pri.label}</span>
                            </td>
                            <td>
                              <span className="text-xs text-stone-500">
                                {r.createdAt ? new Date(r.createdAt).toLocaleDateString("vi-VN") : "--"}
                              </span>
                            </td>
                            <td>
                              {formatMaintenanceStatus(r.status)}
                            </td>
                            <td style={{ textAlign: "right" }}>
                              {r.status === "PENDING" && (
                                <button
                                  type="button"
                                  className="text-xs text-rose-600 hover:text-rose-800 hover:underline font-medium"
                                  onClick={() => handleCancelRequest(r.id)}
                                >
                                  Hủy yêu cầu
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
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
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleMarkReadAll}
                  >
                    Đánh Dấu Đã Đọc Tất Cả
                  </button>
                )}
              </div>

              {notices.length === 0 ? (
                <div className="surface-box p-12 text-center text-stone-400 text-xs">
                  {loadingData.notices ? "Đang tải thông báo..." : "Hiện chưa có thông báo nào từ Ban Quản Lý."}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {notices.map((n) => (
                    <div
                      key={n.id}
                      className={`surface-box p-5 flex flex-col justify-between cursor-pointer hover:border-stone-300 transition ${!n.isRead ? "border-blue-300 bg-blue-50/20" : ""}`}
                      onClick={() => handleOpenNotice(n)}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className={`status-pill ${!n.isRead ? "info" : ""}`}>
                            {n.notificationType || "Thông báo chung"}
                          </span>
                          <span className="text-xs text-stone-400">
                            {n.createdAt ? new Date(n.createdAt).toLocaleDateString("vi-VN") : ""}
                          </span>
                        </div>
                        <h4 className="font-bold text-base text-stone-900 mb-2 leading-snug">{n.title}</h4>
                        <p className="text-xs text-stone-600 leading-relaxed line-clamp-3">{n.content}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-400">
                        <span>Trạng thái: <strong>{n.isRead ? "Đã xem" : "Chưa xem"}</strong></span>
                        <span className="text-blue-600 font-medium hover:underline">Chi tiết &rarr;</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB THÀNH VIÊN CĂN HỘ ================= */}
          {activeMenu === "Thành viên căn hộ" && (
            <div className="table-section-card">
              <div className="dash-hero-banner mb-0 border-b border-stone-200 rounded-none bg-transparent">
                <div>
                  <h2 className="dash-heading-title">Danh Sách Thành Viên Trong Căn Hộ</h2>
                  <p className="dash-heading-subtitle">
                    Hồ sơ nhân khẩu đã đăng ký thường trú/tạm trú tại căn hộ {displayApartmentCode}.
                  </p>
                </div>
              </div>

              <div className="data-table-responsive">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Họ Và Tên</th>
                      <th>Số Điện Thoại</th>
                      <th>Số CCCD / CMND</th>
                      <th>Email</th>
                      <th>Trạng Thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {familyMembers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-stone-400 text-xs">
                          {loadingData.members
                            ? "Đang tải dữ liệu thành viên..."
                            : apartmentId
                            ? "Căn hộ chưa có thành viên nào được đăng ký trong danh sách nhân khẩu."
                            : "Tài khoản của bạn chưa được liên kết với căn hộ cụ thể để hiển thị danh sách thành viên."}
                        </td>
                      </tr>
                    ) : (
                      familyMembers.map((m, idx) => (
                        <tr key={m.id || idx}>
                          <td>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center font-bold text-xs text-stone-900">
                                {m.fullName ? m.fullName.substring(0, 2).toUpperCase() : "CD"}
                              </div>
                              <span className="resident-name-title">{m.fullName}</span>
                            </div>
                          </td>
                          <td>
                            <span className="text-xs text-stone-600 font-mono">{m.phone || "--"}</span>
                          </td>
                          <td>
                            <span className="text-xs text-stone-600 font-mono">{m.citizenId || "--"}</span>
                          </td>
                          <td>
                            <span className="text-xs text-stone-600">{m.email || "--"}</span>
                          </td>
                          <td>
                            <span className="status-pill success">
                              {m.status || "Hợp lệ"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= TAB THẺ XE & RA VÀO ================= */}
          {activeMenu === "Thẻ xe & Ra vào" && (
            <ResidentVehicleList
              apartmentCode={displayApartmentCode}
              residentName={displayName}
              buildingName={displayBuildingName}
              canManage={selectedApartment ? selectedApartment.canManage : true}
            />
          )}

          {/* ================= TAB ĐẶT CHỖ TIỆN ÍCH ================= */}
          {activeMenu === "Đặt chỗ tiện ích" && (
            <ResidentFacilityBooking
              apartmentCode={displayApartmentCode}
              residentName={displayName}
            />
          )}
        </main>
      </div>

      {/* ================= MODAL THANH TOÁN VIETQR ================= */}
      {showPayModal && selectedBillForPay && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <QrCode size={18} className="text-stone-800" />
                <h3 className="font-semibold text-base text-stone-900">Thanh Toán Hóa Đơn Trực Tuyến</h3>
              </div>
              <button type="button" className="table-action-btn" onClick={() => setShowPayModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body text-center">
              <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl mb-4 text-left">
                <div className="text-xs text-stone-500">Hóa đơn cần thanh toán:</div>
                <div className="font-bold text-stone-900 text-sm">
                  {selectedBillForPay.invoiceCode || `HD-${selectedBillForPay.id}`} - Căn hộ {displayApartmentCode}
                </div>
                <div className="text-xl font-bold text-stone-900 font-mono mt-1">
                  {Number(selectedBillForPay.totalAmount || 0).toLocaleString("vi-VN")} ₫
                </div>
              </div>

              {loadingQr ? (
                <div className="py-12 text-center text-xs text-stone-400">
                  <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-stone-600" />
                  Đang khởi tạo mã VietQR từ hệ thống ngân hàng...
                </div>
              ) : qrPaymentData ? (
                <div className="space-y-4">
                  {/* Ảnh QR ngân hàng thực tế */}
                  <div className="p-3 bg-white border border-stone-200 rounded-2xl inline-block shadow-sm">
                    {qrPaymentData.qrCode ? (
                      <img
                        src={qrPaymentData.qrCode}
                        alt="VietQR Payment"
                        className="w-56 h-auto mx-auto rounded-xl"
                      />
                    ) : (
                      <div className="w-52 h-52 flex items-center justify-center text-xs text-stone-400">
                        Không có hình ảnh QR
                      </div>
                    )}
                  </div>

                  {/* Thông tin chuyển khoản sao chép */}
                  <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-left text-xs space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-stone-500">Ngân hàng:</span>
                      <strong className="text-stone-900">{qrPaymentData.bankCode}</strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-stone-500">Số tài khoản:</span>
                      <strong className="font-mono text-stone-900 text-sm flex items-center gap-1.5">
                        {qrPaymentData.accountNumber}
                        <button
                          type="button"
                          className="text-blue-600 hover:text-blue-800"
                          title="Sao chép số tài khoản"
                          onClick={() => {
                            navigator.clipboard.writeText(qrPaymentData.accountNumber);
                            toast.success("Đã chép số tài khoản!");
                          }}
                        >
                          <Copy size={13} />
                        </button>
                      </strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-stone-500">Tên người thụ hưởng:</span>
                      <strong className="text-stone-900">{qrPaymentData.accountName}</strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-stone-500">Nội dung chuyển khoản:</span>
                      <strong className="font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-xs flex items-center gap-1.5">
                        {qrPaymentData.transferContent}
                        <button
                          type="button"
                          className="text-blue-600 hover:text-blue-800"
                          title="Sao chép nội dung chuyển khoản"
                          onClick={() => {
                            navigator.clipboard.writeText(qrPaymentData.transferContent);
                            toast.success("Đã chép nội dung chuyển khoản!");
                          }}
                        >
                          <Copy size={13} />
                        </button>
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-rose-500">
                  Không thể lấy thông tin thanh toán VietQR cho hóa đơn này. Vui lòng thanh toán trực tiếp tại quầy Lễ tân.
                </div>
              )}

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-left text-xs text-amber-800 flex items-start gap-2 mt-3">
                <ShieldCheck size={16} className="text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <strong>Quy trình đối soát:</strong> Sau khi quý cư dân quét mã và chuyển khoản thành công với đúng cú pháp trên, Ban Quản Lý sẽ kiểm tra sao kê ngân hàng và xác nhận hóa đơn chuyển sang <em>Đã thanh toán</em>.
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn-brand-primary w-full justify-center flex items-center gap-2"
                onClick={() => {
                  toast.success(
                    "Đã ghi nhận thông tin chuyển khoản! Ban Quản Lý sẽ đối soát sao kê và xác nhận thanh toán cho bạn."
                  );
                  setShowPayModal(false);
                  if (apartmentId) fetchApartmentData(apartmentId);
                }}
              >
                <CheckCircle2 size={16} />
                Tôi Đã Hoàn Tất Chuyển Khoản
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
              <div className="modal-body space-y-4">
                <div className="form-field-group">
                  <label>Tiêu Đề Yêu Cầu <span className="text-rose-500">*</span></label>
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
                      <option value="WATER">Kỹ thuật nước</option>
                      <option value="ELECTRICITY">Kỹ thuật điện</option>
                      <option value="AIR_CONDITIONER">Điều hòa & Thông gió</option>
                      <option value="INTERNET">Mạng & Internet</option>
                      <option value="DOOR_LOCK">Khóa cửa & Thẻ</option>
                      <option value="OTHER">Phản ánh khác</option>
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label>Mức Độ Ưu Tiên</label>
                    <select
                      className="form-control-input"
                      value={requestForm.priority}
                      onChange={(e) => setRequestForm({ ...requestForm, priority: e.target.value })}
                    >
                      <option value="LOW">Thấp</option>
                      <option value="MEDIUM">Bình thường</option>
                      <option value="HIGH">Ưu tiên</option>
                      <option value="URGENT">Khẩn cấp (Cần xử lý gấp)</option>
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
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowRequestModal(false)}
                  disabled={submittingRequest}
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="btn-brand-primary"
                  disabled={submittingRequest || !requestForm.title.trim()}
                >
                  <Send size={14} /> {submittingRequest ? "Đang gửi..." : "Gửi Đến Ban Quản Lý"}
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
                <span className="status-pill info">{showDetailModal.notificationType || "Thông báo"}</span>
                <span className="text-xs text-stone-400">
                  {showDetailModal.createdAt ? new Date(showDetailModal.createdAt).toLocaleDateString("vi-VN") : ""}
                </span>
              </div>
              <h4 className="font-bold text-base text-stone-900 mb-3">{showDetailModal.title}</h4>
              <p className="text-xs text-stone-700 leading-relaxed whitespace-pre-line">{showDetailModal.content}</p>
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
