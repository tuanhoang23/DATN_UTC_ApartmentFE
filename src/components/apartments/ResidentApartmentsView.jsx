import React, { useMemo } from "react";
import {
  Building2,
  Home,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

import { getApartmentUserRole } from "../../utils/apartmentRole";

export default function ResidentApartmentsView({
  myApartments = [],
  selectedApartment = null,
  loading = false,
  onRefresh,
  onSwitchApartment,
}) {
  const stats = useMemo(() => {
    const total = myApartments.length;
    const livingCount = myApartments.filter((a) => a.isLivingHere).length;
    const rentedOutCount = total - livingCount;
    const totalArea = myApartments.reduce((sum, a) => sum + Number(a.area || 0), 0);
    return { total, livingCount, rentedOutCount, totalArea };
  }, [myApartments]);

  const formatAptStatusText = (apt) => {
    if (apt.status === "OWNER_OCCUPIED") return "Đang sinh sống";
    if (apt.status === "RENTED") return apt.isLivingHere ? "Đang thuê ở" : "Đang cho thuê";
    if (apt.status === "OWNER_NOT_OCCUPIED") return "Đã mua chưa ở";
    return apt.status || "--";
  };

  const formatOwnershipRole = (apt) => getApartmentUserRole(apt).roleLabel;

  return (
    <div className="management-container">
      {/* Hero Banner kèm tóm tắt gọn ngay trong hàng */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Danh Sách Căn Hộ Sở Hữu & Cư Trú</h1>
          <p className="dash-heading-subtitle">
            Quản lý{" "}
            <strong className="text-stone-900">{stats.total} căn hộ</strong>{" "}
            ({stats.livingCount} đang cư trú, {stats.rentedOutCount} đang cho thuê •{" "}
            <strong className="text-stone-900 tabular-nums">
              {stats.totalArea.toLocaleString("vi-VN")} m²
            </strong>
            ). Chọn căn hộ để đồng bộ hóa đơn và tiện ích.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
        </button>
      </div>

      {/* Khối danh sách căn hộ dạng thẻ ngang cân đối toàn chiều rộng */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="box-title-group">
            <h3>Hồ Sơ Căn Hộ Liên Kết ({stats.total})</h3>
            <p>Thông tin diện tích, hiện trạng sử dụng và quyền thao tác dịch vụ từng căn hộ</p>
          </div>
          {selectedApartment?.apartmentCode && (
            <span className="status-pill info">
              <Home size={11} /> Đang thao tác: {selectedApartment.apartmentCode}
            </span>
          )}
        </div>

        {loading && myApartments.length === 0 ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách căn hộ của bạn...</span>
          </div>
        ) : myApartments.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Building2 size={26} />
            </div>
            <div className="empty-state-title">Chưa có căn hộ liên kết</div>
            <p className="empty-state-desc">
              Tài khoản của bạn hiện chưa được phân bổ vào căn hộ cụ thể trong hệ thống. Vui lòng liên hệ Ban Quản Lý để cập nhật hồ sơ.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Căn hộ</th>
                  <th>Thông số</th>
                  <th>Hiện trạng</th>
                  <th>Vai trò</th>
                  <th>Quyền sử dụng</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {myApartments.map((apt) => {
                  const isSelected = selectedApartment?.apartmentId === apt.apartmentId;
                  const isLiving = apt.isLivingHere;

                  return (
                    <tr
                      key={apt.apartmentId}
                      className={isSelected ? "row-selected-tint" : undefined}
                    >
                      <td>
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? "bg-blue-600 text-white border-blue-600"
                                : "bg-stone-100 text-stone-700 border-stone-200"
                            }`}
                          >
                            <Building2 size={16} />
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-sm text-stone-900 block">
                              {apt.apartmentCode}
                            </span>
                            <span className="resident-sub-info block mt-0.5">
                              {apt.buildingName || "Tòa nhà"} • Tầng {apt.floorNumber || "--"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap">
                        <div className="font-mono font-semibold text-xs text-stone-900 tabular-nums">
                          {apt.area ? `${apt.area} m²` : "--"}
                        </div>
                        <div className="resident-sub-info tabular-nums">
                          {apt.numberOfRooms ? `${apt.numberOfRooms} Phòng` : "--"}
                        </div>
                      </td>

                      <td className="whitespace-nowrap">
                        {apt.status === "OWNER_OCCUPIED" || isLiving ? (
                          <span className="status-pill success">
                            <CheckCircle2 size={11} />
                            {formatAptStatusText(apt)}
                          </span>
                        ) : (
                          <span className="status-pill warning">
                            <Lock size={11} />
                            {formatAptStatusText(apt)}
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap font-semibold text-xs text-stone-800">
                        {formatOwnershipRole(apt)}
                      </td>

                      <td>
                        {isLiving ? (
                          <div>
                            <span className="status-pill success">
                              <ShieldCheck size={11} /> Toàn quyền sử dụng
                            </span>
                            <div className="text-[11px] text-stone-500 mt-1">
                              Phản ánh, vé xe, QR khách & thanh toán phí
                            </div>
                          </div>
                        ) : (
                          <div>
                            <span className="status-pill warning">
                              <Lock size={11} /> Chế độ chỉ xem
                            </span>
                            <div className="text-[11px] text-stone-500 mt-1">
                              Theo dõi tài sản & lịch sử hóa đơn
                            </div>
                          </div>
                        )}
                      </td>

                      <td style={{ textAlign: "right" }} className="whitespace-nowrap">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                            <CheckCircle2 size={13} /> Đang thao tác
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn-brand-primary"
                            style={{
                              fontSize: 12,
                              padding: "6px 12px",
                              backgroundColor: "#312e81",
                              borderColor: "#312e81",
                            }}
                            onClick={() => onSwitchApartment(apt.apartmentId)}
                          >
                            Chuyển sang căn này <ArrowRight size={13} />
                          </button>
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
    </div>
  );
}
