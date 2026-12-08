import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Wrench,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  AlertCircle,
  X,
  Trash2,
  Phone,
  Home,
  Calendar,
  RotateCcw,
  Check,
  XCircle,
  Play,
  Eye,
  Sparkles
} from "lucide-react";
import ApartmentPagination from "../../components/common/Pagination";
import MaintenanceDetailModal from "../../components/maintenance/MaintenanceDetailModal";
import MaintenanceFormModal from "../../components/maintenance/MaintenanceFormModal";
import MaintenanceDeleteModal from "../../components/maintenance/MaintenanceDeleteModal";
import maintenanceApi from "../../api/maintenanceApi";
import apartmentApi from "../../api/apartmentApi";
import { toast } from "react-toastify";

function MaintenanceRequestList() {
  const [requests, setRequests] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc, tìm kiếm và phân trang
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Modal Chi tiết yêu cầu
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Modal Tạo yêu cầu mới
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    apartmentId: "",
    category: "WATER",
    priority: "MEDIUM",
    title: "",
    description: "",
  });

  // Modal Xác nhận xóa
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Tải danh sách yêu cầu kỹ thuật & căn hộ từ Backend
  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, aptRes] = await Promise.allSettled([
        maintenanceApi.getAll(),
        apartmentApi.getAll({ size: 500 }),
      ]);

      if (reqRes.status === "fulfilled") {
        const raw = reqRes.value?.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
          ? raw.data
          : [];
        setRequests(list);
      } else {
        console.warn("Lỗi tải yêu cầu sửa chữa:", reqRes.reason);
        toast.error("Không thể tải danh sách yêu cầu kỹ thuật từ máy chủ");
      }

      if (aptRes.status === "fulfilled") {
        const raw = aptRes.value?.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
          ? raw.data
          : Array.isArray(raw?.content)
          ? raw.content
          : [];
        setApartments(list);
      }
    } catch (err) {
      console.error("Lỗi kết nối:", err);
      toast.error("Lỗi kết nối máy chủ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  // Thống kê nhanh
  const stats = useMemo(() => {
    const total = requests.length;
    const pending = requests.filter((r) => r.status === "PENDING").length;
    const inProgress = requests.filter(
      (r) => r.status === "APPROVED" || r.status === "IN_PROGRESS"
    ).length;
    const completed = requests.filter((r) => r.status === "COMPLETED").length;
    return { total, pending, inProgress, completed };
  }, [requests]);

  // Lọc dữ liệu
  const filteredRequests = useMemo(() => {
    return requests.filter((item) => {
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        String(item.id).toLowerCase().includes(term) ||
        (item.apartmentCode && item.apartmentCode.toLowerCase().includes(term)) ||
        (item.buildingName && item.buildingName.toLowerCase().includes(term)) ||
        (item.residentName && item.residentName.toLowerCase().includes(term)) ||
        (item.phone && item.phone.toLowerCase().includes(term)) ||
        (item.title && item.title.toLowerCase().includes(term)) ||
        (item.description && item.description.toLowerCase().includes(term));

      const matchCategory =
        filterCategory === "all" || item.category === filterCategory;
      const matchStatus =
        filterStatus === "all" || item.status === filterStatus;
      const matchPriority =
        filterPriority === "all" || item.priority === filterPriority;

      return matchSearch && matchCategory && matchStatus && matchPriority;
    }).sort((a, b) => {
      const dateB = new Date(b.createdAt || b.requestDate || 0).getTime();
      const dateA = new Date(a.createdAt || a.requestDate || 0).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return (b.id || 0) - (a.id || 0);
    });
  }, [requests, searchTerm, filterCategory, filterStatus, filterPriority]);

  // Phân trang
  const totalElements = filteredRequests.length;
  const totalPages = Math.ceil(totalElements / pageSize) || 1;
  const displayRequests = filteredRequests.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize
  );

  // Mở modal tạo mới
  const handleOpenAdd = () => {
    const occupied = apartments.filter(
      (a) => a.status === "OWNER_OCCUPIED" || a.status === "RENTED"
    );
    const defaultAptId =
      occupied.length > 0
        ? String(occupied[0].id)
        : apartments.length > 0
        ? String(apartments[0].id)
        : "";

    setFormData({
      apartmentId: defaultAptId,
      category: "WATER",
      priority: "MEDIUM",
      title: "",
      description: "",
    });
    setShowModal(true);
  };

  // Submit Lưu yêu cầu mới (Admin tạo hộ)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.apartmentId) {
      toast.warning("Vui lòng chọn căn hộ báo cáo sự cố!");
      return;
    }
    if (!formData.title.trim()) {
      toast.warning("Vui lòng nhập tiêu đề sự cố!");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        apartmentId: Number(formData.apartmentId),
        category: formData.category,
        priority: formData.priority,
        title: formData.title.trim(),
        description: formData.description.trim(),
      };

      await maintenanceApi.create(payload);
      toast.success("Tiếp nhận sự cố kỹ thuật mới thành công!");
      setShowModal(false);
      loadRequests();
    } catch (err) {
      console.error("Lỗi tạo yêu cầu kỹ thuật:", err);
      toast.error(
        err.response?.data?.message || "Không thể tạo yêu cầu kỹ thuật"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // 1. Duyệt / Tiếp nhận yêu cầu
  const handleApprove = async (req) => {
    try {
      await maintenanceApi.approve(req.id);
      toast.success(`Đã tiếp nhận yêu cầu kỹ thuật #${req.id}!`);
      if (selectedRequest && selectedRequest.id === req.id) {
        setSelectedRequest({ ...selectedRequest, status: "APPROVED" });
      }
      loadRequests();
    } catch (err) {
      console.error("Lỗi tiếp nhận yêu cầu:", err);
      toast.error(err.response?.data?.message || "Không thể tiếp nhận yêu cầu");
    }
  };

  // 2. Từ chối yêu cầu
  const handleReject = async (req) => {
    if (!window.confirm(`Bạn có chắc chắn muốn từ chối yêu cầu kỹ thuật #${req.id}?`)) {
      return;
    }
    try {
      await maintenanceApi.reject(req.id);
      toast.success(`Đã từ chối yêu cầu #${req.id}!`);
      if (selectedRequest && selectedRequest.id === req.id) {
        setSelectedRequest({ ...selectedRequest, status: "REJECTED" });
      }
      loadRequests();
    } catch (err) {
      console.error("Lỗi từ chối yêu cầu:", err);
      toast.error(err.response?.data?.message || "Không thể từ chối yêu cầu");
    }
  };

  // 3. Bắt đầu xử lý yêu cầu
  const handleStart = async (req) => {
    try {
      await maintenanceApi.startProgress(req.id);
      toast.success(`Bắt đầu xử lý yêu cầu #${req.id}! Kỹ thuật viên đã tiếp nhận.`);
      if (selectedRequest && selectedRequest.id === req.id) {
        setSelectedRequest({ ...selectedRequest, status: "IN_PROGRESS" });
      }
      loadRequests();
    } catch (err) {
      console.error("Lỗi bắt đầu xử lý:", err);
      toast.error(err.response?.data?.message || "Không thể chuyển trạng thái");
    }
  };

  // 4. Hoàn thành yêu cầu
  const handleComplete = async (req) => {
    try {
      await maintenanceApi.complete(req.id);
      toast.success(`Yêu cầu #${req.id} đã hoàn thành và nghiệm thu!`);
      if (selectedRequest && selectedRequest.id === req.id) {
        setSelectedRequest({
          ...selectedRequest,
          status: "COMPLETED",
          completedAt: new Date().toISOString(),
        });
      }
      loadRequests();
    } catch (err) {
      console.error("Lỗi hoàn thành yêu cầu:", err);
      toast.error(err.response?.data?.message || "Không thể hoàn thành yêu cầu");
    }
  };

  // 5. Xóa yêu cầu
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await maintenanceApi.delete(deleteTarget.id);
      toast.success(`Đã xóa yêu cầu kỹ thuật #${deleteTarget.id}!`);
      if (selectedRequest && selectedRequest.id === deleteTarget.id) {
        setSelectedRequest(null);
      }
      setDeleteTarget(null);
      loadRequests();
    } catch (err) {
      console.error("Lỗi xóa yêu cầu:", err);
      toast.error(err.response?.data?.message || "Không thể xóa yêu cầu kỹ thuật");
    } finally {
      setDeleting(false);
    }
  };

  // Render Category Name
  const getCategoryName = (cat) => {
    switch (cat) {
      case "WATER":
        return "Kỹ thuật nước";
      case "ELECTRICITY":
        return "Hệ thống điện";
      case "AIR_CONDITIONER":
        return "Điều hòa & Thông gió";
      case "INTERNET":
        return "Mạng & Internet";
      case "DOOR_LOCK":
        return "Khóa cửa & An ninh";
      case "OTHER":
      default:
        return "Sự cố khác";
    }
  };

  // Render Status Badge
  const renderStatusBadge = (st) => {
    switch (st) {
      case "PENDING":
        return (
          <span className="status-pill warning">
            <Clock size={12} /> Chờ tiếp nhận
          </span>
        );
      case "APPROVED":
        return (
          <span className="status-pill info">
            <CheckCircle2 size={12} /> Đã tiếp nhận
          </span>
        );
      case "IN_PROGRESS":
        return (
          <span className="status-pill purple">
            <Wrench size={12} /> Đang xử lý
          </span>
        );
      case "COMPLETED":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={12} /> Đã xong
          </span>
        );
      case "REJECTED":
        return (
          <span className="status-pill danger">
            <XCircle size={12} /> Từ chối
          </span>
        );
      case "CANCELLED":
        return (
          <span className="status-pill danger">
            <X size={12} /> Cư dân hủy
          </span>
        );
      default:
        return <span className="status-pill info">{st}</span>;
    }
  };

  // Render Priority Badge
  const renderPriorityBadge = (pr) => {
    switch (pr) {
      case "URGENT":
        return (
          <span className="text-rose-600 font-bold text-xs flex items-center gap-1">
            ● Khẩn cấp
          </span>
        );
      case "HIGH":
        return (
          <span className="text-amber-700 font-semibold text-xs flex items-center gap-1">
            ● Ưu tiên cao
          </span>
        );
      case "MEDIUM":
        return (
          <span className="text-stone-700 font-medium text-xs flex items-center gap-1">
            ● Bình thường
          </span>
        );
      case "LOW":
        return (
          <span className="text-stone-500 text-xs flex items-center gap-1">
            ● Thấp
          </span>
        );
      default:
        return pr;
    }
  };

  return (
    <div className="management-container">
      {/* Tiêu đề & Hành động chuẩn */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Quản Lý Yêu Cầu Kỹ Thuật (Helpdesk)</h1>
          <p className="dash-heading-subtitle">
            Hệ thống tiếp nhận phản ánh điện nước, sự cố căn hộ, phân công kỹ thuật viên và theo dõi tiến độ xử lý.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={loadRequests}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          <button type="button" className="btn-brand-primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Tiếp Nhận Sự Cố Mới
          </button>
        </div>
      </div>

      {/* 4 Thẻ KPI Tình hình kỹ thuật */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Chờ Tiếp Nhận</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: stats.pending > 0 ? "var(--ad-warning-bg)" : undefined,
                color: stats.pending > 0 ? "var(--ad-warning)" : undefined,
                border: stats.pending > 0 ? "1px solid var(--ad-warning-border)" : undefined,
              }}
            >
              <Clock size={18} />
            </div>
          </div>
          <div
            className="kpi-card-number"
            style={{ color: stats.pending > 0 ? "var(--ad-warning)" : undefined }}
          >
            {stats.pending}
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">Yêu cầu mới từ cư dân</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đang Xử Lý</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: "var(--ad-info-bg)",
                color: "var(--ad-info)",
                border: "1px solid var(--ad-info-border)",
              }}
            >
              <Wrench size={18} />
            </div>
          </div>
          <div className="kpi-card-number" style={{ color: "var(--ad-info)" }}>
            {stats.inProgress}
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">Đã tiếp nhận & đang sửa</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đã Hoàn Thành</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: "var(--ad-success-bg)",
                color: "var(--ad-success)",
                border: "1px solid var(--ad-success-border)",
              }}
            >
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-card-number" style={{ color: "var(--ad-success)" }}>
            {stats.completed}
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">Nghiệm thu thành công</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tổng Yêu Cầu</span>
            <div className="kpi-icon-pill">
              <AlertCircle size={18} />
            </div>
          </div>
          <div className="kpi-card-number">{stats.total}</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">Toàn bộ hồ sơ sự cố</span>
          </div>
        </div>
      </div>

      {/* Bảng Dữ Liệu & Toolbar */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="toolbar-controls-cluster">
            {/* Ô tìm kiếm hiện đại */}
            <div className="table-search-input" style={{ width: 290 }}>
              <Search size={14} className="text-stone-400 shrink-0" />
              <input
                type="text"
                placeholder="Tìm mã số, căn hộ, cư dân, SĐT, tiêu đề..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="table-search-clear"
                  title="Xóa tìm kiếm"
                  onClick={() => {
                    setSearchTerm("");
                    setCurrentPage(0);
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Lọc danh mục */}
            <select
              className="filter-select"
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">-- Tất cả danh mục --</option>
              <option value="WATER">Kỹ thuật nước</option>
              <option value="ELECTRICITY">Hệ thống điện</option>
              <option value="AIR_CONDITIONER">Điều hòa & Thông gió</option>
              <option value="INTERNET">Mạng & Internet</option>
              <option value="DOOR_LOCK">Khóa cửa & An ninh</option>
              <option value="OTHER">Sự cố khác</option>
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
              <option value="all">-- Tất cả trạng thái --</option>
              <option value="PENDING">Chờ tiếp nhận</option>
              <option value="APPROVED">Đã tiếp nhận</option>
              <option value="IN_PROGRESS">Đang xử lý</option>
              <option value="COMPLETED">Đã hoàn thành</option>
              <option value="REJECTED">Từ chối</option>
              <option value="CANCELLED">Cư dân hủy</option>
            </select>

            {/* Lọc mức độ ưu tiên */}
            <select
              className="filter-select"
              value={filterPriority}
              onChange={(e) => {
                setFilterPriority(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">-- Tất cả mức độ --</option>
              <option value="URGENT">Khẩn cấp</option>
              <option value="HIGH">Ưu tiên cao</option>
              <option value="MEDIUM">Bình thường</option>
              <option value="LOW">Thấp</option>
            </select>

            {/* Nút đặt lại bộ lọc */}
            {(searchTerm ||
              filterCategory !== "all" ||
              filterStatus !== "all" ||
              filterPriority !== "all") && (
              <button
                type="button"
                className="filter-reset-btn"
                title="Đặt lại toàn bộ bộ lọc"
                onClick={() => {
                  setSearchTerm("");
                  setFilterCategory("all");
                  setFilterStatus("all");
                  setFilterPriority("all");
                  setCurrentPage(0);
                }}
              >
                <RotateCcw size={13} />
                <span>Đặt lại</span>
              </button>
            )}
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Tổng cộng: <strong>{totalElements}</strong> yêu cầu
          </div>
        </div>

        {/* Nội dung bảng */}
        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách yêu cầu kỹ thuật...</span>
          </div>
        ) : displayRequests.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Wrench size={26} />
            </div>
            <div className="empty-state-title">Chưa có yêu cầu kỹ thuật nào</div>
            <p className="empty-state-desc">
              Hệ thống vận hành an toàn, chưa ghi nhận phản ánh sự cố kỹ thuật nào phù hợp với bộ lọc hiện tại.
            </p>
            <button
              type="button"
              className="btn-brand-primary mt-2"
              onClick={handleOpenAdd}
            >
              <Plus size={14} /> Tiếp Nhận Sự Cố Mới
            </button>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th style={{ width: 85 }}>Mã Yêu Cầu</th>
                  <th>Căn Hộ & Cư Dân</th>
                  <th>Tiêu Đề & Nội Dung Sự Cố</th>
                  <th>Danh Mục</th>
                  <th>Mức Độ</th>
                  <th>Thời Gian Gửi</th>
                  <th>Trạng Thái</th>
                  <th style={{ textAlign: "right", width: 140 }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {displayRequests.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedRequest(item)}
                    style={{ cursor: "pointer" }}
                    className="hover:bg-blue-50/40 transition-colors"
                  >
                    <td>
                      <span className="font-mono text-xs font-semibold bg-stone-100 px-2 py-0.5 rounded text-stone-800">
                        #{item.id}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="apartment-cell">
                          <span className="apt-badge font-bold">
                            {item.apartmentCode || `Căn #${item.apartmentId}`}
                          </span>
                        </div>
                        <div>
                          <span className="resident-name-title font-semibold text-stone-900">
                            {item.residentName || "Cư dân căn hộ"}
                          </span>
                          <span className="resident-sub-info text-xs text-stone-500">
                            {item.buildingName ? `${item.buildingName} • ` : ""}
                            {item.phone || "Chưa có SĐT"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="resident-name-title font-medium text-stone-900">
                        {item.title}
                      </span>
                      {item.description && (
                        <span className="resident-sub-info text-xs text-stone-500 line-clamp-1">
                          {item.description}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="text-xs font-semibold text-stone-800">
                        {getCategoryName(item.category)}
                      </span>
                    </td>
                    <td>{renderPriorityBadge(item.priority)}</td>
                    <td>
                      <span className="text-xs text-stone-500">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString("vi-VN", {
                              hour: "2-digit",
                              minute: "2-digit",
                              day: "2-digit",
                              month: "2-digit",
                            })
                          : "--"}
                      </span>
                    </td>
                    <td>{renderStatusBadge(item.status)}</td>
                    <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        {/* 1. Nếu đang PENDING: nút Tiếp nhận & nút Từ chối */}
                        {item.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              className="table-action-btn text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                              title="Tiếp nhận yêu cầu"
                              onClick={() => handleApprove(item)}
                            >
                              <Check size={14} />
                            </button>
                            <button
                              type="button"
                              className="table-action-btn text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                              title="Từ chối yêu cầu"
                              onClick={() => handleReject(item)}
                            >
                              <XCircle size={14} />
                            </button>
                          </>
                        )}

                        {/* 2. Nếu đang APPROVED: nút Bắt đầu xử lý */}
                        {item.status === "APPROVED" && (
                          <button
                            type="button"
                            className="table-action-btn text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                            title="Bắt đầu xử lý sự cố"
                            onClick={() => handleStart(item)}
                          >
                            <Play size={14} />
                          </button>
                        )}

                        {/* 3. Nếu đang IN_PROGRESS: nút Nghiệm thu hoàn thành */}
                        {item.status === "IN_PROGRESS" && (
                          <button
                            type="button"
                            className="table-action-btn text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                            title="Nghiệm thu hoàn thành"
                            onClick={() => handleComplete(item)}
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        )}

                        {/* Nút Xem chi tiết */}
                        <button
                          type="button"
                          className="table-action-btn text-stone-600 hover:text-stone-900"
                          title="Xem chi tiết"
                          onClick={() => setSelectedRequest(item)}
                        >
                          <Eye size={14} />
                        </button>

                        {/* Nút Xóa yêu cầu */}
                        <button
                          type="button"
                          className="table-action-btn text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                          title="Xóa yêu cầu"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Phân trang đồng bộ */}
            <ApartmentPagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              loading={loading}
              setCurrentPage={setCurrentPage}
              setPageSize={setPageSize}
            />
          </div>
        )}
      </div>

      {/* ================= MODAL CHI TIẾT YÊU CẦU ================= */}
      <MaintenanceDetailModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onApprove={handleApprove}
        onReject={handleReject}
        onStartProgress={handleStart}
        onComplete={handleComplete}
        getCategoryName={getCategoryName}
        getStatusBadge={renderStatusBadge}
        getPriorityBadge={renderPriorityBadge}
      />

      {/* ================= MODAL THÊM YÊU CẦU MỚI ================= */}
      <MaintenanceFormModal
        show={showModal}
        onClose={() => setShowModal(false)}
        formData={formData}
        setFormData={setFormData}
        apartments={apartments}
        submitting={submitting}
        onSubmit={handleSubmit}
      />

      {/* ================= MODAL XÁC NHẬN XÓA ================= */}
      <MaintenanceDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />
    </div>
  );
}

export default MaintenanceRequestList;
