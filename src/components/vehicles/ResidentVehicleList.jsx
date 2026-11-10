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
  Info
} from "lucide-react";
import vehicleApi, { calculateVehicleMonthlyFee } from "../../api/vehicleApi";
import ResidentRegisterVehicleModal from "./ResidentRegisterVehicleModal";
import VehicleDetailModal from "./VehicleDetailModal";
import { toast } from "react-toastify";

export default function ResidentVehicleList({
  apartmentCode = "A-1204",
  residentName = "Nguyễn Văn An",
  buildingName = "Tháp A - The Lotus",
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
      await vehicleApi.register(formData);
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

      {/* ================= DANH SÁCH THẺ XE (GRID CARDS) ================= */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-stone-900">
            Danh Sách Phương Tiện Đã Đăng Ký ({vehicles.length})
          </h2>
          <span className="text-xs text-stone-500">
            Chạm vào thẻ để xem chi tiết
          </span>
        </div>

        {loading ? (
          <div className="surface-box p-10 text-center text-stone-400">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-stone-500" />
            Đang tải dữ liệu phương tiện căn hộ...
          </div>
        ) : vehicles.length === 0 ? (
          <div className="surface-box p-12 text-center text-stone-500 space-y-3">
            <Car size={36} className="mx-auto text-stone-300" />
            <h3 className="font-semibold text-stone-800">Căn hộ chưa đăng ký phương tiện nào</h3>
            <p className="text-xs max-w-md mx-auto text-stone-500">
              Bạn có thể bấm vào nút "Đăng Ký Xe Mới" ở góc trên để gửi thông tin xe máy hoặc ô tô để được cấp thẻ gửi xe vào hầm.
            </p>
            <button
              type="button"
              className="btn-brand-primary mx-auto"
              onClick={() => setShowRegisterModal(true)}
            >
              <Plus size={15} /> Đăng Ký Phương Tiện Ngay
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vehicles.map((v) => {
              const fee = calculateVehicleMonthlyFee(v.vehicleType);
              const isCar = v.vehicleType === "CAR";
              const isBike = v.vehicleType === "MOTORBIKE";
              const isEBike = v.vehicleType === "ELECTRIC_BIKE";

              return (
                <div
                  key={v.id}
                  className="surface-box p-4 hover:shadow-md transition cursor-pointer relative border border-stone-200 flex flex-col justify-between"
                  onClick={() => setSelectedDetailVehicle(v)}
                >
                  <div>
                    {/* Header Card: Biển số & Trạng thái */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <div className="inline-block border border-stone-800 bg-stone-900 text-white font-mono font-bold px-2.5 py-1 rounded text-sm tracking-wider shadow-sm">
                          {v.licensePlate}
                        </div>
                        <div className="text-xs font-semibold text-stone-800 mt-1.5">
                          {isCar ? "Ô tô" : isBike ? "Xe máy" : isEBike ? "Xe đạp điện" : "Xe đạp"}{" "}
                          - {v.brand} {v.color ? `(${v.color})` : ""}
                        </div>
                      </div>
                      <div>{renderStatusBadge(v.status)}</div>
                    </div>

                    {/* Chi tiết vị trí & thẻ */}
                    <div className="space-y-1.5 text-xs py-2 border-t border-stone-100">
                      <div className="flex justify-between items-center">
                        <span className="text-stone-500 flex items-center gap-1">
                          <MapPin size={12} className="text-stone-400" /> Vị trí đỗ:
                        </span>
                        <span className="font-medium text-stone-800">
                          {v.parkingSlot || "Chờ BQL cấp"}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-stone-500 flex items-center gap-1">
                          <CreditCard size={12} className="text-stone-400" /> Thẻ từ RFID:
                        </span>
                        <span className="font-mono text-stone-800 font-medium">
                          {v.cardNumber || "Chưa cấp thẻ"}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-stone-500">Phí dịch vụ:</span>
                        <span className="font-mono font-bold text-stone-900">
                          {fee.toLocaleString("vi-VN")} đ / tháng
                        </span>
                      </div>
                    </div>

                    {/* Lý do từ chối nếu có */}
                    {v.status === "REJECTED" && v.rejectionReason && (
                      <div className="mt-2 p-2 bg-rose-50 border border-rose-200 rounded text-[11px] text-rose-700 leading-tight">
                        <strong>Lý do từ chối:</strong> {v.rejectionReason}
                      </div>
                    )}

                    {/* Cảnh báo PENDING */}
                    {v.status === "PENDING" && (
                      <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 flex items-center gap-1.5">
                        <Clock size={13} className="shrink-0 text-amber-600" />
                        <span>Hồ sơ đang chờ Lễ tân xét duyệt và phân bổ ô đỗ.</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-400">
                    <span>
                      Đăng ký:{" "}
                      {v.registeredAt
                        ? new Date(v.registeredAt).toLocaleDateString("vi-VN")
                        : "Gần đây"}
                    </span>
                    <span className="text-stone-600 hover:text-stone-900 font-medium underline">
                      Xem chi tiết &rarr;
                    </span>
                  </div>
                </div>
              );
            })}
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
