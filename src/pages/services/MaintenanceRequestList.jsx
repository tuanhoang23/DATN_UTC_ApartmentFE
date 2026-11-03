import React, { useState, useMemo } from "react";
import {
  Wrench,
  Plus,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  AlertCircle,
  X,
  Edit2,
  Trash2,
  User,
  Phone,
  Home,
  MessageSquare,
  Calendar,
  Send
} from "lucide-react";
import ApartmentPagination from "../../components/common/Pagination";
import MaintenanceDetailModal from "../../components/maintenance/MaintenanceDetailModal";
import MaintenanceFormModal from "../../components/maintenance/MaintenanceFormModal";
import MaintenanceDeleteModal from "../../components/maintenance/MaintenanceDeleteModal";
import { toast } from "react-toastify";

// Dữ liệu mẫu các yêu cầu kỹ thuật thực tế trong chung cư
const initialMockRequests = [
  {
    id: "REQ-4012",
    apartmentCode: "B-0802",
    buildingName: "Tháp B",
    residentName: "Trần Thị Mai",
    phone: "0912.888.999",
    category: "PLUMBING", // PLUMBING (Điện nước), ELECTRICAL (Điện dân dụng), CARDS (Thẻ an ninh), CARPENTRY (Cửa nhôm kính), OTHER
    title: "Rò rỉ ống nước khu vực ban công",
    description: "Nước từ hộp kỹ thuật ban công chảy tràn ra sàn gạch, cần thợ kiểm tra xử lý gấp.",
    priority: "HIGH", // HIGH (Khẩn cấp), MEDIUM (Bình thường), LOW (Thấp)
    status: "IN_PROGRESS", // PENDING (Chờ duyệt), IN_PROGRESS (Đang xử lý), COMPLETED (Đã hoàn thành), CANCELLED (Đã hủy)
    assignedTechnician: "Lê Hoàng Long (Kỹ thuật nước)",
    createdAt: "21/10/2026 09:30",
    updatedAt: "21/10/2026 10:15",
    resolutionNotes: "Đang thay thế khớp nối PVC D27 bị nứt.",
  },
  {
    id: "REQ-4011",
    apartmentCode: "A-1204",
    buildingName: "Tháp A",
    residentName: "Nguyễn Văn An",
    phone: "0903.123.456",
    category: "ELECTRICAL",
    title: "Aptomat tổng bị nhảy liên tục",
    description: "Khi bật bình nóng lạnh và điều hòa thì aptomat tự ngắt.",
    priority: "HIGH",
    status: "PENDING",
    assignedTechnician: null,
    createdAt: "21/10/2026 11:00",
    updatedAt: "21/10/2026 11:00",
    resolutionNotes: "",
  },
  {
    id: "REQ-4010",
    apartmentCode: "A-0305",
    buildingName: "Tháp A",
    residentName: "Lê Hoàng Long",
    phone: "0988.777.666",
    category: "CARDS",
    title: "Đăng ký cấp mới 02 thẻ từ thang máy",
    description: "Gia đình có người giúp việc mới cần cấp thêm 02 thẻ thang máy tầng 3.",
    priority: "LOW",
    status: "COMPLETED",
    assignedTechnician: "Phạm Hữu Đạt (Lễ tân/An ninh)",
    createdAt: "20/10/2026 14:20",
    updatedAt: "20/10/2026 16:00",
    resolutionNotes: "Đã kích hoạt 02 thẻ RFID mã #8841 và #8842, cư dân đã nhận tại sảnh.",
  },
  {
    id: "REQ-4009",
    apartmentCode: "B-1403",
    buildingName: "Tháp B",
    residentName: "Đỗ Quốc Huy",
    phone: "0908.222.111",
    category: "CARPENTRY",
    title: "Khóa cửa ra vào phòng ngủ bị kẹt chốt",
    description: "Chốt vặn cửa từ bên trong bị rít, không khóa chốt được.",
    priority: "MEDIUM",
    status: "IN_PROGRESS",
    assignedTechnician: "Nguyễn Văn Hùng (Tổ Mộc/Nhôm kính)",
    createdAt: "19/10/2026 16:45",
    updatedAt: "20/10/2026 09:00",
    resolutionNotes: "Đã tháo ổ khóa tra dầu và căn chỉnh bản lề.",
  },
  {
    id: "REQ-4008",
    apartmentCode: "A-0708",
    buildingName: "Tháp A",
    residentName: "Vũ Hoài Thu",
    phone: "0977.444.333",
    category: "PLUMBING",
    title: "Mùi hôi từ đường thoát sàn vệ sinh chung",
    description: "Họng ga thoát sàn bị khô bẫy nước bốc mùi hôi ngược lên.",
    priority: "MEDIUM",
    status: "COMPLETED",
    assignedTechnician: "Lê Hoàng Long (Kỹ thuật nước)",
    createdAt: "18/10/2026 08:30",
    updatedAt: "18/10/2026 11:30",
    resolutionNotes: "Đã thay phễu thoát sàn khử mùi Inox 304 mới.",
  },
];

