import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Wrench,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Eye,
  ShieldAlert
} from "lucide-react";
import ApartmentPagination from "../../components/common/Pagination";
import MaintenanceDetailModal from "../../components/maintenance/MaintenanceDetailModal";
import MaintenanceFormModal from "../../components/maintenance/MaintenanceFormModal";
import maintenanceApi from "../../api/maintenanceApi";
import apartmentApi from "../../api/apartmentApi";
import { toast } from "react-toastify";

export default function SecurityIncidentList() {
  const [requests, setRequests] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    apartmentId: "",
    category: "OTHER",
    priority: "HIGH",
    title: "",
    description: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, aptRes] = await Promise.allSettled([
        maintenanceApi.getAll(),
        apartmentApi.getAll({ size: 500 }),
      ]);

      if (reqRes.status === "fulfilled") {
        const raw = reqRes.value?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        setRequests(list);
      }

      if (aptRes.status === "fulfilled") {
        const rawApt = aptRes.value?.data;
        const listApt = Array.isArray(rawApt) ? rawApt : rawApt?.content || rawApt?.data || [];
        setApartments(listApt);
      }
    } catch (err) {
      console.error("Lỗi tải danh sách sự cố:", err);
      toast.error("Không thể tải dữ liệu sự cố!");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const total = requests.length;
    const urgent = requests.filter(
      (r) =>
        (r.priority === "URGENT" || r.priority === "HIGH") &&
        r.status !== "COMPLETED" &&
        r.status !== "CANCELLED"
    ).length;
    const pending = requests.filter((r) => r.status === "PENDING").length;
    const completed = requests.filter((r) => r.status === "COMPLETED").length;
    return { total, urgent, pending, completed };
  }, [requests]);

  const handleOpenCreate = () => {
    setFormData({
      apartmentId: apartments[0]?.id || "",
      category: "OTHER",
      priority: "HIGH",
      title: "",
      description: "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.apartmentId) {
      toast.warning("Vui lòng chọn căn hộ / khu vực liên quan!");
      return;
    }
    if (!formData.title.trim()) {
      toast.warning("Vui lòng nhập tiêu đề báo cáo sự cố!");
      return;
    }

    setSubmitting(true);
    try {
      await maintenanceApi.create({
        apartmentId: Number(formData.apartmentId),
        category: formData.category,
        priority: formData.priority,
        title: formData.title.trim(),
        description: formData.description.trim() || "Báo cáo từ bộ phận Bảo vệ / An ninh",
      });
      toast.success("Đã gửi báo cáo sự cố tới Ban Quản Lý thành công!");
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể gửi báo cáo sự cố!");
    } finally {
      setSubmitting(false);
    }
  };

  const getCategoryName = (cat) => {
    switch (cat) {
      case "WATER":
        return "Cấp thoát nước";
      case "ELECTRICITY":
        return "Hệ thống điện";
      case "ELEVATOR":
        return "Thang máy";
      case "INTERNET":
        return "Mạng / Viễn thông";
      case "OTHER":
        return "An ninh / Khu vực chung";
      default:
        return cat || "Khác";
    }
  };

  const getPriorityBadge = (pr) => {
    switch (pr) {
      case "URGENT":
        return <span className="status-pill danger">Khẩn cấp</span>;
      case "HIGH":
        return <span className="status-pill warning">Ưu tiên cao</span>;
      case "MEDIUM":
        return <span className="status-pill info">Bình thường</span>;
      case "LOW":
        return <span className="status-pill">Thấp</span>;
      default:
        return <span className="status-pill">{pr}</span>;
    }
  };

  const getStatusBadge = (st) => {
    switch (st) {
      case "PENDING":
        return (
          <span className="status-pill warning">
            <Clock size={11} /> Chờ tiếp nhận
          </span>
        );
      case "APPROVED":
        return <span className="status-pill info">Đã tiếp nhận</span>;
      case "IN_PROGRESS":
        return (
          <span className="status-pill info">
            <Wrench size={11} /> Đang xử lý
          </span>
        );
      case "COMPLETED":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={11} /> Đã hoàn thành
          </span>
        );
      case "REJECTED":
      case "CANCELLED":
        return <span className="status-pill danger">Đã hủy / Từ chối</span>;
      default:
        return <span className="status-pill">{st}</span>;
    }
  };

  const filteredList = useMemo(() => {
    return requests
      .filter((r) => {
        const kw = searchTerm.trim().toLowerCase();
        if (kw) {
          const title = String(r.title || "").toLowerCase();
          const apt = String(r.apartmentCode || "").toLowerCase();
          const desc = String(r.description || "").toLowerCase();
          if (!title.includes(kw) && !apt.includes(kw) && !desc.includes(kw)) {
            return false;
          }
        }
        if (filterStatus !== "all" && r.status !== filterStatus) return false;
        if (filterPriority !== "all" && r.priority !== filterPriority) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [requests, searchTerm, filterStatus, filterPriority]);

  useEffect(() => {
    setCurrentPage(0);
  }, [searchTerm, filterStatus, filterPriority]);

  const paginatedList = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage, pageSize]);

  return (
    <div className="management-container">
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Báo Cáo Sự Cố Tuần Tra & Kỹ Thuật</h1>
          <p className="dash-heading-subtitle">
            Theo dõi sự cố hạ tầng trong tòa nhà và gửi báo cáo khẩn cấp (hỏng barie, cháy đèn, sự cố an ninh) tới Ban Quản Lý.
          </p>
        </div>

        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          <button
            type="button"
            className="btn-brand-primary"
            onClick={handleOpenCreate}
          >
            <Plus size={14} /> Báo Cáo Sự Cố Mới
          </button>
        </div>
      </div>

      {/* KPI Cards chuẩn .kpi-cards-grid */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tổng Sự Cố Ghi Nhận</span>
            <div className="kpi-icon-pill">
              <ShieldAlert size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums">{stats.total}</div>
          <div className="kpi-card-meta">
            <span>Toàn bộ sự cố trong hệ thống</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Ưu Tiên Cao / Khẩn</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: stats.urgent > 0 ? "var(--ad-danger-bg)" : undefined,
                borderColor: stats.urgent > 0 ? "var(--ad-danger-border)" : undefined,
                color: stats.urgent > 0 ? "var(--ad-danger)" : undefined,
              }}
            >
              <AlertTriangle size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number tabular-nums"
            style={{ color: stats.urgent > 0 ? "var(--ad-danger)" : undefined }}
          >
            {stats.urgent}
          </div>
          <div className="kpi-card-meta">
            <span>Cần theo dõi sát trong ca trực</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Chờ BQL Tiếp Nhận</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: stats.pending > 0 ? "var(--ad-warning-bg)" : undefined,
                borderColor: stats.pending > 0 ? "var(--ad-warning-border)" : undefined,
                color: stats.pending > 0 ? "var(--ad-warning)" : undefined,
              }}
            >
              <Clock size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number tabular-nums"
            style={{ color: stats.pending > 0 ? "var(--ad-warning)" : undefined }}
          >
            {stats.pending}
          </div>
          <div className="kpi-card-meta">
            <span>Đang đợi kỹ thuật phân công</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đã Khắc Phục</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: "var(--ad-success-bg)",
                borderColor: "var(--ad-success-border)",
                color: "var(--ad-success)",
              }}
            >
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums" style={{ color: "var(--ad-success)" }}>
            {stats.completed}
          </div>
          <div className="kpi-card-meta">
            <span>Hoàn tất xử lý kỹ thuật</span>
          </div>
        </div>
      </div>

      {/* Bộ lọc & Bảng */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="table-search-input" style={{ width: 280 }}>
            <Search size={14} className="text-stone-400 shrink-0" />
            <input
              type="text"
              placeholder="Tìm tiêu đề sự cố, mã căn hộ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Tìm kiếm sự cố tuần tra"
            />
          </div>

          <div className="table-filter-group">
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="filter-select"
              aria-label="Lọc theo mức độ ưu tiên"
            >
              <option value="all">Tất cả mức độ</option>
              <option value="URGENT">Khẩn cấp</option>
              <option value="HIGH">Ưu tiên cao</option>
              <option value="MEDIUM">Bình thường</option>
              <option value="LOW">Thấp</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="filter-select"
              aria-label="Lọc theo trạng thái"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="PENDING">Chờ tiếp nhận</option>
              <option value="APPROVED">Đã tiếp nhận</option>
              <option value="IN_PROGRESS">Đang xử lý</option>
              <option value="COMPLETED">Đã hoàn thành</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách sự cố...</span>
          </div>
        ) : paginatedList.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <ShieldAlert size={26} />
            </div>
            <div className="empty-state-title">Chưa có sự cố nào phù hợp</div>
            <p className="empty-state-desc">
              Không tìm thấy sự cố nào khớp bộ lọc hiện tại. Nhấn "Báo Cáo Sự Cố Mới" nếu cần ghi nhận sự cố tuần tra.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Sự Cố / Yêu Cầu</th>
                  <th>Vị Trí / Căn Hộ</th>
                  <th>Phân Loại</th>
                  <th>Mức Độ</th>
                  <th>Trạng Thái</th>
                  <th>Thời Gian Ghi Nhận</th>
                  <th>Chi Tiết</th>
                </tr>
              </thead>
              <tbody>
                {paginatedList.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="resident-name-title">{item.title}</span>
                      <span className="resident-sub-info line-clamp-1 max-w-xs" title={item.description}>
                        {item.description}
                      </span>
                    </td>
                    <td>
                      <span className="apt-badge">
                        {item.apartmentCode || `Căn hộ #${item.apartmentId}`}
                      </span>
                      {item.buildingName && (
                        <span className="resident-sub-info block mt-0.5">{item.buildingName}</span>
                      )}
                    </td>
                    <td className="text-stone-700 font-medium">{getCategoryName(item.category)}</td>
                    <td>{getPriorityBadge(item.priority)}</td>
                    <td>{getStatusBadge(item.status)}</td>
                    <td className="text-stone-500 tabular-nums">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            day: "2-digit",
                            month: "2-digit",
                          })
                        : "---"}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => setSelectedRequest(item)}
                        className="btn-secondary"
                        style={{ padding: "5px 10px", fontSize: 12 }}
                      >
                        <Eye size={13} /> Xem
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredList.length > 0 && (
          <ApartmentPagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredList.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(0);
            }}
          />
        )}
      </div>

      <MaintenanceFormModal
        show={showModal}
        onClose={() => setShowModal(false)}
        editingItem={null}
        formData={formData}
        setFormData={setFormData}
        apartments={apartments}
        submitting={submitting}
        onSubmit={handleSubmit}
      />

      <MaintenanceDetailModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        getCategoryName={getCategoryName}
        getStatusBadge={getStatusBadge}
        getPriorityBadge={getPriorityBadge}
        readOnly={true}
      />
    </div>
  );
}
