import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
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
  Info,
  Key,
  Check,
  Maximize2,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import "../../assets/css/AdminDashboard.css";
import { doLogout, getAuthUser } from "../../utils/auth";
import { getApartmentUserRole } from "../../utils/apartmentRole";
import { toast } from "react-toastify";
import ResidentVehicleList from "../../components/vehicles/ResidentVehicleList";
import ResidentFacilityBooking from "../../components/facilities/ResidentFacilityBooking";
import ResidentVisitorList from "../../components/visitors/ResidentVisitorList";
import AccountProfileView from "../../components/common/AccountProfileView";
import NotificationBellPopover from "../../components/common/NotificationBellPopover";
import ResidentNoticesView from "../../components/common/ResidentNoticesView";
import NoticeDetailModal from "../../components/common/NoticeDetailModal";
import NoticeTable from "../../components/common/NoticeTable";
import ConfirmModal from "../../components/common/ConfirmModal";
import ResidentApartmentsView from "../../components/apartments/ResidentApartmentsView";
import ResidentPaymentQrModal from "../../components/finance/ResidentPaymentQrModal";
import InvoiceDetailModal from "../../components/finance/InvoiceDetailModal";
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
  const [showAptDropdown, setShowAptDropdown] = useState(false);
  const aptDropdownRef = useRef(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedBillForPay, setSelectedBillForPay] = useState(null);
  const [detailInvoice, setDetailInvoice] = useState(null);
  const [qrPaymentData, setQrPaymentData] = useState(null);
  const [loadingQr, setLoadingQr] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(null);
  const [cancelRequestId, setCancelRequestId] = useState(null);
  const [cancellingRequest, setCancellingRequest] = useState(false);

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
        setLoadingData((prev) => ({ ...prev, profile: false }));
        return;
      }
    } catch {
      // Nếu chưa có hồ sơ cư dân thì fallback về userApi
    }

    try {
      const res = await userApi.getMyProfile();
      const data = res?.data?.data || res?.data;
      if (data) {
        setUserProfile(data);
      }
    } catch (err) {
      console.warn("Không thể tải thông tin profile người dùng:", err);
    } finally {
      setLoadingData((prev) => ({ ...prev, profile: false }));
    }
  }, []);

  // 2. Tải danh sách căn hộ cư dân sở hữu / cư trú từ Backend
  const fetchMyApartments = useCallback(async () => {
    setLoadingApartments(true);
    try {
      const res = await apartmentApi.getMyApartments();
      const rawList = res?.data?.data || res?.data || [];
      if (Array.isArray(rawList) && rawList.length > 0) {
        // Chuẩn hóa dữ liệu căn hộ: đồng bộ tuyệt đối giữa trạng thái admin và cư dân
        const list = rawList.map((apt) => {
          const isOwnerOccupied = apt.status === "OWNER_OCCUPIED";
          const isResiding = apt.roleType === "RESIDING";
          const isLiving = Boolean(
            apt.isLivingHere ??
            apt.livingHere ??
            isOwnerOccupied ??
            isResiding
          );
          const canManage = Boolean(
            apt.canManage ?? isLiving ?? isOwnerOccupied
          );
          return {
            ...apt,
            isLivingHere: isLiving,
            livingHere: isLiving,
            canManage: canManage,
          };
        });

        setMyApartments(list);
        setSelectedApartment((prev) => {
          if (prev) {
            const found = list.find((a) => a.apartmentId === prev.apartmentId);
            if (found) return found;
          }
          // Ưu tiên chọn căn hộ đang ở (isLivingHere == true hoặc OWNER_OCCUPIED), fallback căn đầu tiên
          const defaultApt = list.find((a) => a.isLivingHere || a.status === "OWNER_OCCUPIED") || list[0];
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

  // Đóng dropdown chọn căn hộ khi nhấn Escape hoặc click ra ngoài
  useEffect(() => {
    if (!showAptDropdown) return;
    const handleOutside = (e) => {
      if (aptDropdownRef.current && !aptDropdownRef.current.contains(e.target)) {
        setShowAptDropdown(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setShowAptDropdown(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [showAptDropdown]);

  // Chuyển đổi căn hộ đang xem
  const handleSwitchApartment = (targetAptId) => {
    const target = myApartments.find((a) => a.apartmentId === Number(targetAptId));
    if (target) {
      setSelectedApartment(target);
      setApartmentId(target.apartmentId);
      setApartmentCode(target.apartmentCode || "");
      const { headerTag } = getApartmentUserRole(target);
      toast.info(`Đã chuyển sang xem căn hộ ${target.apartmentCode} (${headerTag})`);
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
      const rawList = res?.data?.data || res?.data || [];
      const list = Array.isArray(rawList) ? rawList : [];
      const sortedRequests = [...list].sort((a, b) => {
        const dateB = new Date(b.createdAt || b.requestDate || 0).getTime();
        const dateA = new Date(a.createdAt || a.requestDate || 0).getTime();
        if (dateB !== dateA) return dateB - dateA;
        return (b.id || 0) - (a.id || 0);
      });
      setRequests(sortedRequests);

      // Dự phòng nếu chưa có apartmentId
      if (sortedRequests.length > 0 && sortedRequests[0].apartmentId) {
        setApartmentId((prev) => prev || sortedRequests[0].apartmentId);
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
        const sortedNotices = [...list].sort((a, b) => {
          const dateB = new Date(b.createdAt || 0).getTime();
          const dateA = new Date(a.createdAt || 0).getTime();
          if (dateB !== dateA) return dateB - dateA;
          return (b.id || 0) - (a.id || 0);
        });
        setNotices(sortedNotices);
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
      const rawList = res?.data?.data || res?.data || [];
      const list = Array.isArray(rawList) ? rawList : [];
      const sortedBills = [...list]
        .sort((a, b) => {
          const dateB = new Date(b.billingMonth || b.createdAt || 0).getTime();
          const dateA = new Date(a.billingMonth || a.createdAt || 0).getTime();
          if (dateB !== dateA) return dateB - dateA;
          return (b.id || 0) - (a.id || 0);
        })
        .map((bill) => {
          const service = Number(bill.serviceFee ?? 0);
          const parking = Number(bill.parkingFee ?? 0);
          const facility = Number(bill.facilityFee ?? 0);
          const other = Number(bill.otherFee ?? 0);
          const calculatedTotal = service + parking + facility + other;
          return {
            ...bill,
            electricityFee: 0,
            waterFee: 0,
            totalAmount:
              calculatedTotal > 0
                ? calculatedTotal
                : Number(bill.totalAmount ?? 0),
          };
        });
      setBills(sortedBills);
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
    const interval = setInterval(fetchNotices, 20000);
    return () => clearInterval(interval);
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

  // Mở modal xem chi tiết hóa đơn (cư dân chỉ xem + chuyển sang quét VietQR)
  const handleOpenInvoiceDetail = (bill) => {
    if (!bill) return;
    const monthDisplay = bill.billingMonth
      ? new Date(bill.billingMonth).toLocaleDateString("vi-VN", {
          month: "2-digit",
          year: "numeric",
        })
      : "";
    setDetailInvoice({
      ...bill,
      apartmentId: bill.apartmentId || apartmentId,
      apartmentCode: bill.apartmentCode || displayApartmentCode,
      buildingName: bill.buildingName || displayBuildingName,
      residentName: bill.residentName || displayName,
      month: monthDisplay,
      dueDate: bill.dueDate
        ? new Date(bill.dueDate).toLocaleDateString("vi-VN")
        : "--",
    });
  };

  const renderInvoiceStatusBadge = (status) => {
    if (status === "PAID") {
      return <span className="status-pill success">Đã thanh toán</span>;
    }
    if (status === "OVERDUE") {
      return <span className="status-pill danger">Quá hạn</span>;
    }
    return <span className="status-pill warning">Chờ thanh toán</span>;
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
  const handleCancelRequest = (id) => {
    setCancelRequestId(id);
  };

  const handleConfirmCancelRequest = async () => {
    if (!cancelRequestId) return;
    setCancellingRequest(true);
    try {
      await maintenanceApi.cancel(cancelRequestId);
      toast.success("Đã hủy yêu cầu sửa chữa!");
      setCancelRequestId(null);
      fetchRequests();
    } catch (err) {
      console.error("Lỗi hủy yêu cầu:", err);
      toast.error(err.response?.data?.message || "Không thể hủy yêu cầu");
    } finally {
      setCancellingRequest(false);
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
        {
          label: "Khách đến thăm",
          icon: QrCode,
          badge: null,
        },
        { label: "Đặt chỗ tiện ích", icon: Sparkles, badge: null },
        { label: "Hồ sơ & Mật khẩu", icon: Key, badge: null },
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
                    onClick={() => {
                      if (
                        localStorage.getItem("mustChangePassword") === "true" &&
                        item.label !== "Hồ sơ & Mật khẩu"
                      ) {
                        toast.warning("Vui lòng đổi mật khẩu lần đầu trước khi sử dụng hệ thống!");
                        return;
                      }
                      setActiveMenu(item.label);
                    }}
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
          <div
            className="admin-user-card cursor-pointer hover:bg-stone-100/80 transition-colors rounded-xl"
            onClick={() => setActiveMenu("Hồ sơ & Mật khẩu")}
            title="Xem hồ sơ cá nhân & Đổi mật khẩu"
          >
            <div className="user-avatar-circle bg-blue-600 text-white">
              {displayName.substring(0, 2).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="user-text-details">
                <span className="user-display-name">{displayName}</span>
                <span className="user-role-tag">Cư Dân • Hồ sơ & Mật khẩu</span>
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

            <div className="resident-header-apt-strip">
              {/* 1. Bộ chọn căn hộ */}
              <div className="header-apt-dropdown-wrap" ref={aptDropdownRef}>
                {myApartments.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => setShowAptDropdown((prev) => !prev)}
                    aria-expanded={showAptDropdown}
                    aria-label="Chọn căn hộ đang thao tác"
                    className={`header-apt-trigger ${showAptDropdown ? "open" : ""}`}
                  >
                    <Building2 size={15} className="text-stone-500 shrink-0" />
                    <span className="font-bold text-stone-900">{displayApartmentCode}</span>
                    <span className="text-stone-300">•</span>
                    <span className="text-stone-600 font-medium">{displayBuildingName}</span>
                    <ChevronDown
                      size={14}
                      className={`text-stone-400 transition-transform duration-150 shrink-0 ${
                        showAptDropdown ? "rotate-180 text-stone-900" : ""
                      }`}
                    />
                  </button>
                ) : (
                  <div className="header-apt-trigger" style={{ cursor: "default" }}>
                    <Building2 size={15} className="text-stone-500 shrink-0" />
                    <span className="font-bold text-stone-900">{displayApartmentCode}</span>
                    <span className="text-stone-300">•</span>
                    <span className="text-stone-600 font-medium">{displayBuildingName}</span>
                  </div>
                )}

                {showAptDropdown && myApartments.length > 1 && (
                  <div className="header-apt-menu" role="listbox">
                    <div className="header-apt-menu-title">
                      Chọn căn hộ ({myApartments.length})
                    </div>
                    {myApartments.map((apt) => {
                      const isActive =
                        apt.apartmentId === (selectedApartment?.apartmentId || apartmentId);
                      const roleInfo = getApartmentUserRole(apt);

                      return (
                        <button
                          key={apt.apartmentId}
                          type="button"
                          onClick={() => {
                            handleSwitchApartment(apt.apartmentId);
                            setShowAptDropdown(false);
                          }}
                          className={`header-apt-option ${isActive ? "selected" : ""}`}
                        >
                          <div className="flex items-center gap-2 text-xs min-w-0">
                            <span className="font-bold text-stone-900">{apt.apartmentCode}</span>
                            <span className="text-stone-300">•</span>
                            <span className="text-stone-600 truncate">
                              {apt.buildingName || "Tòa nhà"}
                            </span>
                            {apt.area && (
                              <>
                                <span className="text-stone-300">•</span>
                                <span className="font-mono text-stone-500 tabular-nums">
                                  {apt.area} m²
                                </span>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`status-pill ${
                                roleInfo.isRentedOutView ? "warning" : "success"
                              }`}
                            >
                              {roleInfo.headerTag}
                            </span>
                            {isActive && <Check size={14} className="text-blue-600 shrink-0" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Diện tích (nằm ngang tách biệt, cùng chiều cao 36px) */}
              {(selectedApartment?.area || apartmentInfo?.area) && (
                <div className="header-apt-chip hide-mobile">
                  <Maximize2 size={13} className="text-stone-400 shrink-0" />
                  <span>{selectedApartment?.area || apartmentInfo?.area} m²</span>
                </div>
              )}

              {/* 3. Trạng thái cư trú (nằm ngang tách biệt, cùng chiều cao 36px) */}
              {selectedApartment && (() => {
                const selectedRoleInfo = getApartmentUserRole(selectedApartment);
                return (
                  <div
                    className={`header-apt-chip hide-mobile ${
                      selectedRoleInfo.isRentedOutView ? "status-rented" : "status-active"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        selectedRoleInfo.isRentedOutView ? "bg-amber-600" : "bg-emerald-600"
                      }`}
                    />
                    <span>{selectedRoleInfo.headerTag}</span>
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="header-right-cluster">
            {/* Nút Chuông Thông Báo */}
            <NotificationBellPopover
              notifications={notices}
              unreadCount={unreadCount}
              isOpen={showNotifications}
              onToggle={() => {
                setShowNotifications(!showNotifications);
                if (!showNotifications) fetchNotices();
              }}
              onClose={() => setShowNotifications(false)}
              onOpenNotification={(n) => {
                handleOpenNotice(n);
                setShowNotifications(false);
              }}
              onMarkReadAll={handleMarkReadAll}
              buttonTitle="Thông báo từ Ban Quản Lý"
              ariaLabel="Mở danh sách thông báo cư dân"
            />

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
          {selectedApartment && selectedApartment.status === "RENTED" && !selectedApartment.isLivingHere && !selectedApartment.canManage && (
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
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setActiveMenu("Khách đến thăm")}
                  >
                    <QrCode size={14} /> Cấp Thẻ Khách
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

              {/* Layout bảng ngang: Hóa đơn mới nhất & Thông báo từ BQL */}
              <div className="space-y-5 mt-5">
                {/* Khối 1: Hóa đơn mới nhất dạng bảng ngang */}
                <div className="surface-box overflow-hidden" style={{ padding: 0 }}>
                  <div
                    className="surface-box-header"
                    style={{
                      padding: "14px 18px",
                      marginBottom: 0,
                      borderBottom: "1px solid var(--ad-border)",
                    }}
                  >
                    <div className="box-title-group">
                      <h3>Hóa Đơn Dịch Vụ Mới Nhất</h3>
                      <p>Danh sách các kỳ phí sinh hoạt, phí dịch vụ quản lý và gửi xe</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {unpaidBills.length > 0 ? (
                        <span className="status-pill warning">
                          {unpaidBills.length} Chờ thanh toán
                        </span>
                      ) : (
                        <span className="status-pill success">Đã thanh toán đủ</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveMenu("Hóa đơn & Thanh toán")}
                        className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                      >
                        Xem tất cả <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>

                  {bills.length === 0 ? (
                    <div className="p-8 text-center text-xs text-stone-500">
                      {loadingData.bills
                        ? "Đang tải dữ liệu hóa đơn..."
                        : "Hiện chưa có hóa đơn nào được phát hành cho căn hộ này."}
                    </div>
                  ) : (
                    <div className="data-table-responsive">
                      <table className="modern-table">
                        <thead>
                          <tr>
                            <th>Mã Hóa Đơn</th>
                            <th>Chi Tiết Khoản Phí</th>
                            <th>Tổng Tiền</th>
                            <th>Trạng Thái</th>
                            <th style={{ textAlign: "right" }}>Thao Tác</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bills.slice(0, 5).map((b) => {
                            const feeParts = [];
                            if (Number(b.serviceFee) > 0) {
                              feeParts.push(`Dịch vụ: ${Number(b.serviceFee).toLocaleString("vi-VN")} ₫`);
                            }
                            if (Number(b.parkingFee) > 0) {
                              feeParts.push(`Gửi xe: ${Number(b.parkingFee).toLocaleString("vi-VN")} ₫`);
                            }
                            if (Number(b.facilityFee) > 0) {
                              feeParts.push(`Tiện ích: ${Number(b.facilityFee).toLocaleString("vi-VN")} ₫`);
                            }
                            if (Number(b.otherFee) > 0) {
                              feeParts.push(`Khác: ${Number(b.otherFee).toLocaleString("vi-VN")} ₫`);
                            }

                            return (
                              <tr
                                key={b.id}
                                onClick={() => handleOpenInvoiceDetail(b)}
                                style={{ cursor: "pointer" }}
                              >
                                <td className="whitespace-nowrap">
                                  <div className="font-semibold font-mono text-stone-900 text-xs tabular-nums">
                                    {b.invoiceCode || `HD-${b.id}`}
                                  </div>
                                  <div className="resident-sub-info">
                                    {b.billingMonth
                                      ? `Tháng ${new Date(b.billingMonth).toLocaleDateString("vi-VN", {
                                          month: "2-digit",
                                          year: "numeric",
                                        })}`
                                      : "Kỳ phí"}
                                  </div>
                                </td>
                                <td>
                                  <div className="text-xs text-stone-600 leading-relaxed max-w-[240px]">
                                    {feeParts.length > 0 ? feeParts.join(" • ") : "Phí quản lý căn hộ"}
                                  </div>
                                </td>
                                <td className="whitespace-nowrap">
                                  <div className="font-bold text-sm text-stone-900 font-mono tabular-nums">
                                    {Number(b.totalAmount || 0).toLocaleString("vi-VN")} ₫
                                  </div>
                                  <div className="resident-sub-info tabular-nums">
                                    Hạn: {b.dueDate ? new Date(b.dueDate).toLocaleDateString("vi-VN") : "--"}
                                  </div>
                                </td>
                                <td className="whitespace-nowrap">
                                  {renderInvoiceStatusBadge(b.status)}
                                </td>
                                <td className="whitespace-nowrap" style={{ textAlign: "right" }}>
                                  {b.status !== "PAID" ? (
                                    <button
                                      type="button"
                                      className="btn-brand-primary text-xs"
                                      style={{ padding: "5px 11px", fontSize: 12 }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenPay(b);
                                      }}
                                    >
                                      <CreditCard size={13} /> Thanh Toán
                                    </button>
                                  ) : (
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: "5px",
                                        padding: "5px 11px",
                                        borderRadius: "8px",
                                        backgroundColor: "#ecfdf5",
                                        border: "1px solid #a7f3d0",
                                        color: "#047857",
                                        fontSize: "12px",
                                        fontWeight: 600,
                                        lineHeight: 1.2,
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      <CheckCircle2 size={13} style={{ flexShrink: 0 }} />
                                      <span>Hoàn tất</span>
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Khối 2: Thông báo từ Ban Quản Lý dạng bảng ngang */}
                <div className="surface-box overflow-hidden" style={{ padding: 0 }}>
                  <div
                    className="surface-box-header"
                    style={{ padding: "14px 18px", marginBottom: 0, borderBottom: "1px solid var(--ad-border)" }}
                  >
                    <div className="box-title-group">
                      <h3>Thông Báo Từ BQL</h3>
                      <p>Cập nhật mới nhất từ Ban Quản Lý tòa nhà</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {unreadCount > 0 && (
                        <span className="status-pill info">{unreadCount} Chưa đọc</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveMenu("Thông báo từ BQL")}
                        className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                      >
                        Xem tất cả <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>

                  {notices.length === 0 ? (
                    <div className="p-8 text-center text-xs text-stone-400">
                      Chưa có thông báo mới từ Ban Quản Lý
                    </div>
                  ) : (
                    <NoticeTable notices={notices.slice(0, 5)} onOpenNotice={handleOpenNotice} />
                  )}
                </div>
              </div>
            </>
          )}

          {/* ================= TAB CĂN HỘ CỦA TÔI ================= */}
          {activeMenu === "Căn hộ của tôi" && (
            <ResidentApartmentsView
              myApartments={myApartments}
              selectedApartment={selectedApartment}
              loading={loadingApartments}
              onRefresh={fetchMyApartments}
              onSwitchApartment={handleSwitchApartment}
            />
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
                        <tr
                          key={b.id}
                          onClick={() => handleOpenInvoiceDetail(b)}
                          style={{ cursor: "pointer" }}
                        >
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
                            {renderInvoiceStatusBadge(b.status)}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {b.status !== "PAID" ? (
                              <button
                                type="button"
                                className="btn-brand-primary text-xs py-1.5 px-3"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenPay(b);
                                }}
                              >
                                <CreditCard size={13} /> Thanh Toán
                              </button>
                            ) : (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  gap: "5px",
                                  padding: "5px 11px",
                                  borderRadius: "8px",
                                  backgroundColor: "#ecfdf5",
                                  border: "1px solid #a7f3d0",
                                  color: "#047857",
                                  fontSize: "12px",
                                  fontWeight: 600,
                                  lineHeight: 1.2,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                <CheckCircle2 size={13} style={{ flexShrink: 0 }} />
                                <span>Hoàn tất</span>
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
            <ResidentNoticesView
              notices={notices}
              unreadCount={unreadCount}
              loading={loadingData.notices}
              onOpenNotice={handleOpenNotice}
              onMarkReadAll={handleMarkReadAll}
              onRefresh={fetchNotices}
            />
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
              apartmentId={selectedApartment?.apartmentId || apartmentId}
              apartmentCode={displayApartmentCode}
              residentName={displayName}
              buildingName={displayBuildingName}
              canManage={selectedApartment ? selectedApartment.canManage : true}
            />
          )}

          {/* ================= TAB KHÁCH ĐẾN THĂM (MÃ QR) ================= */}
          {activeMenu === "Khách đến thăm" && (
            <ResidentVisitorList
              apartmentCode={displayApartmentCode}
              residentName={displayName}
              buildingName={displayBuildingName}
              canManage={selectedApartment ? selectedApartment.canManage : true}
            />
          )}

          {/* ================= TAB ĐẶT CHỖ TIỆN ÍCH ================= */}
          {activeMenu === "Đặt chỗ tiện ích" && (
            <ResidentFacilityBooking
              apartmentId={selectedApartment?.apartmentId || apartmentId}
              apartmentCode={displayApartmentCode}
              residentName={displayName}
            />
          )}

          {/* ================= TAB HỒ SƠ & MẬT KHẨU ================= */}
          {activeMenu === "Hồ sơ & Mật khẩu" && (
            <AccountProfileView residentProfileData={userProfile} />
          )}
        </main>
      </div>

      {/* ================= MODAL THANH TOÁN VIETQR ================= */}
      <ResidentPaymentQrModal
        isOpen={Boolean(showPayModal && selectedBillForPay)}
        bill={selectedBillForPay}
        apartmentCode={displayApartmentCode}
        loading={loadingQr}
        qrData={qrPaymentData}
        onClose={() => setShowPayModal(false)}
        onConfirmTransferred={() => {
          toast.success(
            "Đã ghi nhận thông tin chuyển khoản! Ban Quản Lý sẽ đối soát sao kê và xác nhận thanh toán cho bạn."
          );
          setShowPayModal(false);
          if (apartmentId) fetchApartmentData(apartmentId);
        }}
      />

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

      {/* ================= MODAL XEM CHI TIẾT HÓA ĐƠN (CƯ DÂN) ================= */}
      <InvoiceDetailModal
        readOnly
        invoice={detailInvoice}
        onClose={() => setDetailInvoice(null)}
        getStatusBadge={renderInvoiceStatusBadge}
        onShowPaymentQR={() => {
          const target = detailInvoice;
          setDetailInvoice(null);
          if (target) {
            handleOpenPay(target);
          }
        }}
      />

      {/* ================= MODAL XEM CHI TIẾT THÔNG BÁO ================= */}
      <NoticeDetailModal
        notice={showDetailModal}
        onClose={() => setShowDetailModal(null)}
        onNavigateTab={(tab) => setActiveMenu(tab)}
      />

      {/* ================= MODAL XÁC NHẬN HỦY YÊU CẦU KỸ THUẬT ================= */}
      <ConfirmModal
        show={Boolean(cancelRequestId)}
        onClose={() => setCancelRequestId(null)}
        onConfirm={handleConfirmCancelRequest}
        loading={cancellingRequest}
        type="danger"
        title="Xác Nhận Hủy Yêu Cầu"
        message={`Bạn có chắc chắn muốn hủy yêu cầu sửa chữa #${cancelRequestId} này không?`}
        warningText="Yêu cầu đã hủy sẽ không được đội kỹ thuật tiếp nhận xử lý."
        confirmText="Đồng ý hủy"
        cancelText="Giữ lại"
      />
    </div>
  );
}

export default ResidentDashboard;
