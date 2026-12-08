import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Car,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  ShieldAlert,
  AlertCircle,
  Eye,
  Phone,
  Home
} from "lucide-react";
import vehicleApi from "../../api/vehicleApi";
import VehicleDetailModal from "../../components/vehicles/VehicleDetailModal";
import ApartmentPagination from "../../components/common/Pagination";
import { toast } from "react-toastify";

export default function SecurityVehicleLookup() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vehicleApi.getAll({ size: 500 });
      const raw = res?.data?.data || res?.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.content)
        ? raw.content
        : [];
      setVehicles(list);
    } catch (err) {
      console.error("Lỗi tải danh sách xe:", err);
      toast.error(err.response?.data?.message || "Không thể tải dữ liệu phương tiện!");
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const stats = useMemo(() => {
    const total = vehicles.length;
    const active = vehicles.filter((v) => v.status === "ACTIVE").length;
    const inactive = vehicles.filter((v) => v.status === "INACTIVE").length;
    const pending = vehicles.filter((v) => v.status === "PENDING").length;
    return { total, active, inactive, pending };
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const kw = searchTerm.trim().toLowerCase();
      if (kw) {
        const plate = String(v.licensePlate || "").toLowerCase();
        const owner = String(v.residentName || "").toLowerCase();
        const phone = String(v.residentPhone || "").toLowerCase();
        const apt = String(v.apartmentCode || "").toLowerCase();
        const brand = String(v.brand || "").toLowerCase();
        if (
          !plate.includes(kw) &&
          !owner.includes(kw) &&
          !phone.includes(kw) &&
          !apt.includes(kw) &&
          !brand.includes(kw)
        ) {
          return false;
        }
      }
      if (filterType !== "all" && v.vehicleType !== filterType) return false;
      if (filterStatus !== "all" && v.status !== filterStatus) return false;
      return true;
    });
  }, [vehicles, searchTerm, filterType, filterStatus]);

  useEffect(() => {
    setCurrentPage(0);
  }, [searchTerm, filterType, filterStatus]);

  const paginatedList = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredVehicles.slice(start, start + pageSize);
  }, [filteredVehicles, currentPage, pageSize]);

  const renderTypeBadge = (type) => {
    switch (type) {
      case "CAR":
        return <span className="status-pill info">Ô tô</span>;
      case "MOTORBIKE":
        return <span className="status-pill">Xe máy</span>;
      case "ELECTRIC_BIKE":
        return <span className="status-pill warning">Xe đạp điện</span>;
      case "BICYCLE":
        return <span className="status-pill">Xe đạp</span>;
      default:
        return <span className="status-pill">{type || "--"}</span>;
    }
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={11} /> Hợp lệ • Mở barie
          </span>
        );
      case "PENDING":
        return (
          <span className="status-pill warning">
            <Clock size={11} /> Chờ BQL duyệt
          </span>
        );
      case "INACTIVE":
        return (
          <span className="status-pill danger">
            <ShieldAlert size={11} /> Thẻ bị khóa • Cảnh báo
          </span>
        );
      case "REJECTED":
        return (
          <span className="status-pill danger">
            <AlertCircle size={11} /> Đã từ chối
          </span>
        );
      default:
        return <span className="status-pill">{status}</span>;
    }
  };

  return (
    <div className="management-container">
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Tra Cứu Phương Tiện & Kiểm Soát Bãi Xe</h1>
          <p className="dash-heading-subtitle">
            Kiểm tra nhanh biển số xe hợp lệ tại barie cổng / hầm gửi xe và tra cứu SĐT chủ xe khi cần di dời phương tiện.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={fetchVehicles}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
        </div>
      </div>

      {/* KPI Cards chuẩn .kpi-cards-grid */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tổng Xe Đăng Ký</span>
            <div className="kpi-icon-pill">
              <Car size={16} />
            </div>
          </div>
          <div className="kpi-card-number tabular-nums">{stats.total}</div>
          <div className="kpi-card-meta">
            <span>Phương tiện trong hệ thống</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Thẻ Hợp Lệ (ACTIVE)</span>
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
            {stats.active}
          </div>
          <div className="kpi-card-meta">
            <span>Được phép ra vào hầm xe</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Thẻ Đang Khóa</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: stats.inactive > 0 ? "var(--ad-danger-bg)" : undefined,
                borderColor: stats.inactive > 0 ? "var(--ad-danger-border)" : undefined,
                color: stats.inactive > 0 ? "var(--ad-danger)" : undefined,
              }}
            >
              <ShieldAlert size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number tabular-nums"
            style={{ color: stats.inactive > 0 ? "var(--ad-danger)" : undefined }}
          >
            {stats.inactive}
          </div>
          <div className="kpi-card-meta">
            <span>Cần lưu ý tại barie kiểm soát</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đang Chờ Duyệt</span>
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
            <span>Chờ Ban Quản Lý cấp thẻ RFID</span>
          </div>
        </div>
      </div>

      {/* Bộ lọc & Bảng phương tiện */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="table-search-input" style={{ width: 320 }}>
            <Search size={14} className="text-stone-400 shrink-0" />
            <input
              type="text"
              placeholder="Gõ biển số xe (29A-...), căn hộ hoặc SĐT..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Tra cứu biển số xe, căn hộ hoặc SĐT chủ xe"
            />
          </div>

          <div className="table-filter-group">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="filter-select"
              aria-label="Lọc theo loại xe"
            >
              <option value="all">Tất cả loại xe</option>
              <option value="CAR">Ô tô</option>
              <option value="MOTORBIKE">Xe máy</option>
              <option value="ELECTRIC_BIKE">Xe đạp điện</option>
              <option value="BICYCLE">Xe đạp</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="filter-select"
              aria-label="Lọc theo trạng thái thẻ"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="ACTIVE">Hợp lệ (ACTIVE)</option>
              <option value="INACTIVE">Tạm khóa thẻ</option>
              <option value="PENDING">Chờ duyệt</option>
              <option value="REJECTED">Đã từ chối</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách phương tiện...</span>
          </div>
        ) : paginatedList.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Car size={26} />
            </div>
            <div className="empty-state-title">Không tìm thấy phương tiện</div>
            <p className="empty-state-desc">
              Không có biển số xe hay chủ xe nào khớp với từ khóa tra cứu hiện tại.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Biển Số & Thông Tin Xe</th>
                  <th>Loại Xe</th>
                  <th>Căn Hộ</th>
                  <th>Chủ Phương Tiện & SĐT</th>
                  <th>Quyền Qua Cổng</th>
                  <th>Chi Tiết</th>
                </tr>
              </thead>
              <tbody>
                {paginatedList.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <div className="plate-badge">{v.licensePlate || "KHÔNG BIỂN"}</div>
                      <div className="resident-sub-info mt-1">
                        {[v.brand, v.color].filter(Boolean).join(" • ") || "Chưa cập nhật hãng/màu"}
                      </div>
                    </td>
                    <td>{renderTypeBadge(v.vehicleType)}</td>
                    <td>
                      <span className="apt-badge inline-flex items-center gap-1">
                        <Home size={11} /> {v.apartmentCode || "---"}
                      </span>
                      {v.buildingName && (
                        <span className="resident-sub-info block mt-0.5">{v.buildingName}</span>
                      )}
                    </td>
                    <td>
                      <span className="resident-name-title">{v.residentName || "Chưa rõ"}</span>
                      <span className="resident-sub-info inline-flex items-center gap-1 font-mono tabular-nums text-emerald-700 font-semibold">
                        <Phone size={10} /> {v.residentPhone || "Chưa có SĐT"}
                      </span>
                    </td>
                    <td>{renderStatusBadge(v.status)}</td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => setSelectedVehicle(v)}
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

        {filteredVehicles.length > 0 && (
          <ApartmentPagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredVehicles.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(0);
            }}
          />
        )}
      </div>

      <VehicleDetailModal
        vehicle={selectedVehicle}
        onClose={() => setSelectedVehicle(null)}
        readOnly={true}
      />
    </div>
  );
}
