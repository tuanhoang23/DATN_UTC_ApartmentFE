import React, { useState, useEffect, useMemo } from "react";
import { Car, X, Search, User, CheckCircle2, Home } from "lucide-react";
import { calculateVehicleMonthlyFee } from "../../api/vehicleApi";
import { toast } from "react-toastify";

const defaultInitialForm = {
  residentId: "",
  apartmentId: "",
  apartmentCode: "",
  residentName: "",
  residentPhone: "",
  licensePlate: "",
  vehicleType: "MOTORBIKE",
  brand: "",
  color: "",
  parkingSlot: "",
  cardNumber: "",
  status: "ACTIVE",
};

export default function VehicleFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingItem,
  apartments = [],
  residentsList = [],
  submitting,
}) {
  const [formData, setFormData] = useState(defaultInitialForm);
  const [searchResidentTerm, setSearchResidentTerm] = useState("");
  const [showResidentDropdown, setShowResidentDropdown] = useState(false);

  // Xác định thông tin căn hộ & chủ sở hữu chính xác khi đang chỉnh sửa
  const editingApartmentInfo = useMemo(() => {
    if (!editingItem) return null;

    // 1. Tìm theo apartmentId có sẵn
    let apt = (apartments || []).find(
      (a) => String(a.id) === String(editingItem.apartmentId || formData.apartmentId)
    );

    // 2. Nếu chưa có, tìm theo apartmentCode
    if (!apt && (editingItem.apartmentCode || formData.apartmentCode)) {
      const code = (editingItem.apartmentCode || formData.apartmentCode).trim().toLowerCase();
      apt = (apartments || []).find(
        (a) =>
          (a.apartmentCode && a.apartmentCode.trim().toLowerCase() === code) ||
          (a.apartmentNumber && a.apartmentNumber.trim().toLowerCase() === code)
      );
    }

    // 3. Nếu vẫn chưa có, tìm trong residentsList theo residentId
    const resident = (residentsList || []).find(
      (r) => String(r.id) === String(editingItem.residentId || formData.residentId)
    );

    if (!apt && resident) {
      if (resident.apartmentId) {
        apt = (apartments || []).find((a) => String(a.id) === String(resident.apartmentId));
      }
      if (!apt && resident.apartmentCode) {
        const rCode = resident.apartmentCode.trim().toLowerCase();
        apt = (apartments || []).find(
          (a) =>
            (a.apartmentCode && a.apartmentCode.trim().toLowerCase() === rCode) ||
            (a.apartmentNumber && a.apartmentNumber.trim().toLowerCase() === rCode)
        );
      }
    }

    // 4. Nếu vẫn chưa có, tìm theo tên chủ sở hữu
    if (!apt && (editingItem.residentName || formData.residentName)) {
      const rName = (editingItem.residentName || formData.residentName).trim().toLowerCase();
      apt = (apartments || []).find(
        (a) => a.ownerName && a.ownerName.trim().toLowerCase() === rName
      );
    }

    const aptCode =
      apt?.apartmentCode ||
      apt?.apartmentNumber ||
      editingItem.apartmentCode ||
      formData.apartmentCode ||
      resident?.apartmentCode ||
      (apt ? `Căn #${apt.id}` : "Chưa gắn căn hộ");

    const building = apt?.buildingName || apt?.building || "";
    const residentName =
      editingItem.residentName ||
      formData.residentName ||
      resident?.fullName ||
      apt?.ownerName ||
      "Chưa xác định";

    const residentPhone =
      editingItem.residentPhone ||
      formData.residentPhone ||
      resident?.phone ||
      apt?.phone ||
      "--";

    return {
      apartmentId: apt?.id || editingItem.apartmentId || "",
      apartmentCode: aptCode,
      buildingName: building,
      residentName,
      residentPhone,
      status: apt?.status || editingItem?.apartmentStatus || "",
    };
  }, [
    editingItem,
    apartments,
    residentsList,
    formData.apartmentId,
    formData.apartmentCode,
    formData.residentId,
    formData.residentName,
    formData.residentPhone,
  ]);

  useEffect(() => {
    if (editingItem) {
      // Tìm fallback apartmentId và apartmentCode nếu editingItem bị thiếu
      let resolvedAptId = editingItem.apartmentId || "";
      let resolvedAptCode = editingItem.apartmentCode || "";

      if (!resolvedAptId && editingItem.residentId) {
        const matchedResident = (residentsList || []).find(
          (r) => String(r.id) === String(editingItem.residentId)
        );
        if (matchedResident?.apartmentId) {
          resolvedAptId = matchedResident.apartmentId;
        }
        if (matchedResident?.apartmentCode) {
          resolvedAptCode = matchedResident.apartmentCode;
        }
      }

      if (!resolvedAptId && resolvedAptCode) {
        const matchedApt = (apartments || []).find(
          (a) => a.apartmentCode === resolvedAptCode || a.apartmentNumber === resolvedAptCode
        );
        if (matchedApt) {
          resolvedAptId = matchedApt.id;
        }
      }

      setFormData({
        residentId: editingItem.residentId || "",
        apartmentId: resolvedAptId,
        apartmentCode: resolvedAptCode,
        residentName: editingItem.residentName || "",
        residentPhone: editingItem.residentPhone || "",
        licensePlate: editingItem.licensePlate || "",
        vehicleType: editingItem.vehicleType || "MOTORBIKE",
        brand: editingItem.brand || "",
        color: editingItem.color || "",
        parkingSlot: editingItem.parkingSlot || "",
        cardNumber: editingItem.cardNumber || "",
        status: editingItem.status || "ACTIVE",
      });
      setSearchResidentTerm("");
      setShowResidentDropdown(false);
    } else {
      setFormData(defaultInitialForm);
      setSearchResidentTerm("");
      setShowResidentDropdown(false);
    }
  }, [editingItem, isOpen]);

  // Lọc danh sách cư dân khi gõ tìm kiếm nhanh (chỉ tìm kiếm cư dân theo yêu cầu)
  const filteredResidents = useMemo(() => {
    if (!searchResidentTerm.trim() || !Array.isArray(residentsList)) return [];
    const kw = searchResidentTerm.toLowerCase().trim();
    return residentsList
      .filter((r) => {
        const name = (r.fullName || r.name || "").toLowerCase();
        const phone = (r.phone || r.phoneNumber || "").toLowerCase();
        const aptCode = (r.apartmentCode || "").toLowerCase();
        const cid = (r.citizenId || "").toLowerCase();
        return (
          name.includes(kw) ||
          phone.includes(kw) ||
          aptCode.includes(kw) ||
          cid.includes(kw)
        );
      })
      .slice(0, 6);
  }, [searchResidentTerm, residentsList]);

  const handleSelectResident = (res) => {
    if (!res) return;
    const matchedApt = (apartments || []).find(
      (a) => String(a.id) === String(res.apartmentId) || a.apartmentCode === res.apartmentCode
    );
    setFormData((prev) => ({
      ...prev,
      residentId: res.id,
      residentName: res.fullName || res.name || "",
      residentPhone: res.phone || res.phoneNumber || "",
      apartmentId: res.apartmentId || matchedApt?.id || "",
      apartmentCode: res.apartmentCode || matchedApt?.apartmentCode || "",
    }));
    setSearchResidentTerm("");
    setShowResidentDropdown(false);
  };

  const handleResidentDropdownChange = (e) => {
    const rId = e.target.value;
    if (!rId) {
      setFormData((prev) => ({
        ...prev,
        residentId: "",
        residentName: "",
        residentPhone: "",
        apartmentId: "",
        apartmentCode: "",
      }));
      return;
    }
    const resident = (residentsList || []).find((r) => String(r.id) === String(rId));
    if (resident) {
      handleSelectResident(resident);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    let targetResidentId = formData.residentId;
    if (!targetResidentId) {
      const match = residentsList.find(
        (r) =>
          (formData.residentName &&
            (r.fullName || r.name || "").trim().toLowerCase() ===
              formData.residentName.trim().toLowerCase()) ||
          (formData.apartmentId && String(r.apartmentId) === String(formData.apartmentId)) ||
          (formData.apartmentCode && r.apartmentCode === formData.apartmentCode)
      );
      if (match) {
        targetResidentId = match.id;
      }
    }

    if (!editingItem && !targetResidentId) {
      toast.warning("Vui lòng chọn hoặc tìm kiếm cư dân để liên kết với phương tiện!");
      return;
    }

    const finalApartmentId =
      formData.apartmentId ||
      editingApartmentInfo?.apartmentId ||
      editingItem?.apartmentId;

    const finalApartmentCode =
      formData.apartmentCode ||
      editingApartmentInfo?.apartmentCode ||
      editingItem?.apartmentCode;

    onSubmit({
      ...formData,
      residentId: targetResidentId
        ? Number(targetResidentId)
        : editingItem?.residentId
        ? Number(editingItem.residentId)
        : undefined,
      apartmentId: finalApartmentId ? Number(finalApartmentId) : undefined,
      apartmentCode: finalApartmentCode || undefined,
      licensePlate: formData.licensePlate.trim().toUpperCase(),
    });
  };

  const fee = calculateVehicleMonthlyFee(formData.vehicleType);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 600 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Car size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">
              {editingItem ? "Chỉnh Sửa Hồ Sơ Phương Tiện" : "Đăng Ký Phương Tiện & Cấp Thẻ"}
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            {/* Thanh tìm kiếm nhanh cư dân (chỉ tìm kiếm cư dân theo yêu cầu) */}
            {!editingItem && (
              <div className="resident-search-panel">
                <span className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                  <User size={13} className="text-stone-500" />
                  Tìm nhanh cư dân có sẵn trong hệ thống:
                </span>
                <div className="resident-search-input-wrap">
                  <Search size={14} className="search-icon" />
                  <input
                    type="text"
                    className="form-control-input text-xs"
                    placeholder="Gõ họ tên, số điện thoại hoặc mã phòng của cư dân..."
                    value={searchResidentTerm}
                    onChange={(e) => {
                      setSearchResidentTerm(e.target.value);
                      setShowResidentDropdown(true);
                    }}
                    onFocus={() => setShowResidentDropdown(true)}
                  />
                  {searchResidentTerm && (
                    <button
                      type="button"
                      className="resident-search-clear-btn"
                      onClick={() => {
                        setSearchResidentTerm("");
                        setShowResidentDropdown(false);
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {showResidentDropdown && searchResidentTerm.trim() && filteredResidents.length > 0 && (
                  <div className="resident-search-results-list">
                    {filteredResidents.map((r) => (
                      <div
                        key={r.id || r.citizenId || r.phone}
                        className="resident-result-item"
                        onClick={() => handleSelectResident(r)}
                      >
                        <div className="resident-result-avatar">
                          {(r.fullName || r.name || "U").substring(0, 2).toUpperCase()}
                        </div>
                        <div className="resident-result-info">
                          <div className="resident-result-name flex items-center gap-2">
                            <span className="font-bold text-stone-900">{r.fullName || r.name}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              Cư dân
                            </span>
                          </div>
                          <div className="resident-result-meta">
                            <span>SĐT: {r.phone || r.phoneNumber || "--"}</span>
                            {r.apartmentCode && <span>• Căn hộ: {r.apartmentCode}</span>}
                          </div>
                        </div>
                        <button type="button" className="resident-select-btn">
                          Chọn
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ================= THÔNG TIN CĂN HỘ & CHỦ SỞ HỮU ================= */}
            {editingItem ? (
              <div
                style={{
                  background: "linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)",
                  border: "1px solid #dbeafe",
                  borderRadius: "14px",
                  padding: "14px 16px",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                }}
                className="space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wide">
                    <Home size={15} className="text-blue-600" />
                    Căn Hộ & Chủ Sở Hữu Phương Tiện
                  </span>
                  {(() => {
                    const status = editingApartmentInfo?.status || (selectedApartment && selectedApartment.status);
                    const isOwner = status === "OWNER_OCCUPIED";
                    const isRented = status === "RENTED";
                    return (
                      <span
                        style={{
                          background: isOwner ? "#ecfdf5" : isRented ? "#eff6ff" : "#f8fafc",
                          color: isOwner ? "#059669" : isRented ? "#1d4ed8" : "#475569",
                          border: `1px solid ${isOwner ? "#a7f3d0" : isRented ? "#bfdbfe" : "#cbd5e1"}`,
                          padding: "2px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 600,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <CheckCircle2 size={12} />
                        {isOwner
                          ? "Căn hộ chính chủ"
                          : isRented
                          ? "Căn hộ cho thuê"
                          : "Căn hộ cư dân"}
                      </span>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-0.5">
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "10px 14px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                    }}
                  >
                    <span className="text-[11px] font-medium text-stone-500 block">Căn hộ sở hữu</span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <strong className="text-base font-extrabold text-blue-700 font-mono">
                        {editingApartmentInfo?.apartmentCode || formData.apartmentCode || "Chưa gắn mã căn"}
                      </strong>
                      {editingApartmentInfo?.buildingName && (
                        <span className="text-xs text-stone-500 font-medium">
                          ({editingApartmentInfo.buildingName})
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "10px 14px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                    }}
                  >
                    <span className="text-[11px] font-medium text-stone-500 block">Họ tên chủ xe</span>
                    <strong className="text-sm font-bold text-stone-900 block truncate mt-0.5">
                      {editingApartmentInfo?.residentName || formData.residentName || "Chưa xác định"}
                    </strong>
                    <span className="text-[11px] text-stone-500 block mt-0.5">
                      SĐT: <strong>{editingApartmentInfo?.residentPhone || formData.residentPhone || "--"}</strong>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Chọn Cư Dân & Thông Tin Liên Lạc */}
                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>
                      Cư dân đăng ký xe <span className="text-rose-500">*</span>
                    </label>
                    <select
                      className="form-control-input"
                      value={formData.residentId || ""}
                      onChange={handleResidentDropdownChange}
                      required
                      disabled={submitting}
                    >
                      <option value="">
                        -- Chọn cư dân ({residentsList.length} cư dân) --
                      </option>
                      {residentsList.map((r) => {
                        const apt = (apartments || []).find(
                          (a) => String(a.id) === String(r.apartmentId) || a.apartmentCode === r.apartmentCode
                        );
                        const aptCode = r.apartmentCode || apt?.apartmentCode || "";
                        return (
                          <option key={r.id} value={r.id}>
                            {r.fullName || r.name}{aptCode ? ` (${aptCode})` : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label>Số điện thoại liên lạc</label>
                    <input
                      type="text"
                      className="form-control-input"
                      value={formData.residentPhone}
                      onChange={(e) =>
                        setFormData({ ...formData, residentPhone: e.target.value })
                      }
                      placeholder="VD: 0903.123.456"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Thông tin Phương tiện */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>
                  Biển số phương tiện <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  className="form-control-input font-mono font-bold tracking-wider"
                  value={formData.licensePlate}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      licensePlate: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="VD: 30G-888.99 hoặc 29H1-567.89"
                  required
                />
              </div>

              <div className="form-field-group">
                <label>
                  Loại phương tiện <span className="text-rose-500">*</span>
                </label>
                <select
                  className="form-control-input"
                  value={formData.vehicleType}
                  onChange={(e) =>
                    setFormData({ ...formData, vehicleType: e.target.value })
                  }
                  required
                >
                  <option value="CAR">Xe Ô tô (1.200.000 ₫/tháng)</option>
                  <option value="MOTORBIKE">Xe máy (100.000 ₫/tháng)</option>
                  <option value="ELECTRIC_BIKE">Xe đạp điện (50.000 ₫/tháng)</option>
                  <option value="BICYCLE">Xe đạp (50.000 ₫/tháng)</option>
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Hãng / Dòng xe</label>
                <input
                  type="text"
                  className="form-control-input"
                  value={formData.brand}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  placeholder="VD: Mazda CX-5, Honda SH 150i"
                />
              </div>

              <div className="form-field-group">
                <label>Màu sắc xe</label>
                <input
                  type="text"
                  className="form-control-input"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  placeholder="VD: Trắng ngọc trai, Đen, Xám"
                />
              </div>
            </div>

            {/* Vị trí đỗ & Thẻ từ */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Vị trí đỗ phân bổ</label>
                <input
                  type="text"
                  className="form-control-input"
                  value={formData.parkingSlot}
                  onChange={(e) =>
                    setFormData({ ...formData, parkingSlot: e.target.value })
                  }
                  placeholder="VD: Ô B1-42 (Hầm B1)"
                />
              </div>

              <div className="form-field-group">
                <label>Mã thẻ từ RFID</label>
                <input
                  type="text"
                  className="form-control-input font-mono"
                  value={formData.cardNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, cardNumber: e.target.value })
                  }
                  placeholder="VD: RFID-CAR-0482"
                />
              </div>
            </div>

            {/* Trạng thái xe */}
            <div className="form-field-group">
              <label>Trạng thái thẻ ra vào</label>
              <select
                className="form-control-input"
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
              >
                <option value="ACTIVE">Hoạt động (ACTIVE) - Mở barrier tự động</option>
                <option value="PENDING">Chờ xét duyệt (PENDING)</option>
                <option value="INACTIVE">Tạm khóa thẻ (INACTIVE)</option>
                <option value="REJECTED">Từ chối (REJECTED)</option>
              </select>
            </div>

            {/* Tóm tắt mức phí dịch vụ */}
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs flex justify-between items-center">
              <div className="space-y-0.5">
                <span className="text-stone-600 block">Đơn giá áp dụng:</span>
                <span className="text-[11px] text-stone-400">Tự động kết chuyển vào hóa đơn dịch vụ hàng tháng</span>
              </div>
              <strong className="text-stone-900 font-mono text-sm">
                {fee.toLocaleString("vi-VN")} ₫ / tháng
              </strong>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn-brand-primary"
              disabled={submitting || !formData.licensePlate.trim()}
            >
              {submitting
                ? "Đang lưu..."
                : editingItem
                ? "Lưu Thay Đổi"
                : "Tạo Mới Phương Tiện"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