function MaintenanceRequestList() {
  const [requests, setRequests] = useState(initialMockRequests);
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

  // Modal Tạo / Cập nhật
  const [showModal, setShowModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [formData, setFormData] = useState({
    apartmentCode: "",
    buildingName: "Tháp A",
    residentName: "",
    phone: "",
    category: "PLUMBING",
    title: "",
    description: "",
    priority: "MEDIUM",
    status: "PENDING",
    assignedTechnician: "",
    resolutionNotes: "",
  });

  // Modal Xác nhận xóa
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Thống kê nhanh
  const stats = useMemo(() => {
    const total = requests.length;
    const pending = requests.filter((r) => r.status === "PENDING").length;
    const inProgress = requests.filter((r) => r.status === "IN_PROGRESS").length;
    const completed = requests.filter((r) => r.status === "COMPLETED").length;
    return { total, pending, inProgress, completed };
  }, [requests]);

  // Lọc dữ liệu
  const filteredRequests = useMemo(() => {
    return requests.filter((item) => {
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        item.id.toLowerCase().includes(term) ||
        item.apartmentCode.toLowerCase().includes(term) ||
        item.title.toLowerCase().includes(term) ||
        item.residentName.toLowerCase().includes(term);

      const matchCategory = filterCategory === "all" || item.category === filterCategory;
      const matchStatus = filterStatus === "all" || item.status === filterStatus;
      const matchPriority = filterPriority === "all" || item.priority === filterPriority;

      return matchSearch && matchCategory && matchStatus && matchPriority;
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
    setEditingRequest(null);
    setFormData({
      apartmentCode: "",
      buildingName: "Tháp A",
      residentName: "",
      phone: "",
      category: "PLUMBING",
      title: "",
      description: "",
      priority: "MEDIUM",
      status: "PENDING",
      assignedTechnician: "",
      resolutionNotes: "",
    });
    setShowModal(true);
  };

  // Mở modal sửa
  const handleOpenEdit = (item) => {
    setEditingRequest(item);
    setFormData({
      apartmentCode: item.apartmentCode,
      buildingName: item.buildingName,
      residentName: item.residentName,
      phone: item.phone,
      category: item.category,
      title: item.title,
      description: item.description,
      priority: item.priority,
      status: item.status,
      assignedTechnician: item.assignedTechnician || "",
      resolutionNotes: item.resolutionNotes || "",
    });
    setShowModal(true);
  };

  // Submit Lưu yêu cầu
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.warning("Vui lòng nhập tiêu đề sự cố!");
      return;
    }

    if (editingRequest) {
      setRequests((prev) =>
        prev.map((r) =>
          r.id === editingRequest.id
            ? {
                ...r,
                ...formData,
                updatedAt: new Date().toLocaleString("vi-VN"),
              }
            : r
        )
      );
      toast.success("Cập nhật yêu cầu kỹ thuật thành công!");
    } else {
      const nextId = `REQ-${Math.floor(4000 + Math.random() * 900)}`;
      const newReq = {
        id: nextId,
        ...formData,
        createdAt: new Date().toLocaleString("vi-VN"),
        updatedAt: new Date().toLocaleString("vi-VN"),
      };
      setRequests((prev) => [newReq, ...prev]);
      toast.success("Tiếp nhận yêu cầu kỹ thuật mới thành công!");
    }
    setShowModal(false);
  };

  // Cập nhật nhanh trạng thái
  const handleQuickStatusChange = (req, newStatus) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: newStatus,
              updatedAt: new Date().toLocaleString("vi-VN"),
              resolutionNotes:
                newStatus === "COMPLETED"
                  ? r.resolutionNotes || "Đã hoàn thành và nghiệm thu với chủ hộ."
                  : r.resolutionNotes,
            }
          : r
      )
    );
    setSelectedRequest(null);
    toast.success(`Đã cập nhật trạng thái yêu cầu ${req.id}!`);
  };

  // Xóa yêu cầu
  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setRequests((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    toast.success(`Đã xóa yêu cầu ${deleteTarget.id}!`);
    setDeleteTarget(null);
  };

  // Render Category Name
  const getCategoryName = (cat) => {
    switch (cat) {
      case "PLUMBING":
        return "Điện nước";
      case "ELECTRICAL":
        return "Hệ thống điện";
      case "CARDS":
        return "Thẻ từ & An ninh";
      case "CARPENTRY":
        return "Cửa & Nhôm kính";
      default:
        return "Khác";
    }
  };

  // Render Status Badge
  const renderStatusBadge = (st) => {
    switch (st) {
      case "COMPLETED":
        return <span className="status-pill success">Đã xong</span>;
      case "IN_PROGRESS":
        return <span className="status-pill warning">Đang xử lý</span>;
      case "PENDING":
        return <span className="status-pill info">Chờ duyệt</span>;
      case "CANCELLED":
        return <span className="status-pill danger">Đã hủy</span>;
      default:
        return <span className="status-pill info">{st}</span>;
    }
  };

  // Render Priority Badge
  const renderPriorityBadge = (pr) => {
    switch (pr) {
      case "HIGH":
        return <span className="text-rose-600 font-semibold text-xs flex items-center gap-1">● Khẩn cấp</span>;
      case "MEDIUM":
        return <span className="text-amber-600 font-semibold text-xs flex items-center gap-1">● Bình thường</span>;
      case "LOW":
        return <span className="text-stone-500 font-semibold text-xs flex items-center gap-1">● Thấp</span>;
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
            Tiếp nhận báo cáo sự cố điện nước, thiết bị căn hộ và phân công kỹ thuật viên tòa nhà xử lý.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 300);
            }}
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
            <span className="kpi-card-title">Chờ Phân Công</span>
            <div className="kpi-icon-pill text-blue-600 bg-blue-50">
              <Clock size={18} />
            </div>
          </div>
          <div className="kpi-card-number text-blue-700">{stats.pending} Yêu cầu</div>
          <div className="kpi-card-meta">
            <span className="status-pill info">Cần xử lý ngay</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đang Sửa Chữa</span>
            <div className="kpi-icon-pill text-amber-600 bg-amber-50">
              <Wrench size={18} />
            </div>
          </div>
          <div className="kpi-card-number text-amber-700">{stats.inProgress} Đang làm</div>
          <div className="kpi-card-meta">
            <span className="status-pill warning">Kỹ thuật viên tại căn hộ</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đã Hoàn Thành</span>
            <div className="kpi-icon-pill text-emerald-600 bg-emerald-50">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-card-number text-emerald-700">{stats.completed} Đã xong</div>
          <div className="kpi-card-meta">
            <span className="status-pill success">Nghiệm thu 100%</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tỷ Lệ Xử Lý Đúng Hạn</span>
            <div className="kpi-icon-pill text-stone-700 bg-stone-100">
              <AlertCircle size={18} />
            </div>
          </div>
          <div className="kpi-card-number text-stone-900">96.5%</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">Mục tiêu {">"} 95%</span>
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
                placeholder="Tìm mã số, căn hộ, nội dung sự cố..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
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
              <option value="all">Tất cả danh mục</option>
              <option value="PLUMBING">Điện nước</option>
              <option value="ELECTRICAL">Hệ thống điện</option>
              <option value="CARDS">Thẻ từ & An ninh</option>
              <option value="CARPENTRY">Cửa & Nhôm kính</option>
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
              <option value="PENDING">Chờ duyệt</option>
              <option value="IN_PROGRESS">Đang xử lý</option>
              <option value="COMPLETED">Đã hoàn thành</option>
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
              <option value="all">Tất cả mức độ</option>
              <option value="HIGH">Khẩn cấp</option>
              <option value="MEDIUM">Bình thường</option>
              <option value="LOW">Thấp</option>
            </select>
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
            <div className="empty-state-title">Không có sự cố nào cần xử lý</div>
            <p className="empty-state-desc">
              Hệ thống vận hành an toàn, chưa ghi nhận phản ánh kỹ thuật nào từ cư dân.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Mã Yêu Cầu</th>
                  <th>Căn Hộ Báo Cáo</th>
                  <th>Nội Dung Sự Cố</th>
                  <th>Danh Mục</th>
                  <th>Mức Độ</th>
                  <th>Kỹ Thuật Phụ Trách</th>
                  <th>Trạng Thái</th>
                  <th style={{ textAlign: "right" }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {displayRequests.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedRequest(item)}
                    style={{ cursor: "pointer" }}
                    className="hover:bg-stone-50 transition-colors"
                  >
                    <td>
                      <span className="font-mono text-xs font-semibold bg-stone-100 px-2 py-0.5 rounded text-stone-800">
                        {item.id}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="apartment-cell">
                          <span className="apt-badge">{item.apartmentCode}</span>
                        </div>
                        <div>
                          <span className="resident-name-title">{item.residentName}</span>
                          <span className="resident-sub-info">
                            {item.buildingName} • {item.phone}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="resident-name-title">{item.title}</span>
                      <span className="resident-sub-info line-clamp-1">{item.description}</span>
                    </td>
                    <td>
                      <span className="text-xs font-medium text-stone-700">
                        {getCategoryName(item.category)}
                      </span>
                    </td>
                    <td>{renderPriorityBadge(item.priority)}</td>
                    <td>
                      <span className="text-xs text-stone-700">
                        {item.assignedTechnician || <em className="text-stone-400">Chưa phân công</em>}
                      </span>
                    </td>
                    <td>{renderStatusBadge(item.status)}</td>
                    <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="table-action-btn"
                          title="Chỉnh sửa yêu cầu"
                          onClick={() => handleOpenEdit(item)}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="table-action-btn text-rose-600 hover:text-rose-700"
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

            {/* Phân trang */}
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
        onQuickStatusChange={handleQuickStatusChange}
        getCategoryName={getCategoryName}
        getStatusBadge={renderStatusBadge}
        getPriorityBadge={renderPriorityBadge}
      />

      {/* ================= MODAL THÊM / SỬA YÊU CẦU ================= */}
      <MaintenanceFormModal
        show={showModal}
        onClose={() => setShowModal(false)}
        editingItem={editingRequest}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
      />

      {/* ================= MODAL XÁC NHẬN XÓA ================= */}
      <MaintenanceDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default MaintenanceRequestList;