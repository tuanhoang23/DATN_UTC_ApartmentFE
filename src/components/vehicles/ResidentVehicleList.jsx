import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Car,
  Plus,
  RefreshCw,
  CreditCard,
  MapPin,
  CheckCircle2,
  Clock,
  ShieldAlert,
  AlertCircle,
  Info,
  Eye
} from "lucide-react";
import vehicleApi, { calculateVehicleMonthlyFee } from "../../api/vehicleApi";
import ResidentRegisterVehicleModal from "./ResidentRegisterVehicleModal";
import VehicleDetailModal from "./VehicleDetailModal";
import { toast } from "react-toastify";

export default function ResidentVehicleList({
  apartmentId = null,
  apartmentCode = "",
  residentName = "",
  buildingName = "",
  canManage = true,
}) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedDetailVehicle, setSelectedDetailVehicle] = useState(null);

  // Lấy mã căn hộ và tên cư dân từ dữ liệu thực tế nếu có, fallback về props
  const displayApartmentCode = vehicles[0]?.apartmentCode || apartmentCode;
  const displayResidentName = vehicles[0]?.residentName || residentName;

  // Tải danh sách xe của cư dân từ API Backend
  const fetchMyVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vehicleApi.getMyVehicles();
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : raw?.content || [];
      setVehicles(list);
    } catch (err) {
      console.error("Lỗi tải danh sách phương tiện cá nhân:", err);
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyVehicles();
  }, [fetchMyVehicles]);

  // Thống kê nhanh
  const summary = useMemo(() => {
    const list = Array.isArray(vehicles) ? vehicles : [];
    const totalCount = list.length;
    const activeCount = list.filter((v) => v.status === "ACTIVE").length;
    const pendingCount = list.filter((v) => v.status === "PENDING").length;

    // Phí hàng tháng chỉ tính trên xe ACTIVE
    const monthlyTotalFee = list
      .filter((v) => v.status === "ACTIVE")
      .reduce((sum, v) => sum + calculateVehicleMonthlyFee(v.vehicleType), 0);

    return { totalCount, activeCount, pendingCount, monthlyTotalFee };
  }, [vehicles]);

  // Xử lý gửi đăng ký xe mới
  const handleRegisterSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await vehicleApi.register({
        ...formData,
        apartmentId: apartmentId ? Number(apartmentId) : formData.apartmentId,
      });
      toast.success(
        formData.status === "ACTIVE"
          ? `Đăng ký và kích hoạt thành công phương tiện "${formData.licensePlate}"!`
          : `Đã gửi yêu cầu đăng ký phương tiện "${formData.licensePlate}" đến Ban Quản Lý!`
      );
      setShowRegisterModal(false);
      fetchMyVehicles();
    } catch (err) {
      console.error("Lỗi đăng ký xe:", err);
      toast.error(err.response?.data?.message || "Không thể đăng ký phương tiện");
    } finally {
      setSubmitting(false);
    }
  };

  // Render Pill trạng thái
  const renderStatusBadge = (status) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={12} /> Đang hoạt động
          </span>
        );
      case "PENDING":
        return (
          <span className="status-pill warning">
            <Clock size={12} /> Chờ duyệt
          </span>
        );
      case "INACTIVE":
        return (
          <span className="status-pill danger">
            <ShieldAlert size={12} /> Tạm khóa thẻ
          </span>
        );
      case "REJECTED":
        return (
          <span className="status-pill danger">
            <AlertCircle size={12} /> Từ chối
          </span>
        );
      default:
        return <span className="status-pill">{status || "Chưa rõ"}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* ================= BANNER & HÀNH ĐỘNG ================= */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Phương Tiện & Thẻ Ra Vào Hầm Xe</h1>
          <p className="dash-heading-subtitle">
            Hồ sơ phương tiện đăng ký lưu thông căn hộ <strong>{displayApartmentCode}</strong> ({buildingName}) • Cư dân: <strong>{displayResidentName}</strong>. Quản lý thẻ từ RFID và vị trí đỗ.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={fetchMyVehicles}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          {canManage ? (
            <button
              type="button"
              className="btn-brand-primary"
              onClick={() => setShowRegisterModal(true)}
            >
              <Plus size={14} /> Đăng Ký Xe Mới
            </button>
          ) : (
            <button
              type="button"
              className="btn-secondary opacity-60 cursor-not-allowed"
              title="Căn hộ đang cho thuê. Người thuê căn hộ trực tiếp đăng ký phương tiện với BQL."
              onClick={() => toast.warning("Căn hộ đang cho thuê. Người thuê căn hộ trực tiếp đăng ký phương tiện.")}
            >
              <Plus size={14} /> Đăng Ký Xe (Đang cho thuê)
            </button>
          )}
        </div>
      </div>

      {!canManage && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
          <Info size={16} className="text-amber-600 shrink-0" />
          <span>
            <strong>Chế độ chỉ xem:</strong> Căn hộ này đang cho thuê. Quyền đăng ký và cấp thẻ gửi xe thuộc về người thuê căn hộ. Bạn chỉ có quyền theo dõi danh sách phương tiện.
          </span>
        </div>
      )}

      {/* ================= THẺ KPI TỔNG QUAN PHÍ ================= */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Phương Tiện Căn Hộ</span>
            <div className="kpi-icon-pill">
              <Car size={16} />
            </div>
          </div>
          <div className="kpi-card-number">{summary.totalCount}</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500 font-medium">
              <strong className="text-emerald-600">{summary.activeCount}</strong> phương tiện đã cấp thẻ RFID
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đang Chờ BQL Duyệt</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: summary.pendingCount > 0 ? "var(--ad-warning-border)" : undefined,
                color: summary.pendingCount > 0 ? "var(--ad-warning)" : undefined,
              }}
            >
              <Clock size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number"
            style={{ color: summary.pendingCount > 0 ? "var(--ad-warning)" : undefined }}
          >
            {summary.pendingCount}
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              {summary.pendingCount > 0 ? "BQL đang xét duyệt ô đỗ" : "Tất cả hồ sơ đã được duyệt"}
            </span>
          </div>
        </div>

        <div className="kpi-card" style={{ gridColumn: "span 2" }}>
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tổng Phí Giữ Xe Tháng Dự Kiến</span>
            <div className="kpi-icon-pill">
              <CreditCard size={16} />
            </div>
          </div>
          <div className="kpi-card-number font-mono text-emerald-800">
            {summary.monthlyTotalFee.toLocaleString("vi-VN")} ₫
            <span className="text-xs font-normal text-stone-500 ml-2">/ tháng</span>
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              Khoản phí sẽ được tự động kết chuyển vào thông báo phí dịch vụ hàng tháng của căn hộ.
            </span>
          </div>
        </div>
      </div>

      {/* ================= DANH SÁCH PHƯƠNG TIỆN DẠNG BẢNG NGANG ================= */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="box-title-group">
            <h2 className="text-base font-bold text-stone-900">
              Danh Sách Phương Tiện Đã Đăng Ký ({vehicles.length})
            </h2>
            <p>Theo dõi biển số, vị trí đỗ xe, mã thẻ từ RFID và mức phí gửi xe hàng tháng</p>
          </div>
          <span className="text-xs text-stone-500">
            Bấm &ldquo;Chi tiết&rdquo; hoặc chạm vào dòng để xem hồ sơ xe
          </span>
        </div>

        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải dữ liệu phương tiện căn hộ...</span>
          </div>
        ) : vehicles.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Car size={28} />
            </div>
            <div className="empty-state-title">Căn hộ chưa đăng ký phương tiện nào</div>
            <p className="empty-state-desc">
              Bạn có thể bấm vào nút &ldquo;Đăng Ký Xe Mới&rdquo; ở góc trên để gửi thông tin xe máy hoặc ô tô để được cấp thẻ gửi xe vào hầm.
            </p>
            {canManage && (
              <button
                type="button"
                className="btn-brand-primary mx-auto mt-2"
                onClick={() => setShowRegisterModal(true)}
              >
                <Plus size={15} /> Đăng Ký Phương Tiện Ngay
              </button>
            )}
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Biển số & Loại xe</th>
                  <th>Vị trí đỗ</th>
                  <th>Thẻ từ RFID</th>
                  <th>Phí dịch vụ</th>
                  <th>Ngày đăng ký</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => {
                  const fee = calculateVehicleMonthlyFee(v.vehicleType);
                  const typeLabel =
                    v.vehicleType === "CAR"
                      ? "Ô tô"
                      : v.vehicleType === "MOTORBIKE"
                      ? "Xe máy"
                      : v.vehicleType === "ELECTRIC_BIKE"
                      ? "Xe đạp điện"
                      : "Xe đạp";

                  return (
                    <tr
                      key={v.id}
                      onClick={() => setSelectedDetailVehicle(v)}
                      className="cursor-pointer"
                    >
                      <td>
                        <div className="inline-block border border-stone-800 bg-stone-900 text-white font-mono font-bold px-2.5 py-0.5 rounded text-xs tracking-wider">
                          {v.licensePlate}
                        </div>
                        <div className="text-xs font-medium text-stone-700 mt-1">
                          {typeLabel}
                          {v.brand ? ` • ${v.brand}` : ""}
                          {v.color ? ` (${v.color})` : ""}
                        </div>
                      </td>

                      <td className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-800">
                          <MapPin size={13} className="text-stone-400 shrink-0" />
                          {v.parkingSlot || "Chờ BQL cấp"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-stone-800 font-medium tabular-nums">
                          <CreditCard size={13} className="text-stone-400 shrink-0" />
                          {v.cardNumber || "Chưa cấp thẻ"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap">
                        <span className="font-mono font-bold text-stone-900 text-xs tabular-nums">
                          {fee.toLocaleString("vi-VN")} ₫
                        </span>
                        <span className="text-[11px] text-stone-400"> / tháng</span>
                      </td>

                      <td className="whitespace-nowrap text-xs text-stone-600 tabular-nums">
                        {v.registeredAt
                          ? new Date(v.registeredAt).toLocaleDateString("vi-VN")
                          : "Gần đây"}
                      </td>

                      <td>
                        <div className="whitespace-nowrap">{renderStatusBadge(v.status)}</div>
                        {v.status === "REJECTED" && v.rejectionReason && (
                          <div
                            className="text-[11px] text-rose-600 mt-1 max-w-[190px] truncate"
                            title={v.rejectionReason}
                          >
                            Lý do: {v.rejectionReason}
                          </div>
                        )}
                        {v.status === "PENDING" && (
                          <div className="text-[11px] text-amber-700 mt-1 whitespace-nowrap">
                            Chờ phân bổ ô đỗ
                          </div>
                        )}
                      </td>

                      <td style={{ textAlign: "right" }} className="whitespace-nowrap">
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "5px 10px", fontSize: 12 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDetailVehicle(v);
                          }}
                        >
                          <Eye size={13} /> Chi tiết
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= GHI CHÚ NỘI QUY HẦM XE ================= */}
      <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-2 text-xs text-stone-600">
        <h4 className="font-bold text-stone-900 flex items-center gap-1.5">
          <Info size={15} className="text-blue-600" /> Quy định gửi xe tại Chung cư Smart Apartment:
        </h4>
        <ul className="list-disc list-inside space-y-1 text-stone-600 pl-1 leading-relaxed">
          <li>
            Mỗi căn hộ được tiêu chuẩn đăng ký tối đa <strong>01 ô tô</strong> và <strong>02 xe máy</strong> theo mức giá cư dân.
          </li>
          <li>
            Vui lòng đỗ xe đúng ô chỉ định (Hầm B1 dành cho ô tô, Hầm B2 dành cho xe máy & xe đạp điện).
          </li>
          <li>
            Trường hợp mất thẻ từ RFID hoặc thay đổi biển số xe, cư dân vui lòng liên hệ Ban quản lý tại sảnh để được cấp đổi.
          </li>
        </ul>
      </div>

      {/* ================= MODALS ================= */}
      {/* 1. Modal Cư Dân Đăng Ký Xe Mới */}
      <ResidentRegisterVehicleModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onSubmit={handleRegisterSubmit}
        submitting={submitting}
        apartmentCode={displayApartmentCode}
      />

      {/* 2. Modal Chi Tiết Phương Tiện */}
      <VehicleDetailModal
        vehicle={selectedDetailVehicle}
        onClose={() => setSelectedDetailVehicle(null)}
        readOnly={true}
      />
    </div>
  );
}
