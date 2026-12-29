import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Receipt,
  Edit2,
  Trash2,
  QrCode,
  X,
  Copy,
  Download,
  Check,
  ShieldCheck,
  FileSpreadsheet,
  Layers,
  BellRing,
} from "lucide-react";
import ApartmentPagination from "../../components/common/Pagination";
import InvoiceDetailModal from "../../components/finance/InvoiceDetailModal";
import InvoiceFormModal from "../../components/finance/InvoiceFormModal";
import InvoiceDeleteModal from "../../components/finance/InvoiceDeleteModal";
import ConfirmPaymentModal from "../../components/finance/ConfirmPaymentModal";
import BatchInvoiceModal from "../../components/finance/BatchInvoiceModal";
import invoiceApi from "../../api/invoiceApi";
import apartmentApi from "../../api/apartmentApi";
import buildingApi from "../../api/buildingApi";
import { toast } from "react-toastify";

function InvoiceList() {
  const [invoices, setInvoices] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Bộ lọc, tìm kiếm và phân trang
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBuilding, setFilterBuilding] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Modal Chi tiết hóa đơn
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Modal Tạo / Sửa hóa đơn
  const [showModal, setShowModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [formData, setFormData] = useState({
    apartmentId: "",
    apartmentCode: "",
    buildingName: "",
    residentName: "",
    phone: "",
    month: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`,
    managementFee: 0,
    vehicleFee: 0,
    facilityFee: 0,
    otherFee: 0,
    electricityFee: 0,
    waterFee: 0,
    dueDate: "2026-11-30",
    status: "UNPAID",
    description: "",
  });

  // Modal Xác nhận xóa
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Modal Thu phí / Xác nhận thanh toán
  const [paymentModalTarget, setPaymentModalTarget] = useState(null);

  // QR Modal
  const [qrModalData, setQrModalData] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [sendingReminders, setSendingReminders] = useState(false);

  // Modal Lập hóa đơn hàng loạt
  const [showBatchModal, setShowBatchModal] = useState(false);

  // Thống kê nhanh danh sách hóa đơn
  const stats = useMemo(() => {
    const list = Array.isArray(invoices) ? invoices : [];
    const totalCount = list.length;
    const paidCount = list.filter((i) => i.status === "PAID").length;
    const unpaidCount = list.filter((i) => i.status === "UNPAID").length;
    const overdueCount = list.filter((i) => i.status === "OVERDUE").length;

    // Đã thu: Cộng tổng tiền các hóa đơn PAID (100%)
    const totalRevenue = list.reduce((sum, i) => {
      const total = Number(i.totalAmount) || 0;
      if (i.status === "PAID") return sum + total;
      return sum;
    }, 0);

    // Còn phải thu: Các hóa đơn chưa thanh toán hoặc quá hạn
    const pendingRevenue = list.reduce((sum, i) => {
      if (i.status === "PAID") return sum;
      const total = Number(i.totalAmount) || 0;
      return sum + total;
    }, 0);

    return {
      totalCount,
      paidCount,
      unpaidCount,
      overdueCount,
      totalRevenue,
      pendingRevenue,
    };
  }, [invoices]);

  const fetchInvoices = useCallback(async () => {
    try {
      const res = await invoiceApi.getAll();
      const raw = res.data;
      const list = Array.isArray(raw)
        ? raw
        : raw?.result || raw?.data || raw?.content || [];
      setInvoices(list);
      setCurrentPage(0);
      return list;
    } catch (error) {
      console.error("Lỗi khi tải hóa đơn:", error);
      toast.error(
        error.response?.data?.message || "Không thể tải danh sách hóa đơn"
      );
      setInvoices([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Cập nhật lại số tiền hóa đơn sau khi thêm/hủy chi phí phát sinh trong chi tiết hóa đơn
  const handleExtraFeeChanged = useCallback(
    async (invoiceId, deltaAmount = 0) => {
      if (invoiceId && deltaAmount !== 0) {
        setSelectedInvoice((prev) => {
          if (!prev || prev.id !== invoiceId) return prev;
          const nextOther = Math.max(0, Number(prev.otherFee ?? 0) + Number(deltaAmount || 0));
          const service = Number(prev.serviceFee ?? prev.managementFee ?? 0);
          const parking = Number(prev.parkingFee ?? prev.vehicleFee ?? 0);
          const facility = Number(prev.facilityFee ?? 0);
          return {
            ...prev,
            otherFee: nextOther,
            totalAmount: service + parking + facility + nextOther,
          };
        });
      }

      const updatedList = await fetchInvoices();
      if (invoiceId) {
        const fresh = updatedList.find((inv) => inv.id === invoiceId);
        if (fresh) {
          setSelectedInvoice((prev) =>
            prev && prev.id === invoiceId
              ? {
                  ...prev,
                  ...fresh,
                  apartmentCode: prev.apartmentCode || fresh.apartmentCode,
                  buildingName: prev.buildingName || fresh.buildingName,
                  residentName: prev.residentName || fresh.residentName,
                  managementFee: Number(fresh.serviceFee ?? prev.managementFee ?? 0),
                  vehicleFee: Number(fresh.parkingFee ?? prev.vehicleFee ?? 0),
                  facilityFee: Number(fresh.facilityFee ?? prev.facilityFee ?? 0),
                  otherFee: Number(fresh.otherFee ?? 0),
                  month: prev.month,
                }
              : prev
          );
        }
      }
    },
    [fetchInvoices]
  );

  const fetchApartments = useCallback(async () => {
    try {
      const res = await apartmentApi.getAll({ size: 500 });
      const raw = res.data;
      const list = Array.isArray(raw)
        ? raw
        : raw?.result || raw?.data || raw?.content || [];
      setApartments(list);
    } catch (err) {
      console.error("Lỗi tải danh sách căn hộ:", err);
      setApartments([]);
    }
  }, []);

  const fetchBuildings = useCallback(async () => {
    try {
      const res = await buildingApi.getAll();
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : raw?.result || raw?.data || raw?.content || [];
      if (list && list.length > 0) {
        setBuildings(list);
      }
    } catch (err) {
      console.warn("Lỗi lấy danh sách tòa nhà từ API:", err);
    }
  }, []);

  // Tự động gọi API khi component mount
  useEffect(() => {
    fetchInvoices();
    fetchApartments();
    fetchBuildings();
  }, [fetchInvoices, fetchApartments, fetchBuildings]);

  // Danh sách tòa nhà hiển thị: Ưu tiên từ BE API, fallback an toàn từ danh sách apartments đã tải
  const displayBuildings = useMemo(() => {
    if (Array.isArray(buildings) && buildings.length > 0) {
      return buildings;
    }
    const fromApts = [...new Set((apartments || []).map((a) => a.buildingName).filter(Boolean))];
    return fromApts.map((name, idx) => ({ id: idx + 1, name, buildingName: name, buildingCode: name }));
  }, [buildings, apartments]);

  // Lọc dữ liệu
  const filteredInvoices = useMemo(() => {
    const list = Array.isArray(invoices) ? invoices : [];
    return list.filter((item) => {
      const apt = apartments.find((a) => a.id === item.apartmentId);
      const aptCode =
        item.apartmentCode ||
        apt?.apartmentCode ||
        apt?.apartmentNumber ||
        `CH-${item.apartmentId}`;
      const building = item.buildingName || apt?.buildingName || "";
      const resident = item.residentName || apt?.ownerName || "";
      const phone = item.phone || apt?.phone || "";

      const term = searchTerm.toLowerCase().trim();
      const invoiceIdStr = String(
        item.invoiceCode || item.id || ""
      ).toLowerCase();
      const aptCodeStr = String(aptCode).toLowerCase();
      const residentStr = String(resident).toLowerCase();
      const phoneStr = String(phone).toLowerCase();

      const matchSearch =
        !term ||
        invoiceIdStr.includes(term) ||
        aptCodeStr.includes(term) ||
        residentStr.includes(term) ||
        phoneStr.includes(term);

      const matchBuilding =
        filterBuilding === "all" ||
        String(building).toLowerCase().includes(filterBuilding.toLowerCase());

      const matchStatus =
        filterStatus === "all" ||
        String(item.status || "").toUpperCase() === filterStatus.toUpperCase();

      return matchSearch && matchBuilding && matchStatus;
    }).sort((a, b) => {
      const dateB = new Date(b.billingMonth || b.createdAt || 0).getTime();
      const dateA = new Date(a.billingMonth || a.createdAt || 0).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return (b.id || 0) - (a.id || 0);
    });
  }, [invoices, apartments, searchTerm, filterBuilding, filterStatus]);

  // Phân trang
  const totalElements = filteredInvoices.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
  const safePage = currentPage >= totalPages ? 0 : Math.max(0, currentPage);
  const displayInvoices = filteredInvoices.slice(
    safePage * pageSize,
    (safePage + 1) * pageSize
  );

  // Mở modal tạo mới
  const handleOpenAdd = () => {
    setEditingInvoice(null);
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const defaultDueDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-28`;

    setFormData({
      apartmentId: "",
      apartmentCode: "",
      buildingName:
        displayBuildings[0]?.name ||
        displayBuildings[0]?.buildingName ||
        apartments[0]?.buildingName ||
        "",
      residentName: "",
      phone: "",
      month: currentMonth,
      managementFee: 0,
      vehicleFee: 0,
      facilityFee: 0,
      otherFee: 0,
      electricityFee: 0,
      waterFee: 0,
      dueDate: defaultDueDate,
      status: "UNPAID",
      description: "",
    });
    setShowModal(true);
  };

  // Mở modal sửa
  const handleOpenEdit = (item) => {
    setEditingInvoice(item);
    const apt = apartments.find((a) => a.id === item.apartmentId);

    setFormData({
      apartmentId: item.apartmentId,
      apartmentCode:
        item.apartmentCode || apt?.apartmentCode || `Căn #${item.apartmentId}`,
      buildingName: item.buildingName || apt?.buildingName || "",
      residentName: item.residentName || apt?.ownerName || "",
      phone: item.phone || apt?.phone || "",
      month: item.billingMonth
        ? item.billingMonth.substring(0, 7)
        : item.month || "",
      managementFee: Number(item.serviceFee ?? item.managementFee ?? 0),
      vehicleFee: Number(item.parkingFee ?? item.vehicleFee ?? 0),
      facilityFee: Number(item.facilityFee ?? 0),
      otherFee: Number(item.otherFee ?? 0),
      electricityFee: 0,
      waterFee: 0,
      dueDate: item.dueDate || "",
      status: item.status || "UNPAID",
      description: item.description || "",
    });
    setShowModal(true);
  };

  // Submit Lưu (Thêm mới HOẶC Cập nhật)
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.apartmentId) {
      toast.error("Vui lòng chọn căn hộ!");
      return;
    }

    try {
      setSubmitting(true);

      // Định dạng billingMonth: YYYY-MM-01
      let billingMonthFormatted;
      if (formData.month.includes("-")) {
        billingMonthFormatted = `${formData.month.substring(0, 7)}-01`;
      } else if (formData.month.includes("/")) {
        const parts = formData.month.split("/");
        billingMonthFormatted = `${parts[1]}-${parts[0].padStart(2, "0")}-01`;
      } else {
        billingMonthFormatted = `${formData.month}-01`;
      }

      // Định dạng dueDate: YYYY-MM-DD
      let dueDateFormatted = null;
      if (formData.dueDate) {
        if (formData.dueDate.includes("/")) {
          const parts = formData.dueDate.split("/");
          if (parts.length === 3) {
            dueDateFormatted = `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
          }
        } else if (formData.dueDate.includes("-")) {
          dueDateFormatted = formData.dueDate;
        }
      }

      const payload = {
        apartmentId: Number(formData.apartmentId),
        billingMonth: billingMonthFormatted,
        serviceFee: Number(formData.managementFee) || 0,
        parkingFee:
          formData.vehicleFee !== "" && formData.vehicleFee !== null
            ? Number(formData.vehicleFee)
            : null,
        facilityFee:
          formData.facilityFee !== "" && formData.facilityFee !== null
            ? Number(formData.facilityFee)
            : 0,
        otherFee: Number(formData.otherFee) || 0,
        electricityFee: 0,
        waterFee: 0,
        dueDate: dueDateFormatted,
        status: formData.status || "UNPAID",
      };

      if (editingInvoice) {
        // CẬP NHẬT HÓA ĐƠN
        await invoiceApi.update(editingInvoice.id, payload);
        toast.success(
          `Cập nhật hóa đơn ${
            editingInvoice.invoiceCode || editingInvoice.id
          } thành công!`
        );
      } else {
        // TẠO MỚI HÓA ĐƠN
        await invoiceApi.create(payload);
        toast.success("Lập hóa đơn mới thành công!");
      }

      setShowModal(false);
      fetchInvoices();
    } catch (error) {
      console.error("Lỗi lưu hóa đơn:", error);
      toast.error(
        error.response?.data?.message || "Không thể lưu thông tin hóa đơn!"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Quét hóa đơn quá hạn (+100k/ngày) & gửi thông báo nhắc hạn / quá hạn cho cư dân
  const handleProcessOverdueReminders = async () => {
    try {
      setSendingReminders(true);
      const res = await invoiceApi.processOverdueReminders();
      const summary = res?.data?.data || res?.data || {};
      const overdueCount = Number(summary.overdueCount || 0);
      const overdueSent = Number(summary.overdueNotificationsSent || 0);
      const dueSoonSent = Number(summary.dueSoonNotificationsSent || 0);
      toast.success(
        `Đã kiểm tra ${overdueCount} HĐ quá hạn (+100k/ngày) • Gửi ${dueSoonSent} cảnh báo sắp đến hạn & ${overdueSent} thông báo quá hạn!`
      );
      await fetchInvoices();
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Không thể gửi thông báo nhắc hạn hóa đơn!"
      );
    } finally {
      setSendingReminders(false);
    }
  };

  // Mở modal xác nhận thu phí / đối soát thanh toán
  const handleMarkAsPaid = (inv) => {
    setPaymentModalTarget(inv);
  };

  // Xóa hóa đơn
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await invoiceApi.delete(deleteTarget.id);
      toast.success(
        `Đã xóa hóa đơn ${
          deleteTarget.invoiceCode || deleteTarget.id
        } thành công!`
      );
      setDeleteTarget(null);
      fetchInvoices();
    } catch (error) {
      toast.error(error.response?.data?.message || "Không thể xóa hóa đơn");
    } finally {
      setDeleting(false);
    }
  };

  // Lấy và hiển thị mã QR VietQR
  const handleShowPaymentQR = async (invoiceId) => {
    try {
      const res = await invoiceApi.getPaymentQr(invoiceId);
      const raw = res.data;
      const data = raw?.data || raw?.result || raw;
      if (data) {
        setQrModalData(data);
      } else {
        toast.error("Không tìm thấy thông tin mã QR!");
      }
    } catch (error) {
      console.error("Lỗi lấy mã QR:", error);
      toast.error(error.response?.data?.message || "Không thể lấy mã QR");
    }
  };

  // Sao chép nội dung vào Clipboard
  const handleCopy = (text, fieldLabel) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldLabel);
    toast.success(`Đã sao chép ${fieldLabel}!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Tải ảnh mã QR
  const handleDownloadQr = async (url, code) => {
    if (!url) return;
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `VietQR-${code || "invoice"}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      toast.success("Đã tải mã QR về máy!");
    } catch {
      window.open(url, "_blank");
    }
  };

  // Xuất file Excel toàn bộ danh sách hóa đơn
  const handleExportExcel = async () => {
    try {
      setExporting(true);
      const res = await invoiceApi.exportExcel();

      // Kiểm tra dữ liệu rỗng (0 bytes) do Backend chưa restart hoặc trả về rỗng
      if (!res.data || res.data.size === 0) {
        toast.error(
          "File tải về rỗng (0 bytes)! Vui lòng khởi động lại (restart) Backend Spring Boot trong IDE để áp dụng thay đổi API xuất Excel."
        );
        return;
      }

      // Kiểm tra nếu Backend trả về JSON lỗi thay vì file nhị phân Excel
      if (
        res.data.type === "application/json" ||
        (res.data.type && res.data.type.includes("json"))
      ) {
        const text = await res.data.text();
        try {
          const errObj = JSON.parse(text);
          toast.error(errObj.message || "Lỗi từ máy chủ khi xuất file Excel!");
        } catch {
          toast.error("Lỗi từ máy chủ khi xuất file Excel!");
        }
        return;
      }

      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Danh_Sach_Hoa_Don_${new Date().toISOString().substring(0, 10)}.xlsx`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("Xuất file Excel danh sách hóa đơn thành công!");
    } catch (err) {
      console.error("Lỗi xuất file Excel:", err);
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const errObj = JSON.parse(text);
          toast.error(
            errObj.message ||
              "Không thể xuất file Excel. Vui lòng kiểm tra lại Backend!"
          );
          return;
        } catch {
          // Bỏ qua nếu response lỗi không phải JSON
        }
      }
      toast.error(
        err.response?.data?.message ||
          "Không thể xuất file Excel hóa đơn! Vui lòng kiểm tra Backend đã chạy và được restart chưa."
      );
    } finally {
      setExporting(false);
    }
  };

  // Render badge trạng thái
  const renderStatusBadge = (status) => {
    switch (status) {
      case "PAID":
        return <span className="status-pill success">Đã thanh toán</span>;
      case "UNPAID":
        return <span className="status-pill warning">Chờ thanh toán</span>;
      case "OVERDUE":
        return <span className="status-pill danger">Quá hạn</span>;
      default:
        return <span className="status-pill info">{status}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* Tiêu đề & Hành động */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Quản Lý Hóa Đơn & Thu Phí</h1>
          <p className="dash-heading-subtitle">
            Quản trị các kỳ phiếu thu sinh hoạt, phí dịch vụ quản lý, giữ xe và
            điện nước của toàn bộ căn hộ trong chung cư.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleExportExcel}
            disabled={exporting}
            style={{
              backgroundColor: "#f0fdf4",
              borderColor: "#86efac",
              color: "#15803d",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
            title="Xuất toàn bộ danh sách hóa đơn ra file Excel (.xlsx)"
          >
            <FileSpreadsheet size={15} className={exporting ? "animate-pulse" : ""} />
            {exporting ? "Đang xuất..." : "Xuất Excel"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleProcessOverdueReminders}
            disabled={sendingReminders}
            style={{
              backgroundColor: "#fffbeb",
              borderColor: "#fcd34d",
              color: "#b45309",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
            title="Cập nhật phí phạt quá hạn (100.000đ/ngày) và gửi thông báo sắp đến hạn / quá hạn cho cư dân"
          >
            <BellRing size={14} className={sendingReminders ? "animate-pulse" : ""} />
            {sendingReminders ? "Đang gửi..." : "Nhắc Hạn"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setLoading(true);
              fetchInvoices();
              fetchApartments();
              fetchBuildings();
            }}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm
            Mới
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowBatchModal(true)}
            title="Tự động lập hóa đơn tháng cho toàn bộ căn hộ hoặc theo từng tòa nhà"
          >
            <Layers size={14} /> Lập Hóa Đơn Tháng
          </button>
          <button
            type="button"
            className="btn-brand-primary"
            onClick={handleOpenAdd}
          >
            <Plus size={14} /> Lập Hóa Đơn Mới
          </button>
        </div>
      </div>

      {/* 4 Thẻ KPI Tình hình thu phí */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đã Thu Trong Kỳ</span>
            <div className="kpi-icon-pill text-emerald-600 bg-emerald-50">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-card-number text-emerald-700">
            {stats.totalRevenue.toLocaleString()} ₫
          </div>
          <div className="kpi-card-meta">
            <span className="status-pill success">
              {stats.paidCount} Căn hộ đã nộp
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Còn Phải Thu</span>
            <div className="kpi-icon-pill text-amber-600 bg-amber-50">
              <Clock size={18} />
            </div>
          </div>
          <div className="kpi-card-number text-amber-700">
            {stats.pendingRevenue.toLocaleString()} ₫
          </div>
          <div className="kpi-card-meta">
            <span className="status-pill warning">
              {stats.unpaidCount + stats.overdueCount} Căn hộ chưa nộp
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Hóa Đơn Quá Hạn</span>
            <div className="kpi-icon-pill text-rose-600 bg-rose-50">
              <AlertCircle size={18} />
            </div>
          </div>
          <div className="kpi-card-number text-rose-700">
            {stats.overdueCount} Hóa Đơn
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-rose-600 font-semibold">
              Cần gửi thông báo nhắc phí
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tỷ Lệ Thu Phí</span>
            <div className="kpi-icon-pill text-blue-600 bg-blue-50">
              <Receipt size={18} />
            </div>
          </div>
          <div className="kpi-card-number text-stone-900">
            {stats.totalCount > 0
              ? Math.round((stats.paidCount / stats.totalCount) * 100)
              : 0}
            %
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              Đạt chỉ tiêu kế hoạch tháng
            </span>
          </div>
        </div>
      </div>

      {/* Bảng Dữ Liệu & Toolbar */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="toolbar-controls-cluster">
            {/* Tìm kiếm */}
            <div className="table-search-input" style={{ width: 280 }}>
              <Search size={14} className="text-stone-400" />
              <input
                type="text"
                placeholder="Tìm mã HĐ, mã phòng, tên cư dân..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
            </div>

            {/* Lọc tòa nhà */}
            <select
              className="filter-select"
              value={filterBuilding}
              onChange={(e) => {
                setFilterBuilding(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">Tất cả tòa nhà</option>
              {displayBuildings.map((b) => {
                const bName = b.name || b.buildingName;
                return (
                  <option key={b.id || bName} value={bName}>
                    {bName}
                  </option>
                );
              })}
            </select>

            {/* Lọc trạng thái */}
            <select
              className="filter-select"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="PAID">Đã thanh toán</option>
              <option value="UNPAID">Chờ thanh toán</option>
              <option value="OVERDUE">Quá hạn nợ</option>
            </select>
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Tổng cộng: <strong>{totalElements}</strong> hóa đơn
          </div>
        </div>

        {/* Bảng danh sách */}
        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách hóa đơn...</span>
          </div>
        ) : displayInvoices.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Receipt size={26} />
            </div>
            <div className="empty-state-title">Chưa có hóa đơn nào</div>
            <p className="empty-state-desc">
              Không tìm thấy hóa đơn thu phí nào phù hợp với điều kiện tìm kiếm.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Mã Hóa Đơn</th>
                  <th>Căn Hộ & Cư Dân</th>
                  <th>Kỳ Hóa Đơn</th>
                  <th>Phí Quản Lý</th>
                  <th>Gửi Xe & Tiện Ích</th>
                  <th>Phí Khác</th>
                  <th>Tổng Tiền</th>
                  <th>Trạng Thái</th>
                  <th style={{ textAlign: "right" }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {displayInvoices.map((item) => {
                  const apt = apartments.find((a) => a.id === item.apartmentId);
                  const aptCode =
                    item.apartmentCode ||
                    apt?.apartmentNumber ||
                    `CH-${item.apartmentId}`;
                  const building =
                    item.buildingName || apt?.buildingName || "Chung cư";
                  const resident =
                    item.residentName || apt?.ownerName || "Cư dân";

                  const service = Number(
                    item.serviceFee ?? item.managementFee ?? 0
                  );
                  const parking = Number(
                    item.parkingFee ?? item.vehicleFee ?? 0
                  );
                  const facility = Number(item.facilityFee ?? 0);
                  const other = Number(item.otherFee ?? 0);
                  const calculatedTotal = service + parking + facility + other;
                  const total = calculatedTotal > 0 ? calculatedTotal : Number(item.totalAmount ?? 0);
                  const paid = Number(item.paidAmount ?? item.amountPaid ?? 0);
                  const remaining =
                    item.remainingAmount != null
                      ? Number(item.remainingAmount)
                      : Math.max(0, total - paid);

                  const monthDisplay = item.billingMonth
                    ? item.billingMonth.substring(0, 7)
                    : item.month || "---";

                  return (
                    <tr
                      key={item.id}
                      onClick={() =>
                        setSelectedInvoice({
                          ...item,
                          apartmentCode: aptCode,
                          buildingName: building,
                          residentName: resident,
                          managementFee: service,
                          vehicleFee: parking,
                          facilityFee: facility,
                          otherFee: other,
                          month: monthDisplay,
                        })
                      }
                      style={{ cursor: "pointer" }}
                      className="hover:bg-stone-50 transition-colors"
                    >
                      <td>
                        <span className="font-mono text-xs font-semibold bg-stone-100 px-2 py-0.5 rounded text-stone-800">
                          {item.invoiceCode || `INV-${item.id}`}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div className="apartment-cell">
                            <span className="apt-badge">{aptCode}</span>
                          </div>
                          <div>
                            <span className="resident-name-title">
                              {resident}
                            </span>
                            <span className="resident-sub-info">
                              {building} {item.phone ? `• ${item.phone}` : ""}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="font-semibold text-xs text-stone-900">
                          {monthDisplay}
                        </span>
                        <span className="block text-[11px] text-stone-400">
                          Hạn: {item.dueDate || "---"}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs font-mono text-stone-800">
                          {service.toLocaleString()} ₫
                        </span>
                      </td>
                      <td>
                        <div className="text-xs space-y-0.5">
                          <span className="block text-stone-700 font-mono">
                            Xe: {parking.toLocaleString()} ₫
                          </span>
                          {facility > 0 ? (
                            <span className="block text-emerald-600 font-mono text-[11px]">
                              Tiện ích: {facility.toLocaleString()} ₫
                            </span>
                          ) : (
                            <span className="block text-stone-400 font-mono text-[11px]">
                              Tiện ích: 0 ₫
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`text-xs font-mono ${
                            other > 0
                              ? "text-amber-700 font-semibold"
                              : "text-stone-400"
                          }`}
                        >
                          {other > 0 ? `+${other.toLocaleString()} ₫` : "0 ₫"}
                        </span>
                      </td>
                      <td>
                        <span className="font-bold text-sm text-stone-900 font-mono">
                          {total.toLocaleString()} ₫
                        </span>
                      </td>
                      <td>
                        {renderStatusBadge(item.status)}
                        {/* {item.paymentMethod && (
                          <span className="block text-[10px] text-stone-400 mt-0.5">
                            {item.paymentMethod}
                          </span>
                        )} */}
                      </td>
                      <td
                        style={{ textAlign: "right" }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1">
                          {item.status !== "PAID" && (
                            <button
                              type="button"
                              className="table-action-btn text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                              title="Thu phí / Xác nhận thanh toán"
                              onClick={() => handleMarkAsPaid(item)}
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          )}
                          <button
                            type="button"
                            className={`table-action-btn ${
                              item.status === "PAID"
                                ? "text-stone-300 hover:text-stone-400"
                                : "text-indigo-600 hover:text-indigo-700"
                            }`}
                            title={
                              item.status === "PAID"
                                ? "Hóa đơn đã thanh toán đầy đủ"
                                : "Xem mã QR thanh toán"
                            }
                            onClick={() => {
                              if (item.status === "PAID") {
                                toast.info("Hóa đơn này đã được thanh toán đầy đủ!");
                                return;
                              }
                              handleShowPaymentQR(item.id);
                            }}
                          >
                            <QrCode size={14} />
                          </button>
                          <button
                            type="button"
                            className="table-action-btn"
                            title="Chỉnh sửa hóa đơn"
                            onClick={() => handleOpenEdit(item)}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="table-action-btn text-rose-600 hover:text-rose-700"
                            title="Xóa hóa đơn"
                            onClick={() => setDeleteTarget(item)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Phân trang */}
            <ApartmentPagination
              currentPage={safePage}
              totalPages={totalPages}
              pageSize={pageSize}
              loading={loading}
              setCurrentPage={setCurrentPage}
              setPageSize={setPageSize}
            />
          </div>
        )}
      </div>

      {/* ================= MODAL CHI TIẾT HÓA ĐƠN ================= */}
      <InvoiceDetailModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        onMarkAsPaid={handleMarkAsPaid}
        getStatusBadge={renderStatusBadge}
        onShowPaymentQR={handleShowPaymentQR}
        onExtraFeeChanged={handleExtraFeeChanged}
      />

      {/* ================= MODAL LẬP / SỬA HÓA ĐƠN ================= */}
      <InvoiceFormModal
        show={showModal}
        onClose={() => setShowModal(false)}
        editingItem={editingInvoice}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        buildings={displayBuildings}
        apartments={apartments}
        submitting={submitting}
      />

      {/* ================= MODAL LẬP HÓA ĐƠN HÀNG LOẠT ================= */}
      <BatchInvoiceModal
        show={showBatchModal}
        onClose={() => setShowBatchModal(false)}
        buildings={buildings}
        apartments={apartments}
        onCompleted={() => {
          fetchInvoices();
        }}
      />

      {/* ================= MODAL XÁC NHẬN XÓA ================= */}
      <InvoiceDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />

      {/* ================= MODAL THU PHÍ / XÁC NHẬN THANH TOÁN ================= */}
      <ConfirmPaymentModal
        invoice={paymentModalTarget}
        onClose={() => setPaymentModalTarget(null)}
        onSuccess={() => {
          setPaymentModalTarget(null);
          setSelectedInvoice(null);
          setQrModalData(null);
          fetchInvoices();
        }}
      />

      {/* ================= MODAL XEM MÃ QR VIETQR ================= */}
      {qrModalData && (
        <div className="modal-overlay" onClick={() => setQrModalData(null)}>
          <div
            className="modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 460,
              borderRadius: "20px",
              overflow: "hidden",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            {/* Header Modal - Gradient Indigo sang trọng */}
            <div
              className="modal-header"
              style={{
                background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)",
                color: "#ffffff",
                padding: "16px 20px",
                borderBottom: "none",
              }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <QrCode size={20} className="text-white" />
                </div>
                <div className="text-left">
                  <h3
                    style={{
                      color: "#ffffff",
                      fontSize: "15px",
                      fontWeight: 700,
                      margin: 0,
                    }}
                  >
                    Thanh Toán VietQR 24/7
                  </h3>
                  <p
                    style={{
                      color: "#c7d2fe",
                      fontSize: "11px",
                      margin: "2px 0 0 0",
                    }}
                  >
                    Quét mã tự động điền số tiền & nội dung chuyển khoản
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="table-action-btn"
                style={{
                  background: "rgba(255, 255, 255, 0.15)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                }}
                onClick={() => setQrModalData(null)}
              >
                <X size={16} />
              </button>
            </div>

            {/* Body Modal */}
            <div
              className="modal-body"
              style={{
                padding: "18px 22px",
                background: "#f8fafc",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "12px",
              }}
            >
              {/* Card Tổng tiền cần thanh toán */}
              <div
                style={{
                  width: "100%",
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "16px",
                  padding: "12px 16px",
                  textAlign: "center",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "4px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      color: "#64748b",
                    }}
                  >
                    Mã Hóa Đơn
                  </span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontFamily: "monospace",
                      fontWeight: 700,
                      padding: "2px 8px",
                      background: "#e0e7ff",
                      color: "#3730a3",
                      borderRadius: "6px",
                    }}
                  >
                    {qrModalData.invoiceCode || `#${qrModalData.invoiceId}`}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: "11px",
                    color: "#64748b",
                    fontWeight: 500,
                  }}
                >
                  SỐ TIỀN CẦN THANH TOÁN
                </div>

                <div
                  style={{
                    fontSize: "26px",
                    fontWeight: 800,
                    fontFamily: "monospace",
                    color: "#dc2626",
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "center",
                    gap: "4px",
                    margin: "2px 0",
                  }}
                >
                  <span>
                    {Number(
                      qrModalData.totalAmount ??
                        qrModalData.amount ??
                        qrModalData.remainingAmount ??
                        0
                    ).toLocaleString()}
                  </span>
                  <span style={{ fontSize: "16px", fontWeight: 700 }}>₫</span>
                </div>
              </div>

              {/* KHUNG MÃ QR - CĂN GIỮA TUYỆT ĐỐI */}
              {(() => {
                const qrUrl =
                  qrModalData.qrCode ||
                  qrModalData.qrDataURL ||
                  qrModalData?.data?.qrCode ||
                  qrModalData?.data?.qrDataURL ||
                  (typeof qrModalData === "string" ? qrModalData : null);

                if (!qrUrl) {
                  return (
                    <div
                      style={{
                        padding: "20px",
                        color: "#64748b",
                        fontSize: "12px",
                        background: "#ffffff",
                        borderRadius: "16px",
                        border: "1px dashed #cbd5e1",
                        width: "100%",
                        textAlign: "center",
                      }}
                    >
                      Không tìm thấy đường dẫn mã QR hợp lệ.
                    </div>
                  );
                }

                return (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "100%",
                    }}
                  >
                    {/* Khung viền ảnh QR */}
                    <div
                      style={{
                        padding: "14px",
                        background: "#ffffff",
                        borderRadius: "20px",
                        border: "2px solid #e0e7ff",
                        boxShadow:
                          "0 10px 25px -5px rgba(99, 102, 241, 0.12), 0 8px 10px -6px rgba(99, 102, 241, 0.04)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "0 auto",
                      }}
                    >
                      <img
                        src={qrUrl}
                        alt="Mã QR thanh toán VietQR"
                        style={{
                          display: "block",
                          width: "220px",
                          height: "220px",
                          objectFit: "contain",
                          borderRadius: "8px",
                          margin: "0 auto",
                        }}
                        onError={(e) => {
                          e.target.onerror = null;
                          console.error("Lỗi tải ảnh QR:", qrUrl);
                        }}
                      />
                    </div>

                    <p
                      style={{
                        fontSize: "11px",
                        color: "#64748b",
                        marginTop: "8px",
                        marginBottom: "0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "5px",
                        textAlign: "center",
                      }}
                    >
                      <ShieldCheck size={13} className="text-indigo-600" />
                      Mã VietQR chuẩn - Quét tự động bằng mọi Mobile Banking
                    </p>
                  </div>
                );
              })()}

              {/* CARD CHI TIẾT CHUYỂN KHOẢN (Sắp xếp khoa học, gọn gàng) */}
              <div
                style={{
                  width: "100%",
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "16px",
                  padding: "12px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "9px",
                  fontSize: "12px",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                }}
              >
                {/* Hàng 1: Ngân hàng */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px dashed #f1f5f9",
                    paddingBottom: "8px",
                  }}
                >
                  <span style={{ color: "#64748b" }}>Ngân hàng</span>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontWeight: 700,
                      color: "#0f172a",
                    }}
                  >
                    <span
                      style={{
                        background: "#fee2e2",
                        color: "#b91c1c",
                        padding: "1px 6px",
                        borderRadius: "4px",
                        fontSize: "10px",
                        fontWeight: 800,
                      }}
                    >
                      TCB
                    </span>
                    <span>{qrModalData.bankCode || "Techcombank"}</span>
                  </div>
                </div>

                {/* Hàng 2: Chủ tài khoản */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px dashed #f1f5f9",
                    paddingBottom: "8px",
                  }}
                >
                  <span style={{ color: "#64748b" }}>Chủ tài khoản</span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: "#0f172a",
                      textTransform: "uppercase",
                    }}
                  >
                    {qrModalData.accountName || "NGUYEN TUAN HOANG"}
                  </span>
                </div>

                {/* Hàng 3: Số tài khoản */}
                {qrModalData.accountNumber && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      borderBottom: "1px dashed #f1f5f9",
                      paddingBottom: "8px",
                    }}
                  >
                    <span style={{ color: "#64748b" }}>Số tài khoản</span>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontWeight: 700,
                          fontSize: "13px",
                          color: "#0f172a",
                          letterSpacing: "0.5px",
                        }}
                      >
                        {qrModalData.accountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(qrModalData.accountNumber, "số tài khoản")
                        }
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: "6px",
                          border: "1px solid #c7d2fe",
                          background:
                            copiedField === "số tài khoản"
                              ? "#ecfdf5"
                              : "#eef2ff",
                          color:
                            copiedField === "số tài khoản"
                              ? "#059669"
                              : "#4338ca",
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                        }}
                      >
                        {copiedField === "số tài khoản" ? (
                          <>
                            <Check size={12} /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> Sao chép
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Hàng 4: Nội dung chuyển khoản */}
                {qrModalData.transferContent && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ color: "#64748b" }}>Nội dung CK</span>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontWeight: 700,
                          fontSize: "13px",
                          color: "#4338ca",
                          background: "#e0e7ff",
                          padding: "2px 8px",
                          borderRadius: "6px",
                        }}
                      >
                        {qrModalData.transferContent}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            qrModalData.transferContent,
                            "nội dung chuyển khoản"
                          )
                        }
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: "6px",
                          border: "1px solid #c7d2fe",
                          background:
                            copiedField === "nội dung chuyển khoản"
                              ? "#ecfdf5"
                              : "#eef2ff",
                          color:
                            copiedField === "nội dung chuyển khoản"
                              ? "#059669"
                              : "#4338ca",
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                        }}
                      >
                        {copiedField === "nội dung chuyển khoản" ? (
                          <>
                            <Check size={12} /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> Sao chép
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Modal */}
            <div
              className="modal-footer"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 20px",
                background: "#ffffff",
                borderTop: "1px solid #e2e8f0",
              }}
            >
              {(() => {
                const qrUrl =
                  qrModalData.qrCode ||
                  qrModalData.qrDataURL ||
                  qrModalData?.data?.qrCode ||
                  (typeof qrModalData === "string" ? qrModalData : null);

                return (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "12px",
                      padding: "7px 12px",
                    }}
                    onClick={() =>
                      handleDownloadQr(
                        qrUrl,
                        qrModalData.invoiceCode || qrModalData.invoiceId
                      )
                    }
                  >
                    <Download size={14} /> Tải ảnh QR
                  </button>
                );
              })()}

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="btn-brand-primary"
                  style={{
                    backgroundColor: "#059669",
                    borderColor: "#059669",
                    padding: "7px 14px",
                    fontSize: "12px",
                    borderRadius: "8px",
                    color: "#ffffff",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                  onClick={() => {
                    const found = invoices.find(
                      (i) =>
                        i.id === qrModalData.invoiceId ||
                        i.invoiceCode === qrModalData.invoiceCode
                    );
                    setPaymentModalTarget(
                      found || {
                        id: qrModalData.invoiceId,
                        invoiceCode: qrModalData.invoiceCode,
                        totalAmount: qrModalData.amount,
                        residentName: qrModalData.residentName || qrModalData.accountName,
                      }
                    );
                  }}
                >
                  <CheckCircle2 size={14} />
                  Xác Nhận Đã Nhận CK
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  style={{
                    padding: "7px 14px",
                    fontSize: "12px",
                    borderRadius: "8px",
                  }}
                  onClick={() => setQrModalData(null)}
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default InvoiceList;
